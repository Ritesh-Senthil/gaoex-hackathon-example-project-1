/**
 * Diagnostic script to check AWS Bedrock access
 * This helps identify the specific authorization issue
 */

import dotenv from 'dotenv';
import {
  BedrockRuntimeClient,
  InvokeModelCommand,
} from '@aws-sdk/client-bedrock-runtime';
import {
  BedrockClient,
  ListFoundationModelsCommand,
  GetInferenceProfileCommand,
} from '@aws-sdk/client-bedrock';

dotenv.config();

async function diagnose() {
  console.log('========================================');
  console.log('AWS BEDROCK DIAGNOSTIC TOOL');
  console.log('========================================\n');

  // Check environment variables
  console.log('1. ENVIRONMENT CHECK');
  console.log('-------------------');
  console.log(`✓ AWS_REGION: ${process.env.AWS_REGION || 'NOT SET'}`);
  console.log(`✓ AWS_ACCESS_KEY_ID: ${process.env.AWS_ACCESS_KEY_ID ? '***' + process.env.AWS_ACCESS_KEY_ID.slice(-4) : 'NOT SET'}`);
  console.log(`✓ AWS_SECRET_ACCESS_KEY: ${process.env.AWS_SECRET_ACCESS_KEY ? '***' + process.env.AWS_SECRET_ACCESS_KEY.slice(-4) : 'NOT SET'}`);
  console.log(`✓ BEDROCK_MODEL_ID: ${process.env.BEDROCK_MODEL_ID || 'NOT SET'}`);
  console.log('');

  if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
    console.error('❌ ERROR: AWS credentials not found in .env file');
    process.exit(1);
  }

  const region = process.env.AWS_REGION || 'us-east-1';
  const credentials = {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  };

  // Test 1: List Foundation Models (basic permission)
  console.log('2. TESTING BEDROCK API PERMISSIONS');
  console.log('-----------------------------------');
  
  try {
    const bedrockClient = new BedrockClient({ region, credentials });
    const listCommand = new ListFoundationModelsCommand({});
    const models = await bedrockClient.send(listCommand);
    
    console.log(`✓ SUCCESS: Listed ${models.modelSummaries?.length || 0} foundation models`);
    console.log('  → Your IAM user can access Bedrock API');
    console.log('');
  } catch (error) {
    console.error('❌ FAILED: Cannot list foundation models');
    console.error(`  Error: ${error.name} - ${error.message}`);
    console.error('  → Your IAM user may not have basic Bedrock permissions');
    console.error('');
  }

  // Test 2: Get Inference Profile
  console.log('3. TESTING INFERENCE PROFILE ACCESS');
  console.log('------------------------------------');
  
  try {
    const bedrockClient = new BedrockClient({ 
      region: 'us-east-2', // Profile is in us-east-2
      credentials 
    });
    
    const profileCommand = new GetInferenceProfileCommand({
      inferenceProfileIdentifier: 'ijee5krj02v8'
    });
    
    const profile = await bedrockClient.send(profileCommand);
    console.log(`✓ SUCCESS: Retrieved inference profile`);
    console.log(`  Name: ${profile.inferenceProfileName || 'N/A'}`);
    console.log(`  Status: ${profile.status || 'N/A'}`);
    console.log(`  Model ARN: ${profile.models?.[0]?.modelArn || 'N/A'}`);
    console.log('');
  } catch (error) {
    console.error('❌ FAILED: Cannot access inference profile');
    console.error(`  Error: ${error.name} - ${error.message}`);
    console.error('  → The inference profile may not exist or you lack permissions');
    console.error('');
  }

  // Test 3: Invoke Model (the actual blocker)
  console.log('4. TESTING MODEL INVOCATION');
  console.log('----------------------------');
  
  try {
    const runtimeClient = new BedrockRuntimeClient({ 
      region: 'us-east-2',
      credentials 
    });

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

    const invokeCommand = new InvokeModelCommand({
      modelId: process.env.BEDROCK_MODEL_ID,
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify(testPrompt),
    });

    const response = await runtimeClient.send(invokeCommand);
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    
    console.log('✓ SUCCESS: Model invocation works!');
    console.log(`  Response: ${responseBody.content?.[0]?.text || JSON.stringify(responseBody)}`);
    console.log('  → AWS Bedrock is fully operational! 🎉');
    console.log('');
  } catch (error) {
    console.error('❌ FAILED: Cannot invoke model');
    console.error(`  Error: ${error.name}`);
    console.error(`  Message: ${error.message}`);
    console.error(`  HTTP Status: ${error.$metadata?.httpStatusCode || 'N/A'}`);
    console.error('');
    
    if (error.name === 'ValidationException') {
      console.error('⚠️  DIAGNOSIS: ACCOUNT AUTHORIZATION ISSUE');
      console.error('');
      console.error('This is the known blocker. Your account needs additional authorization.');
      console.error('');
      console.error('SOLUTIONS:');
      console.error('');
      console.error('1. ADD PAYMENT METHOD (Fastest - try this first)');
      console.error('   → Go to: https://console.aws.amazon.com/billing/home#/paymentmethods');
      console.error('   → Add a credit/debit card');
      console.error('   → Wait 10-15 minutes, then re-run this test');
      console.error('');
      console.error('2. CHECK SERVICE QUOTAS');
      console.error('   → Go to: https://console.aws.amazon.com/servicequotas/home/services/bedrock/quotas');
      console.error('   → Look for "InvokeModel API requests per minute"');
      console.error('   → If 0 or unavailable, request quota increase');
      console.error('');
      console.error('3. SUBMIT AWS SUPPORT TICKET');
      console.error('   → Use template in HANDOVER.md');
      console.error('   → Expected response: 4-24 hours');
      console.error('');
      console.error('4. TRY BEDROCK PLAYGROUND');
      console.error('   → Go to: https://console.aws.amazon.com/bedrock/home?region=us-east-1#/text-playground');
      console.error('   → Test the model manually with the prompt from HANDOVER.md');
      console.error('   → If playground works, the issue is API-specific authorization');
      console.error('');
    }
  }

  console.log('========================================');
  console.log('DIAGNOSTIC COMPLETE');
  console.log('========================================');
}

// Run diagnostics
diagnose().catch(console.error);
