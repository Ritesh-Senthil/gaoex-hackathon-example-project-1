# Donation Matcher – Design Document

**Project**: Donation Matcher  
**Timeline**: 2-3 hours (beginner-friendly hackathon project)  
**Tech Stack**: Node.js + Express + Amazon Bedrock (Claude) + CSV  
**Deployment**: Local only (localhost:3000)  
**Version**: 1.0  
**Last Updated**: December 2024

---

## Table of Contents
1. [Project Overview](#project-overview)
2. [Functional Architecture](#functional-architecture)
3. [AWS Services Architecture](#aws-services-architecture)
4. [Detailed Walkthroughs](#detailed-walkthroughs)
5. [Corner Cases & Error Handling](#corner-cases--error-handling)
6. [Data Schema](#data-schema)
7. [API Specifications](#api-specifications)
8. [UI/UX Design](#uiux-design)
9. [Real-World Usefulness](#real-world-usefulness)

---

## Project Overview

### What It Does
A single-page web app where users describe an item in plain language, select drop-off or pickup, and instantly see which local nonprofits will accept it. AI interprets the description and matches it against a CSV of six sample organizations, returning up to two matches with reasoning.

### Key Decisions
- **Generic data**: 6 fictional nonprofits (not community-specific)
- **Local deployment**: `localhost:3000`, no cloud hosting
- **AWS setup**: Students bring their own accounts with pre-configured IAM
- **Scope**: 6 orgs, no location filtering, no scalability features
- **AI model**: Haiku by default, model ID as environment variable for easy switching
- **Testing**: Manual testing with 3 demo cases, no automated test suite

### Tech Stack
- **Frontend**: Single HTML file with vanilla JavaScript (no build step)
- **Backend**: Node.js + Express (minimal server)
- **AI**: Amazon Bedrock via AWS SDK (Claude on free tier)
- **Data**: CSV file parsed in-memory (no database)
- **Total files**: 7 files

### Success Criteria
- User can submit a donation description and get results in <5 seconds
- AI correctly matches items to appropriate organizations
- Pickup/drop-off filtering works correctly
- No matches scenario handled gracefully
- App runs on localhost with minimal setup

---

## Functional Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER (Donor)                             │
│  "I have a working mini-fridge and need pickup"                  │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ├─ Browser (Chrome/Safari/etc.)
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                   FRONTEND (Single HTML Page)                    │
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌─────────────────┐      │
│  │ Input Form   │  │ Radio Buttons│  │ Submit Button   │      │
│  │ (Textarea)   │  │ Pickup/Drop  │  │ + Loading State │      │
│  └──────────────┘  └──────────────┘  └─────────────────┘      │
│                                                                  │
│  ┌────────────────────────────────────────────────────┐        │
│  │ Results Display                                    │        │
│  │ • Match cards with org name, reason, how-to        │        │
│  │ • "No matches" message                             │        │
│  │ • Error handling (network, AI timeout)             │        │
│  └────────────────────────────────────────────────────┘        │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ├─ HTTP POST /api/match
                             │  { "description": "...", "needsPickup": true }
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                    BACKEND (Node.js + Express)                   │
│                                                                  │
│  ┌─────────────────────────────────────────────────────┐       │
│  │ /api/match Endpoint                                 │       │
│  │ 1. Validate input (non-empty, <500 chars)           │       │
│  │ 2. Load organizations.csv into memory               │       │
│  │ 3. Build AI prompt with user input + CSV data       │       │
│  │ 4. Call AI matching logic                           │       │
│  │ 5. Parse response, return JSON to frontend          │       │
│  └─────────────────────────────────────────────────────┘       │
│                                                                  │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ├─ Bedrock API Call (InvokeModel)
                             │  Prompt + CSV context
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                   AI MATCHING ENGINE (Bedrock)                   │
│                                                                  │
│  ┌────────────────────────────────────────────────────┐        │
│  │ Claude Model (amazon.claude-3-haiku-20240307)      │        │
│  │                                                     │        │
│  │ 1. Parse item description (synonyms, categories)   │        │
│  │    "mini-fridge" → appliance, refrigerator         │        │
│  │                                                     │        │
│  │ 2. Match against "accepts" columns                 │        │
│  │    Habitat ReStore accepts "appliances"            │        │
│  │                                                     │        │
│  │ 3. Check "does_not_accept" exclusions              │        │
│  │    ReStore does NOT accept "mattresses"            │        │
│  │                                                     │        │
│  │ 4. Apply pickup constraint if needed               │        │
│  │    User needs pickup → filter offers_pickup=yes    │        │
│  │    Check pickup_rules (size, condition)            │        │
│  │                                                     │        │
│  │ 5. Rank matches, return top 2                      │        │
│  │    Return structured JSON                          │        │
│  └────────────────────────────────────────────────────┘        │
│                                                                  │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ├─ JSON Response
                             │  { "matches": [...] }
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                      DATA STORE (CSV File)                       │
│                                                                  │
│  organizations.csv                                               │
│  ┌────────────────────────────────────────────────────┐        │
│  │ name, accepts, does_not_accept, offers_pickup,     │        │
│  │ pickup_rules, drop_off_address, contact            │        │
│  │                                                     │        │
│  │ Hope Food Pantry, "canned goods, non-perishable    │        │
│  │   food", "perishables, appliances", no, "",        │        │
│  │   "123 Main St", "(555) 123-4567"                  │        │
│  │                                                     │        │
│  │ Habitat ReStore, "furniture, appliances, tools",   │        │
│  │   "clothing, food, mattresses", yes,               │        │
│  │   "Large items; must be functional",               │        │
│  │   "456 Oak Ave", "(555) 234-5678"                  │        │
│  │ ...                                                 │        │
│  └────────────────────────────────────────────────────┘        │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## AWS Services Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    USER'S BROWSER (Client)                       │
│                     http://localhost:3000                        │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             │ HTTP POST
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│              LOCAL DEV ENVIRONMENT (Student Laptop)              │
│                                                                  │
│  ┌────────────────────────────────────────────────────┐        │
│  │ Node.js Application (Express Server)               │        │
│  │ Port 3000                                           │        │
│  │                                                     │        │
│  │ Dependencies:                                       │        │
│  │ • express (web framework)                          │        │
│  │ • @aws-sdk/client-bedrock-runtime (AWS SDK v3)    │        │
│  │ • csv-parser (parse CSV)                           │        │
│  │ • dotenv (environment variables)                   │        │
│  └────────────────────────────────────────────────────┘        │
│                                                                  │
│  ┌────────────────────────────────────────────────────┐        │
│  │ AWS Credentials (via ~/.aws/credentials or .env)   │        │
│  │ • AWS_ACCESS_KEY_ID                                │        │
│  │ • AWS_SECRET_ACCESS_KEY                            │        │
│  │ • AWS_REGION (us-east-1)                           │        │
│  └────────────────────────────────────────────────────┘        │
│                                                                  │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             │ AWS SDK Call
                             │ InvokeModelCommand
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                      AWS CLOUD (Free Tier)                       │
│                                                                  │
│  ┌────────────────────────────────────────────────────────┐    │
│  │ AWS IAM (Identity & Access Management)                 │    │
│  │                                                         │    │
│  │ IAM User: donation-matcher-student                     │    │
│  │ Attached Policy: BedrockInvokeModelPolicy              │    │
│  │                                                         │    │
│  │ {                                                       │    │
│  │   "Effect": "Allow",                                   │    │
│  │   "Action": "bedrock:InvokeModel",                     │    │
│  │   "Resource": "arn:aws:bedrock:us-east-1::            │    │
│  │                foundation-model/                       │    │
│  │                anthropic.claude-3-haiku-20240307-v1:0" │    │
│  │ }                                                       │    │
│  └────────────────────────────────────────────────────────┘    │
│                             │                                   │
│                             │ Authenticate & Authorize          │
│                             │                                   │
│                             ▼                                   │
│  ┌────────────────────────────────────────────────────────┐    │
│  │ Amazon Bedrock                                          │    │
│  │ Region: us-east-1                                       │    │
│  │                                                         │    │
│  │ Model: anthropic.claude-3-haiku-20240307-v1:0          │    │
│  │ (Fastest, cheapest Claude model)                       │    │
│  │                                                         │    │
│  │ Free Tier Limits:                                      │    │
│  │ • First 2 months free up to limits                     │    │
│  │ • ~50,000 input tokens, ~10,000 output tokens          │    │
│  │ • Sufficient for 100-200 test queries                  │    │
│  │                                                         │    │
│  │ API: InvokeModel                                       │    │
│  │ Input: System prompt + user message                    │    │
│  │ Output: JSON with match results                        │    │
│  └────────────────────────────────────────────────────────┘    │
│                             │                                   │
│                             │ Response (JSON)                   │
│                             │                                   │
└─────────────────────────────┼─────────────────────────────────┘
                              │
                              ▼
                    Express → Frontend
```

**AWS Services Used:**
1. **Amazon Bedrock** – Managed AI inference (Claude model)
2. **IAM** – User credentials and permissions

**NOT Used (keeping it simple):**
- Lambda, API Gateway, S3 hosting
- EC2, ECS
- DynamoDB, RDS

---

## Detailed Walkthroughs

### Example 1: Mini-Fridge with Pickup

#### User Profile
Sarah, a college student moving out of her dorm, has a working 3-year-old mini-fridge. She doesn't have a car and needs someone to pick it up.

#### Functional Flow (User Perspective)

**T=0s: Page Load**
- Sarah opens `http://localhost:3000` in Chrome
- Browser loads `index.html` (served by Express static middleware)
- CSS loads, form renders
- Empty state: placeholder text in textarea, "drop-off" selected by default

**T=3s: User Input**
- Sarah types in textarea:
  ```
  working mini-fridge, clean, 3 years old
  ```
- Clicks radio button: `( ) I can drop it off` → `(•) I need pickup`
- Clicks blue button: `[Find Matches]`

**T=3.1s: Form Submission**
- JavaScript intercepts form submit (prevents page reload)
- Validation:
  - Description length: 34 chars (✓ between 5-500)
  - Non-empty: ✓
- Shows loading state:
  - Button text: `[Find Matches]` → `[Searching...]`
  - Button disabled
  - Spinner appears below form
- Sends POST request:
  ```javascript
  fetch('/api/match', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      description: 'working mini-fridge, clean, 3 years old',
      needsPickup: true
    })
  })
  ```

**T=3.1s - 5.5s: Backend Processing**
- Express receives request at `/api/match` endpoint
- Logs: `[INFO] Received match request: "working mini-fridge..."`
- Reads `data/organizations.csv` into memory (cached after first load)
- Builds AI prompt
- Calls Bedrock API
- Waits for response (~2 seconds)

**T=5.5s: Results Display**
- Frontend receives response:
  ```json
  {
    "success": true,
    "matches": [
      {
        "name": "Habitat ReStore",
        "reason": "Accepts functional appliances and offers pickup for large items",
        "how": "Call (555) 234-5678 to schedule pickup"
      }
    ]
  }
  ```
- Hides loading spinner
- Button re-enabled: `[Searching...]` → `[Find Matches]`
- Renders result card with organization name, reason, and how-to-donate instructions

**Total time**: 2.4 seconds from click to result

---

#### Technical Flow (AWS Perspective)

**T=3.1s: Express Receives Request**
```javascript
// server.js
app.post('/api/match', async (req, res) => {
  const { description, needsPickup } = req.body;
  
  // Validation
  if (!description || description.length < 5) {
    return res.status(400).json({ 
      success: false, 
      error: 'Description must be at least 5 characters' 
    });
  }
  
  // Load CSV (cached in memory after first load)
  const organizations = await loadOrganizations();
  
  // Build prompt
  const prompt = buildPrompt(description, needsPickup, organizations);
  
  // Call Bedrock
  const matches = await queryBedrock(prompt);
  
  // Return results
  res.json({ success: true, matches });
});
```

**T=3.2s: Build AI Prompt**
```javascript
function buildPrompt(description, needsPickup, organizations) {
  const orgsText = organizations.map((org, i) => 
    `${i+1}. ${org.name}
       Accepts: ${org.accepts}
       Does NOT accept: ${org.does_not_accept}
       Offers pickup: ${org.offers_pickup}
       Pickup rules: ${org.pickup_rules || 'N/A'}
       Drop-off: ${org.drop_off_address}
       Contact: ${org.contact}`
  ).join('\n\n');
  
  return `
You are a donation matching assistant. A user wants to donate an item.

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
}
`;
}
```

**T=3.3s: AWS SDK Prepares Request**
```javascript
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';

const client = new BedrockRuntimeClient({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  }
});

async function queryBedrock(prompt) {
  const modelId = process.env.BEDROCK_MODEL_ID || 
                  'anthropic.claude-3-haiku-20240307-v1:0';
  
  const command = new InvokeModelCommand({
    modelId: modelId,
    contentType: 'application/json',
    accept: 'application/json',
    body: JSON.stringify({
      anthropic_version: 'bedrock-2023-05-31',
      max_tokens: 1000,
      temperature: 0.5,
      messages: [
        { role: 'user', content: prompt }
      ]
    })
  });
  
  try {
    const response = await client.send(command);
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    const aiResponse = responseBody.content[0].text;
    
    // Parse JSON from AI response
    const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON in response');
    
    const parsed = JSON.parse(jsonMatch[0]);
    return parsed.matches || [];
    
  } catch (error) {
    console.error('Bedrock error:', error);
    throw new Error('AI service unavailable');
  }
}
```

**T=3.3s: IAM Authentication**
- AWS SDK reads credentials from env vars
- Constructs HTTPS request to IAM STS (Security Token Service)
- IAM verifies:
  - Access Key ID exists ✓
  - Secret matches ✓
  - User has `bedrock:InvokeModel` permission ✓
- Returns temporary session token (valid 15 min)
- SDK caches token for subsequent requests

**T=3.4s: Bedrock API Request**
- SDK constructs HTTPS POST to:
  ```
  https://bedrock-runtime.us-east-1.amazonaws.com/model/
    anthropic.claude-3-haiku-20240307-v1:0/invoke
  ```
- Headers:
  ```
  Authorization: AWS4-HMAC-SHA256 Credential=...
  Content-Type: application/json
  X-Amz-Date: 20241210T153045Z
  ```
- Body: JSON with prompt (~600 tokens)

**T=3.4s - 5.4s: Bedrock Processing**
- Request routed to Claude Haiku model instance
- Tokenization: 
  - Input: ~600 tokens (prompt + CSV data)
  - Output budget: 1000 tokens (configured)
- Model inference:
  - Step 1: Parse "working mini-fridge, clean, 3 years old"
    - Synonyms: mini-fridge = refrigerator = appliance = cooling unit
    - Condition: "working" = functional, operational
    - Age: 3 years = relatively new
  - Step 2: Scan organizations
    - Habitat ReStore: accepts "appliances" ✓
    - Habitat ReStore: offers_pickup = "yes" ✓
    - Habitat ReStore: pickup_rules = "Large items; must be functional" ✓
    - **MATCH SCORE: 95%**
  - Step 3: Check other orgs (none match as well)
  - Step 4: Generate response JSON
- Total processing: ~2.0 seconds
- Output tokens: ~80

**T=5.4s: Response Returns to Express**
- SDK receives HTTP 200 from Bedrock
- Response body contains JSON with matches
- Express parses and logs token usage
- Cost: ~$0.00025 per query

**T=5.5s: Express Sends Response to Frontend**

---

### Example 2: Canned Food Drop-off

**User**: David has 15 cans of soup and beans, can drive

**Flow**:
1. Input: `"10 cans of soup and beans"`
2. Select: `"I can drop it off"`
3. AI matches: Hope Food Pantry accepts "non-perishable food"
4. Result: Drop off address and hours shown

**Processing time**: ~1.8s

---

### Example 3: Broken Mattress (No Matches)

**User**: Jessica has an old mattress with stains

**Flow**:
1. Input: `"old mattress with some stains"`
2. Select: Either option
3. AI reasoning: All orgs list "mattresses" in exclusion column
4. Result:
   ```
   ✗ No matches found
   Most organizations cannot accept used mattresses due to health regulations.
   Consider contacting your city's bulk waste pickup service.
   ```

---

## Corner Cases & Error Handling

### Corner Cases

**1. Ambiguous Descriptions**
- **Input**: `"stuff from my garage"`
- **Solution**: Frontend hint: "Be specific (e.g., 'working microwave' not 'kitchen stuff')"
- **AI response**: "Please describe specific items"

**2. Multiple Item Types**
- **Input**: `"5 cans of soup and a broken TV"`
- **Solution**: AI returns both food bank and electronics recycler
- **Frontend note**: "Consider donating these items separately"

**3. Conditional Acceptance**
- **Input**: `"couch, good condition but pet hair"`
- **Solution**: CSV includes notes about pet restrictions
- **AI surfaces**: Conditional acceptance details in reason field

**4. Quantity Limits**
- **Input**: User wants to donate 500 books
- **Solution**: CSV includes quantity limits
- **AI warns**: "Contact org first for large quantities"

---

### Technical Error Handling

**1. AWS Credentials Exposure**
- **Risk**: Committing `.env` to Git
- **Solution**: `.env` in `.gitignore`, document in README

**2. Bedrock Model Access**
- **Issue**: New accounts must request model access (5 min - 24 hours)
- **Solution**: Setup instructions emphasize this; provide error handling

**3. Free Tier Limits**
- **Limit**: ~200 queries on free tier
- **Solution**: Add request counter, warn after 50 queries

**4. Cold Start Latency**
- **Issue**: First call after idle: 3-5 seconds
- **Solution**: Loading message: "This may take a few seconds..."

**5. CSV Parsing Errors**
- **Issue**: Malformed CSV (missing quotes, commas in text)
- **Solution**: Use `csv-parser` with error handling

**6. AI Hallucinations**
- **Issue**: AI might invent organization names
- **Solution**: Prompt explicitly: "ONLY match organizations from the provided list"

**7. JSON Parsing Failures**
- **Issue**: AI returns malformed JSON
- **Solution**: Regex extraction + try/catch + retry logic + fallback error

**8. User Input Sanitization**
- **Issue**: XSS via script tags in description
- **Solution**: Use `.textContent` instead of `.innerHTML`

**9. Network Errors**
- **Issue**: Bedrock API unreachable
- **Solution**: Catch network errors, show user-friendly message

**10. Timeout Handling**
- **Issue**: Bedrock takes >30 seconds
- **Solution**: Set timeout, return 504 error with retry prompt

---

## Data Schema

### CSV Schema

```csv
name,accepts,does_not_accept,offers_pickup,pickup_rules,drop_off_address,contact
```

**Column Definitions:**

| Column | Type | Required | Description | Example |
|--------|------|----------|-------------|---------|
| `name` | String | Yes | Organization name | "Habitat ReStore" |
| `accepts` | String (comma-separated) | Yes | Items/categories accepted | "furniture, appliances, tools" |
| `does_not_accept` | String (comma-separated) | Yes | Items explicitly excluded | "clothing, food, mattresses" |
| `offers_pickup` | Enum: "yes" or "no" | Yes | Whether org offers pickup | "yes" |
| `pickup_rules` | String | No | Conditions for pickup (empty if no pickup) | "Large items only; must be functional" |
| `drop_off_address` | String | Yes | Physical address for drop-off | "456 Oak Ave, City, ST 12345" |
| `contact` | String | Yes | Phone number | "(555) 234-5678" |

---

### Sample Organizations

**1. Hope Food Pantry**
- Accepts: canned goods, non-perishable food, hygiene items
- Does NOT accept: perishables, appliances, furniture
- Pickup: No
- Address: 123 Main St
- Contact: (555) 123-4567

**2. Habitat ReStore**
- Accepts: furniture, appliances, building materials, tools
- Does NOT accept: clothing, food, mattresses
- Pickup: Yes (Large items only; must be functional)
- Address: 456 Oak Ave
- Contact: (555) 234-5678

**3. Goodwill Thrift Store**
- Accepts: clothing, shoes, accessories, small household items, books
- Does NOT accept: large appliances, mattresses, food
- Pickup: No
- Address: 789 Pine Rd
- Contact: (555) 345-6789

**4. City Animal Shelter**
- Accepts: pet supplies, blankets, towels, pet food
- Does NOT accept: used pet beds, medication, clothing
- Pickup: No
- Address: 321 Elm St
- Contact: (555) 456-7890

**5. TechRecycle Hub**
- Accepts: computers, monitors, phones, tablets, electronics
- Does NOT accept: appliances, batteries, CRT monitors
- Pickup: Yes (Bulk orders only, 10+ items)
- Address: 654 Tech Blvd
- Contact: (555) 567-8901

**6. Textile Recycle Center**
- Accepts: clothing, fabric, shoes, linens, accessories
- Does NOT accept: furniture, appliances, electronics
- Pickup: Yes (50+ pounds only)
- Address: 987 Fabric Lane
- Contact: (555) 678-9012

---

## API Specifications

### POST /api/match

**Endpoint**: `/api/match`  
**Method**: POST  
**Content-Type**: application/json

**Request Body**:
```json
{
  "description": "working mini-fridge, clean, 3 years old",
  "needsPickup": true
}
```

**Request Schema**:
```typescript
{
  description: string;   // 5-500 characters, non-empty
  needsPickup: boolean;  // true = needs pickup, false = can drop off
}
```

**Success Response (200 OK)**:
```json
{
  "success": true,
  "matches": [
    {
      "name": "Habitat ReStore",
      "reason": "Accepts functional appliances and offers pickup for large items",
      "how": "Call (555) 234-5678 to schedule pickup"
    }
  ]
}
```

**No Matches Response (200 OK)**:
```json
{
  "success": true,
  "matches": [],
  "noMatchReason": "Most organizations cannot accept used mattresses due to health regulations."
}
```

**Error Response (400 Bad Request)**:
```json
{
  "success": false,
  "error": "Description must be at least 5 characters"
}
```

**Error Response (500 Internal Server Error)**:
```json
{
  "success": false,
  "error": "AI service unavailable. Please try again."
}
```

**Error Response (504 Gateway Timeout)**:
```json
{
  "success": false,
  "error": "AI service is slow right now. Please try again."
}
```

---

## UI/UX Design

### Layout

```
┌───────────────────────────────────────────────┐
│              Donation Matcher                 │
│         Find where to donate your items       │
├───────────────────────────────────────────────┤
│                                               │
│  What would you like to donate?              │
│  ┌─────────────────────────────────────────┐ │
│  │ e.g., working mini-fridge               │ │
│  │                                         │ │
│  └─────────────────────────────────────────┘ │
│                                               │
│  Can you transport it?                        │
│  ( ) I can drop it off                        │
│  (•) I need pickup                            │
│                                               │
│         [ Find Matches ]                      │
│                                               │
│  ┌─────────────────────────────────────────┐ │
│  │  ✓ We found 1 match for you!            │ │
│  │                                         │ │
│  │  ┌───────────────────────────────────┐ │ │
│  │  │ 📦 Habitat ReStore                │ │ │
│  │  │                                   │ │ │
│  │  │ Why they'll take it:              │ │ │
│  │  │ Accepts functional appliances and │ │ │
│  │  │ offers pickup for large items     │ │ │
│  │  │                                   │ │ │
│  │  │ How to donate:                    │ │ │
│  │  │ Call (555) 234-5678 to schedule   │ │ │
│  │  │ pickup                            │ │ │
│  │  └───────────────────────────────────┘ │ │
│  └─────────────────────────────────────────┘ │
│                                               │
└───────────────────────────────────────────────┘
```

### Color Scheme
- **Primary**: Blue (#3B82F6) - buttons, links
- **Success**: Green (#10B981) - match cards
- **Error**: Red (#EF4444) - error messages
- **Background**: Light gray (#F9FAFB)
- **Text**: Dark gray (#1F2937)

### Typography
- **Font**: System fonts (San Francisco, Segoe UI, Roboto)
- **Heading**: 24px, bold
- **Body**: 16px, regular
- **Small**: 14px, regular

### Responsive Design
- **Desktop**: Max width 600px, centered
- **Mobile**: Full width with 16px padding
- **Touch targets**: Minimum 44px height for buttons

---

## Real-World Usefulness

### Primary Value
1. **Saves Time**: 30 seconds vs 20-30 minutes of manual research
2. **Reduces Friction**: Makes donation feel as easy as search
3. **Everyday Language**: No need to know nonprofit jargon
4. **Pickup Logic**: Immediately shows which orgs offer pickup

### Secondary Value
5. **Local Knowledge**: Customizable for specific communities
6. **Educational**: Users discover local nonprofits
7. **Reduces Waste**: Filters inappropriate donations upfront

### Use Cases
- **College move-out day**: Kiosks help students sort donations quickly
- **Spring cleaning**: Families donate more instead of trashing
- **Nonprofit efficiency**: Reduces "do you accept X?" phone calls

---

## Model Switching

To switch from Haiku to Sonnet (slower but more accurate):

**Edit `.env`:**
```bash
# Change this line:
BEDROCK_MODEL_ID=anthropic.claude-3-haiku-20240307-v1:0

# To:
BEDROCK_MODEL_ID=anthropic.claude-3-5-sonnet-20241022-v2:0
```

**Restart server:**
```bash
# Ctrl+C to stop
node server.js
```

**Tradeoffs:**
- **Haiku**: ~2s response, $0.00025/query, 200 free queries
- **Sonnet**: ~3s response, $0.003/query (12x more), 16 free queries

---

## File Structure

```
/Users/riteshsenthil/Documents/RiteshSenthil/Per/Hackathon/prep/
├── server.js                    # Express server + Bedrock integration
├── public/
│   ├── index.html              # Single-page UI
│   └── styles.css              # Styling
├── data/
│   └── organizations.csv       # 6 sample nonprofits
├── package.json                # Dependencies
├── package-lock.json           # Auto-generated
├── .env                        # AWS credentials (NOT committed)
├── .env.example                # Template for students
├── .gitignore                  # Exclude .env, node_modules
├── README.md                   # Setup guide + test cases
├── DESIGN.md                   # This file
├── TASKS.md                    # Build task tracker
└── node_modules/               # Auto-generated dependencies
```

---

**Document Version**: 1.0  
**Last Updated**: December 2024  
**Status**: Ready for implementation
