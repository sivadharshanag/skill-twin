/**
 * Regulation Engine Test Script
 * Tests all regulation endpoints with sample scenarios
 */

const API_BASE = 'http://localhost:3001/api';

// You'll need to replace this with a valid JWT token from your logged-in session
// To get a token: Login via the frontend, open DevTools > Application > Local Storage > copy the 'token' value
const AUTH_TOKEN = process.env.AUTH_TOKEN || 'YOUR_JWT_TOKEN_HERE';

const headers = {
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${AUTH_TOKEN}`
};

async function testEndpoint(name, url, options = {}) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`Testing: ${name}`);
  console.log(`${'='.repeat(60)}`);
  
  try {
    const response = await fetch(`${API_BASE}${url}`, {
      ...options,
      headers: { ...headers, ...options.headers }
    });
    
    const data = await response.json();
    
    console.log(`Status: ${response.status}`);
    console.log(`Response:`, JSON.stringify(data, null, 2));
    
    return data;
  } catch (error) {
    console.error(`Error:`, error.message);
    return null;
  }
}

async function runTests() {
  console.log('\n🚀 REGULATION ENGINE TEST SUITE\n');
  console.log(`Using token: ${AUTH_TOKEN.substring(0, 20)}...`);
  
  // Test 1: Practice Eligibility - Timed Mode
  await testEndpoint(
    '1. Practice Eligibility - Timed Mode',
    '/regulation/practice-eligibility/timed?skillName=React'
  );
  
  // Test 2: Practice Eligibility - Interview Mode
  await testEndpoint(
    '2. Practice Eligibility - Interview Mode',
    '/regulation/practice-eligibility/interview'
  );
  
  // Test 3: Practice Eligibility - Pressure Mode
  await testEndpoint(
    '3. Practice Eligibility - Pressure Mode',
    '/regulation/practice-eligibility/pressure?skillName=JavaScript'
  );
  
  // Test 4: Roadmap Progression - Week 2
  await testEndpoint(
    '4. Roadmap Progression - Week 2',
    '/regulation/roadmap-progression/2'
  );
  
  // Test 5: Roadmap Progression - Week 5 (Advanced)
  await testEndpoint(
    '5. Roadmap Progression - Week 5 (Advanced)',
    '/regulation/roadmap-progression/5'
  );
  
  // Test 6: Adapt Difficulty
  await testEndpoint(
    '6. Adapt Difficulty',
    '/regulation/adapt-difficulty',
    {
      method: 'POST',
      body: JSON.stringify({
        skillName: 'React',
        currentDifficulty: 'medium'
      })
    }
  );
  
  // Test 7: Feature Access - Internship Applications
  await testEndpoint(
    '7. Feature Access - Internship Applications',
    '/regulation/feature-access/internship_applications'
  );
  
  // Test 8: Feature Access - Advanced Simulations
  await testEndpoint(
    '8. Feature Access - Advanced Simulations',
    '/regulation/feature-access/advanced_simulations'
  );
  
  // Test 9: Feature Access - Peer Comparison
  await testEndpoint(
    '9. Feature Access - Peer Comparison',
    '/regulation/feature-access/peer_comparison'
  );
  
  // Test 10: Intervention Message - Overview Context
  await testEndpoint(
    '10. Intervention Message - Overview',
    '/regulation/intervention-message?context=overview'
  );
  
  // Test 11: Intervention Message - Practice Context
  await testEndpoint(
    '11. Intervention Message - Practice',
    '/regulation/intervention-message?context=practice'
  );
  
  // Test 12: Dashboard - All Checks
  await testEndpoint(
    '12. Dashboard - All Regulation Checks',
    '/regulation/dashboard'
  );
  
  console.log('\n' + '='.repeat(60));
  console.log('✅ TEST SUITE COMPLETE');
  console.log('='.repeat(60) + '\n');
}

// Run tests
runTests().catch(console.error);
