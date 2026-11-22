import { BedrockClient, ListFoundationModelsCommand } from '@aws-sdk/client-bedrock';
import dotenv from 'dotenv';

dotenv.config();

const client = new BedrockClient({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  }
});

const command = new ListFoundationModelsCommand({
  byProvider: 'Anthropic'
});

try {
  const response = await client.send(command);
  console.log('\n✅ Available Anthropic Models in Bedrock:\n');
  
  response.modelSummaries
    .filter(model => model.modelId.includes('claude'))
    .forEach(model => {
      console.log(`📋 ${model.modelName}`);
      console.log(`   ID: ${model.modelId}`);
      console.log(`   Status: ${model.modelLifecycle?.status || 'ACTIVE'}`);
      console.log('');
    });
} catch (error) {
  console.error('❌ Error listing models:', error.message);
}
