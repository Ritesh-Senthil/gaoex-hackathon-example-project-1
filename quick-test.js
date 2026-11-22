/**
 * Quick Test Suite
 * Runs all 3 test cases once AWS Bedrock is working
 */

import dotenv from 'dotenv';
dotenv.config();

const API_URL = `http://localhost:${process.env.PORT || 3000}/api/match`;

const testCases = [
  {
    name: 'Test 1: Mini-fridge with pickup',
    input: {
      description: 'working mini-fridge, clean, 3 years old',
      needsPickup: true
    },
    expected: 'Habitat ReStore'
  },
  {
    name: 'Test 2: Canned food drop-off',
    input: {
      description: '10 cans of soup and beans',
      needsPickup: false
    },
    expected: 'Hope Food Pantry'
  },
  {
    name: 'Test 3: Broken mattress (no match)',
    input: {
      description: 'old mattress with some stains',
      needsPickup: false
    },
    expected: 'noMatchReason',  // Check for noMatchReason field instead
    isNoMatch: true
  }
];

async function runTests() {
  console.log('========================================');
  console.log('DONATION MATCHER - QUICK TEST SUITE');
  console.log('========================================\n');

  console.log(`Testing API at: ${API_URL}\n`);

  let passed = 0;
  let failed = 0;

  for (const test of testCases) {
    console.log(`📋 ${test.name}`);
    console.log(`   Input: ${JSON.stringify(test.input)}`);

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(test.input)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      console.log(`   Response:`, JSON.stringify(result, null, 2));

      // Validation logic
      if (test.isNoMatch) {
        // For no-match tests, check that matches array is empty and noMatchReason exists
        if (result.matches && result.matches.length === 0 && result.noMatchReason) {
          console.log(`   ✅ PASS - No matches found with explanation\n`);
          passed++;
        } else {
          console.log(`   ⚠️  UNEXPECTED - Expected no matches but got: ${result.matches?.length || 0} matches\n`);
          failed++;
        }
      } else {
        // For regular tests, check if result contains expected organization name
        const resultStr = JSON.stringify(result).toLowerCase();
        if (resultStr.includes(test.expected.toLowerCase())) {
          console.log(`   ✅ PASS - Contains "${test.expected}"\n`);
          passed++;
        } else {
          console.log(`   ⚠️  UNEXPECTED - Expected "${test.expected}" but got something else\n`);
          failed++;
        }
      }
    } catch (error) {
      console.log(`   ❌ FAIL - ${error.message}\n`);
      failed++;
    }
  }

  console.log('========================================');
  console.log('TEST RESULTS');
  console.log('========================================');
  console.log(`✅ Passed: ${passed}/${testCases.length}`);
  console.log(`❌ Failed: ${failed}/${testCases.length}`);
  
  if (failed === 0) {
    console.log('\n🎉 ALL TESTS PASSED! Project is 100% complete!');
  } else if (failed === testCases.length) {
    console.log('\n⚠️  All tests failed. Make sure the server is running:');
    console.log('   npm start');
  } else {
    console.log('\n⚠️  Some tests failed. Review the output above.');
  }
  
  console.log('========================================\n');
}

// Check if server is running first
console.log('Checking if server is running...');
setTimeout(() => {
  runTests().catch(error => {
    console.error('\n❌ ERROR:', error.message);
    console.error('\nMake sure the server is running in another terminal:');
    console.error('   npm start\n');
  });
}, 1000);
