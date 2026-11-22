/**
 * Test Different Invocation Methods
 * Since playground works, let's find the right API call format
 */

import dotenv from 'dotenv';
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';

dotenv.config();

const credentials = {
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
};

const testPrompt = {
  anthropic_version: "bedrock-2023-05-31",
  max_tokens: 100,
  messages: [
    {
      role: "user",
      content: "Say 'test successful' if you can read this."
    }
  ]
};

async function testMethod(description, region, modelId) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`TEST: ${description}`);
  console.log(`${'='.repeat(60)}`);
  console.log(`Region: ${region}`);
  console.log(`Model ID: ${modelId}`);
  console.log('');

  try {
    const client = new BedrockRuntimeClient({ region, credentials });
    
    const command = new InvokeModelCommand({
      modelId: modelId,
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify(testPrompt),
    });

    const response = await client.send(command);
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    
    console.log('✅ SUCCESS!');
    console.log(`Response: ${responseBody.content?.[0]?.text || JSON.stringify(responseBody)}`);
    console.log(`\n🎉 THIS METHOD WORKS! Use these settings in your .env:`);
    console.log(`   AWS_REGION=${region}`);
    console.log(`   BEDROCK_MODEL_ID=${modelId}`);
    
    return true;
  } catch (error) {
    console.log('❌ FAILED');
    console.log(`Error: ${error.name}`);
    console.log(`Message: ${error.message}`);
    return false;
  }
}

async function runAllTests() {
  console.log('\n' + '='.repeat(60));
  console.log('TESTING DIFFERENT INVOCATION METHODS');
  console.log('='.repeat(60));
  console.log('Since playground works, one of these should work too...\n');

  const tests = [
    {
      description: 'Method 1: Inference profile in us-east-2',
      region: 'us-east-2',
      modelId: 'arn:aws:bedrock:us-east-2:505464394542:inference-profile/ijee5krj02v8'
    },
    {
      description: 'Method 2: Inference profile in us-east-1',
      region: 'us-east-1',
      modelId: 'arn:aws:bedrock:us-east-2:505464394542:inference-profile/ijee5krj02v8'
    },
    {
      description: 'Method 3: Direct model ID in us-east-1',
      region: 'us-east-1',
      modelId: 'anthropic.claude-haiku-4-5-20251001-v1:0'
    },
    {
      description: 'Method 4: Direct model ID in us-east-2',
      region: 'us-east-2',
      modelId: 'anthropic.claude-haiku-4-5-20251001-v1:0'
    },
    {
      description: 'Method 5: Cross-region model ID in us-east-1',
      region: 'us-east-1',
      modelId: 'us.anthropic.claude-haiku-4-5-20251001-v1:0'
    },
    {
      description: 'Method 6: Cross-region model ID in us-east-2',
      region: 'us-east-2',
      modelId: 'us.anthropic.claude-haiku-4-5-20251001-v1:0'
    },
    {
      description: 'Method 7: Just the profile ID in us-east-2',
      region: 'us-east-2',
      modelId: 'ijee5krj02v8'
    },
  ];

  let successCount = 0;

  for (const test of tests) {
    const success = await testMethod(test.description, test.region, test.modelId);
    if (success) {
      successCount++;
      console.log('\n✨ Found working method! You can stop here or test remaining methods.\n');
      // Don't break - test all to see all working options
    }
    await new Promise(resolve => setTimeout(resolve, 1000)); // Rate limiting
  }

  console.log('\n' + '='.repeat(60));
  console.log('SUMMARY');
  console.log('='.repeat(60));
  console.log(`Working methods: ${successCount} / ${tests.length}`);
  
  if (successCount === 0) {
    console.log('\n❌ No methods worked. This might still be an account issue.');
    console.log('   But since playground worked, let me try one more thing...');
  } else {
    console.log('\n✅ Update your .env with the working method above!');
  }
}

runAllTests().catch(console.error);
