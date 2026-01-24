import fetch from 'node-fetch';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3001';
const TEST_EMAIL = process.argv[2] || 'ivipin17@gmail.com';

async function testAllEmails() {
  console.log(`📧 Testing all email types to: ${TEST_EMAIL}`);
  console.log(`🔗 Backend URL: ${BASE_URL}`);
  console.log('');
  
  try {
    const response = await fetch(`${BASE_URL}/api/email/test-all`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: TEST_EMAIL })
    });
    
    const data = await response.json();
    
    console.log('📨 Email Test Results:');
    console.log('=======================');
    
    if (data.results) {
      Object.entries(data.results).forEach(([emailType, result]) => {
        const status = result.success ? '✅' : '❌';
        console.log(`${status} ${emailType}: ${result.success ? 'Sent' : result.error}`);
      });
    }
    
    console.log('');
    console.log(`📊 Summary: ${data.message}`);
    
  } catch (error) {
    console.error('❌ Error testing emails:', error.message);
    console.log('');
    console.log('Make sure the backend server is running on port 3001');
  }
}

testAllEmails();
