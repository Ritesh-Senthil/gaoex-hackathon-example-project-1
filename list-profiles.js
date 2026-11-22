import { BedrockClient, ListInferenceProfilesCommand } from '@aws-sdk/client-bedrock';
import dotenv from 'dotenv';

dotenv.config();

const client = new BedrockClient({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  }
});

const command = new ListInferenceProfilesCommand({});

try {
  const response = await client.send(command);
  console.log('\n✅ Available Inference Profiles:\n');
  
  response.inferenceProfileSummaries.forEach(profile => {
    if (profile.inferenceProfileName.includes('claude')) {
      console.log(`📋 ${profile.inferenceProfileName}`);
      console.log(`   ID: ${profile.inferenceProfileId}`);
      console.log(`   Type: ${profile.type}`);
      console.log('');
    }
  });
} catch (error) {
  console.error('❌ Error listing profiles:', error.message);
}
