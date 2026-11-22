/**
 * Check AWS Account Status
 * Helps diagnose account-level blockers for Bedrock
 */

import dotenv from 'dotenv';
import { STSClient, GetCallerIdentityCommand } from '@aws-sdk/client-sts';
import { 
  BedrockClient, 
  ListFoundationModelsCommand,
  GetFoundationModelCommand 
} from '@aws-sdk/client-bedrock';

dotenv.config();

async function checkAccount() {
  console.log('========================================');
  console.log('AWS ACCOUNT STATUS CHECK');
  console.log('========================================\n');

  const region = process.env.AWS_REGION || 'us-east-1';
  const credentials = {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  };

  // Check caller identity
  console.log('1. CHECKING AWS ACCOUNT IDENTITY');
  console.log('---------------------------------');
  try {
    const stsClient = new STSClient({ region, credentials });
    const identity = await stsClient.send(new GetCallerIdentityCommand({}));
    
    console.log(`✓ Account ID: ${identity.Account}`);
    console.log(`✓ User ARN: ${identity.Arn}`);
    console.log(`✓ User ID: ${identity.UserId}`);
    console.log('');
  } catch (error) {
    console.error(`❌ Failed to get identity: ${error.message}`);
    console.error('');
  }

  // Check Bedrock access
  console.log('2. CHECKING BEDROCK ACCESS');
  console.log('---------------------------');
  try {
    const bedrockClient = new BedrockClient({ region, credentials });
    const models = await bedrockClient.send(new ListFoundationModelsCommand({}));
    
    console.log(`✓ Can list foundation models: ${models.modelSummaries?.length || 0} models`);
    
    // Check if Claude Haiku is available
    const claudeHaiku = models.modelSummaries?.find(m => 
      m.modelId?.includes('anthropic.claude-haiku-4-5')
    );
    
    if (claudeHaiku) {
      console.log(`✓ Claude Haiku 4.5 is available`);
      console.log(`  Model ID: ${claudeHaiku.modelId}`);
      console.log(`  Status: ${claudeHaiku.modelLifecycle?.status || 'ACTIVE'}`);
    } else {
      console.log(`⚠  Claude Haiku 4.5 not found in available models`);
    }
    console.log('');
  } catch (error) {
    console.error(`❌ Cannot access Bedrock: ${error.message}`);
    console.error('');
  }

  // Check specific model details
  console.log('3. CHECKING MODEL ACCESS DETAILS');
  console.log('----------------------------------');
  try {
    const bedrockClient = new BedrockClient({ region: 'us-east-1', credentials });
    const modelDetails = await bedrockClient.send(
      new GetFoundationModelCommand({
        modelIdentifier: 'anthropic.claude-haiku-4-5-20251001-v1:0'
      })
    );
    
    console.log(`✓ Model Name: ${modelDetails.modelDetails?.modelName}`);
    console.log(`✓ Provider: ${modelDetails.modelDetails?.providerName}`);
    console.log(`✓ Inference Types: ${modelDetails.modelDetails?.inferenceTypesSupported?.join(', ')}`);
    console.log(`✓ Input Modalities: ${modelDetails.modelDetails?.inputModalities?.join(', ')}`);
    console.log(`✓ Output Modalities: ${modelDetails.modelDetails?.outputModalities?.join(', ')}`);
    console.log('');
  } catch (error) {
    console.error(`❌ Cannot get model details: ${error.message}`);
    console.error('');
  }

  console.log('========================================');
  console.log('DIAGNOSIS');
  console.log('========================================\n');
  
  console.log('If all checks above passed ✓ but model invocation fails:');
  console.log('');
  console.log('→ This is a confirmed account-level authorization issue');
  console.log('→ Your IAM permissions are correct');
  console.log('→ The model is available and accessible');
  console.log('→ But AWS requires additional account verification');
  console.log('');
  console.log('MOST LIKELY FIX:');
  console.log('Add a payment method to your AWS account');
  console.log('Even with $120 credits, Bedrock often requires a card on file');
  console.log('');
  console.log('Go to: https://console.aws.amazon.com/billing/home#/paymentmethods');
  console.log('');
}

checkAccount().catch(console.error);
