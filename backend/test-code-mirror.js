import axios from 'axios';

const API_URL = 'http://localhost:3001/api';
const TOKEN = process.env.TEST_TOKEN || 'your-jwt-token-here'; // Replace with actual token

const headers = {
  'Authorization': `Bearer ${TOKEN}`,
  'Content-Type': 'application/json'
};

console.log('🧪 Testing Code Mirror API Endpoints...\n');

// Test 1: Trace Execution
async function testTraceExecution() {
  console.log('1️⃣ Testing POST /api/code-mirror/trace');
  try {
    const testCode = `function fibonacci(n) {
  if (n <= 1) return n;
  return fibonacci(n - 1) + fibonacci(n - 2);
}
console.log(fibonacci(5));`;

    const response = await axios.post(
      `${API_URL}/code-mirror/trace`,
      {
        code: testCode,
        language: 'javascript'
      },
      { headers }
    );

    console.log('✅ Trace created successfully');
    console.log(`   Trace ID: ${response.data.traceId}`);
    console.log(`   Total Steps: ${response.data.totalSteps}`);
    console.log(`   Flow Alignment: ${response.data.alignment.flowAlignment}%`);
    console.log(`   Potential Bugs: ${response.data.insights.potentialBugs.length}`);
    
    return response.data.traceId;
  } catch (error) {
    console.log('❌ Failed:', error.response?.data || error.message);
    return null;
  }
}

// Test 2: Get Trace Details
async function testGetTrace(traceId) {
  console.log('\n2️⃣ Testing GET /api/code-mirror/trace/:traceId');
  try {
    const response = await axios.get(
      `${API_URL}/code-mirror/trace/${traceId}`,
      { headers }
    );

    console.log('✅ Trace retrieved successfully');
    console.log(`   Execution Steps: ${response.data.executionSteps.length}`);
    console.log(`   Language: ${response.data.language}`);
    console.log(`   Status: ${response.data.status}`);
  } catch (error) {
    console.log('❌ Failed:', error.response?.data || error.message);
  }
}

// Test 3: Get All Traces
async function testGetTraces() {
  console.log('\n3️⃣ Testing GET /api/code-mirror/traces');
  try {
    const response = await axios.get(
      `${API_URL}/code-mirror/traces?limit=5`,
      { headers }
    );

    console.log('✅ Traces list retrieved successfully');
    console.log(`   Total Traces: ${response.data.total}`);
    console.log(`   Returned: ${response.data.traces.length}`);
    console.log(`   Has More: ${response.data.hasMore}`);
  } catch (error) {
    console.log('❌ Failed:', error.response?.data || error.message);
  }
}

// Test 4: Get Single Step
async function testGetStep(traceId) {
  console.log('\n4️⃣ Testing POST /api/code-mirror/step');
  try {
    const response = await axios.post(
      `${API_URL}/code-mirror/step`,
      {
        traceId,
        stepNumber: 1
      },
      { headers }
    );

    console.log('✅ Step retrieved successfully');
    console.log(`   Step Number: ${response.data.step.stepNumber}`);
    console.log(`   Line Number: ${response.data.step.lineNumber}`);
    console.log(`   Code: ${response.data.step.code.substring(0, 50)}...`);
    console.log(`   Has Next: ${response.data.hasNext}`);
  } catch (error) {
    console.log('❌ Failed:', error.response?.data || error.message);
  }
}

// Test 5: Get Statistics
async function testGetStats() {
  console.log('\n5️⃣ Testing GET /api/code-mirror/stats');
  try {
    const response = await axios.get(
      `${API_URL}/code-mirror/stats`,
      { headers }
    );

    console.log('✅ Stats retrieved successfully');
    console.log(`   Total Traces: ${response.data.totalTraces}`);
    console.log(`   Average Flow Alignment: ${response.data.averageFlowAlignment}%`);
    console.log(`   Total Bugs Found: ${response.data.totalBugsFound}`);
    console.log(`   Total Logic Errors: ${response.data.totalLogicErrors}`);
  } catch (error) {
    console.log('❌ Failed:', error.response?.data || error.message);
  }
}

// Run all tests
async function runTests() {
  const traceId = await testTraceExecution();
  
  if (traceId) {
    await testGetTrace(traceId);
    await testGetStep(traceId);
  }
  
  await testGetTraces();
  await testGetStats();
  
  console.log('\n✅ All tests completed!\n');
}

runTests();
