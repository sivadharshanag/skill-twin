import dotenv from 'dotenv';
import axios from 'axios';

dotenv.config();

const apiKeys = [
  process.env.GEMINI_API_KEY,
  process.env.GEMINI_API_KEY_2,
  process.env.GEMINI_API_KEY_3
].filter(Boolean);

console.log(`Testing ${apiKeys.length} API keys...\n`);

for (let i = 0; i < apiKeys.length; i++) {
  const apiKey = apiKeys[i];
  console.log(`\n🔑 API Key ${i + 1}:`);
  
  try {
    const response = await axios.get(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
    );
    
    const models = response.data.models || [];
    console.log(`Found ${models.length} models:`);
    
    models.forEach(model => {
      const name = model.name.replace('models/', '');
      const supportedMethods = model.supportedGenerationMethods || [];
      if (supportedMethods.includes('generateContent')) {
        console.log(`  ✅ ${name}`);
      }
    });
  } catch (error) {
    console.log(`  ❌ Error: ${error.response?.data?.error?.message || error.message}`);
  }
}
