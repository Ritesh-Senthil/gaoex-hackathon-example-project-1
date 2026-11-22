import express from 'express';
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import csvParser from 'csv-parser';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static('public'));

// Initialize Bedrock client
const bedrockClient = new BedrockRuntimeClient({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  }
});

// Cache for organizations data
let organizationsCache = null;

/**
 * Load organizations from CSV file
 * @returns {Promise<Array>} Array of organization objects
 */
function loadOrganizations() {
  return new Promise((resolve, reject) => {
    // Return cached data if available
    if (organizationsCache) {
      return resolve(organizationsCache);
    }

    const results = [];
    const csvPath = path.join(__dirname, 'data', 'organizations.csv');

    fs.createReadStream(csvPath)
      .pipe(csvParser({
        mapHeaders: ({ header }) => header.trim(),
        mapValues: ({ value }) => value.trim()
      }))
      .on('data', (row) => {
        results.push(row);
      })
      .on('end', () => {
        organizationsCache = results;
        console.log(`[INFO] Loaded ${results.length} organizations from CSV`);
        resolve(results);
      })
      .on('error', (error) => {
        console.error('[ERROR] Failed to load CSV:', error);
        reject(new Error('Failed to load organizations data'));
      });
  });
}

/**
 * Build AI prompt with user input and organization data
 * @param {string} description - Item description from user
 * @param {boolean} needsPickup - Whether user needs pickup
 * @param {Array} organizations - Array of organization objects
 * @returns {string} Formatted prompt for AI
 */
function buildPrompt(description, needsPickup, organizations) {
  const orgsText = organizations.map((org, i) => 
    `${i + 1}. ${org.name}
   Accepts: ${org.accepts}
   Does NOT accept: ${org.does_not_accept}
   Offers pickup: ${org.offers_pickup}
   Pickup rules: ${org.pickup_rules || 'N/A'}
   Drop-off: ${org.drop_off_address}
   Contact: ${org.contact}`
  ).join('\n\n');

  return `You are a donation matching assistant. A user wants to donate an item.

USER INPUT:
Item description: "${description}"
Needs pickup: ${needsPickup}

AVAILABLE ORGANIZATIONS:
${orgsText}

INSTRUCTIONS:
1. Interpret the item description using common sense and synonyms
2. Match against "Accepts" and "Does NOT accept" columns
3. If user needs pickup, ONLY consider orgs where "Offers pickup" = yes
4. Check pickup rules for eligibility (size, condition, etc.)
5. Return UP TO 2 best matches, ranked by relevance
6. For each match, explain WHY they accept it and HOW to donate

IMPORTANT: 
- Only match organizations from the list above
- Do NOT invent organizations or details
- If zero matches, explain why

RESPONSE FORMAT (JSON only, no markdown):
{
  "matches": [
    {
      "name": "Organization Name",
      "reason": "One sentence explaining why they accept this item",
      "how": "How to donate (phone/address/pickup instructions)"
    }
  ]
}

If no matches, return:
{
  "matches": [],
  "noMatchReason": "Brief explanation"
}`;
}

/**
 * Query Amazon Bedrock with the prompt
 * @param {string} prompt - Formatted prompt
 * @returns {Promise<Array>} Array of match objects
 */
async function queryBedrock(prompt) {
  const modelId = process.env.BEDROCK_MODEL_ID || 'us.anthropic.claude-3-5-haiku-20241022-v1:0';
  
  const requestBody = {
    anthropic_version: 'bedrock-2023-05-31',
    max_tokens: 1000,
    temperature: 0.5,
    messages: [
      {
        role: 'user',
        content: prompt
      }
    ]
  };

  const command = new InvokeModelCommand({
    modelId: modelId,
    contentType: 'application/json',
    accept: 'application/json',
    body: JSON.stringify(requestBody)
  });

  try {
    // Set timeout for Bedrock call
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Bedrock timeout')), 30000)
    );

    const responsePromise = bedrockClient.send(command);
    const response = await Promise.race([responsePromise, timeoutPromise]);

    // Decode response body
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    const aiResponse = responseBody.content[0].text;

    // Log token usage
    if (responseBody.usage) {
      console.log(`[INFO] Bedrock usage - Input: ${responseBody.usage.input_tokens}, Output: ${responseBody.usage.output_tokens}`);
    }

    // Extract JSON from AI response (handles markdown formatting)
    const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error('[ERROR] No JSON found in AI response:', aiResponse);
      throw new Error('AI did not return valid JSON');
    }

    const parsed = JSON.parse(jsonMatch[0]);
    return {
      matches: parsed.matches || [],
      noMatchReason: parsed.noMatchReason || null
    };

  } catch (error) {
    console.error('[ERROR] Bedrock query failed:', error.message);
    console.error('[ERROR] Error name:', error.name);
    console.error('[ERROR] Error code:', error.code || error.$metadata?.httpStatusCode);
    console.error('[ERROR] Full error:', JSON.stringify(error, null, 2));

    // Handle specific error types
    if (error.name === 'AccessDeniedException') {
      throw new Error('AI service not configured. Please enable Bedrock model access in AWS Console.');
    }
    if (error.message === 'Bedrock timeout') {
      throw new Error('AI service is slow right now. Please try again.');
    }

    throw new Error('AI service unavailable. Please try again.');
  }
}

/**
 * POST /api/match endpoint
 * Matches user's donation item to appropriate organizations
 */
app.post('/api/match', async (req, res) => {
  try {
    const { description, needsPickup } = req.body;

    // Validation
    if (!description || typeof description !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Description is required and must be a string'
      });
    }

    if (description.length < 5) {
      return res.status(400).json({
        success: false,
        error: 'Description must be at least 5 characters'
      });
    }

    if (description.length > 500) {
      return res.status(400).json({
        success: false,
        error: 'Description must be less than 500 characters'
      });
    }

    if (typeof needsPickup !== 'boolean') {
      return res.status(400).json({
        success: false,
        error: 'needsPickup must be a boolean'
      });
    }

    console.log(`[INFO] Match request - Description: "${description.substring(0, 50)}...", Pickup: ${needsPickup}`);

    // Load organizations
    const organizations = await loadOrganizations();

    // Build prompt
    const prompt = buildPrompt(description, needsPickup, organizations);

    // Query Bedrock
    const result = await queryBedrock(prompt);

    // Return results
    res.json({
      success: true,
      matches: result.matches,
      noMatchReason: result.noMatchReason
    });

  } catch (error) {
    console.error('[ERROR] Request failed:', error.message);

    // Return appropriate error response
    if (error.message.includes('AI service')) {
      return res.status(503).json({
        success: false,
        error: error.message
      });
    }

    res.status(500).json({
      success: false,
      error: 'An unexpected error occurred. Please try again.'
    });
  }
});

/**
 * GET / endpoint
 * Serves the main HTML page
 */
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

/**
 * Health check endpoint
 */
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server
app.listen(PORT, () => {
  console.log(`[INFO] Donation Matcher server running on http://localhost:${PORT}`);
  console.log(`[INFO] Using Bedrock model: ${process.env.BEDROCK_MODEL_ID || 'anthropic.claude-3-haiku-20240307-v1:0'}`);
  
  // Pre-load organizations on startup
  loadOrganizations().catch(error => {
    console.error('[ERROR] Failed to pre-load organizations:', error.message);
  });
});
