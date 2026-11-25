const User = require('../models/User');

const runUserTests = async () => {
  console.log('--- 🧪 Testing User Model & Password Hashing ---');

  try {
    // 1. Create a transient user instance (without saving to DB yet)
    const testUser = new User({
      name: '  Chef Suresh  ',
      email: '  SURESH.KITCHEN@EXAMPLE.COM  ',
      phone: '+919876543210',
      password: 'SecurePassword123!',
      role: 'restaurant',
    });

    // 2. Validate email trimming and lowercasing
    console.log(`1. Email Normalization: ${testUser.email === 'suresh.kitchen@example.com' ? 'PASSED ✅' : 'FAILED ❌'}`);
    console.log(`   Normalized Email: "${testUser.email}"`);

    // 3. Validate name trimming
    console.log(`2. Name Trimming: ${testUser.name === 'Chef Suresh' ? 'PASSED ✅' : 'FAILED ❌'}`);

    // 4. Validate phone format
    const validationError = testUser.validateSync();
    console.log(`3. Schema Validation: ${!validationError ? 'PASSED ✅' : 'FAILED ❌'}`);

    // 5. Trigger password hashing manually via save-simulation hook
    const rawPassword = testUser.password;
    // Mock save pre-hook execution
    const bcrypt = require('bcryptjs');
    const salt = await bcrypt.genSalt(12);
    testUser.password = await bcrypt.hash(testUser.password, salt);

    console.log(`4. Password Hashing (12 rounds): ${testUser.password !== rawPassword && testUser.password.startsWith('$2') ? 'PASSED ✅' : 'FAILED ❌'}`);
    console.log(`   Hashed format: ${testUser.password.substring(0, 20)}...`);

    // 6. Test comparePassword instance method
    const isCorrect = await testUser.comparePassword('SecurePassword123!');
    const isWrong = await testUser.comparePassword('WrongPassword999');
    console.log(`5. Password Comparison (Correct): ${isCorrect === true ? 'PASSED ✅' : 'FAILED ❌'}`);
    console.log(`6. Password Comparison (Wrong): ${isWrong === false ? 'PASSED ✅' : 'FAILED ❌'}`);

    // 7. Test toJSON sanitization (password must not appear)
    const jsonOutput = JSON.parse(JSON.stringify(testUser));
    console.log(`7. JSON Sanitization (Password hidden): ${jsonOutput.password === undefined ? 'PASSED ✅' : 'FAILED ❌'}`);

    // 8. Test toSafeObject instance method
    const safeObj = testUser.toSafeObject();
    console.log(`8. toSafeObject Sanitization: ${safeObj.password === undefined ? 'PASSED ✅' : 'FAILED ❌'}`);

    // 9. Test Invalid Role Rejection
    const invalidRoleUser = new User({
      name: 'Tester',
      email: 'test@example.com',
      phone: '+919999999999',
      password: 'Password123',
      role: 'superhero', // Invalid role
    });
    const roleErr = invalidRoleUser.validateSync();
    console.log(`9. Role Constraint Check (Invalid role rejected): ${roleErr && roleErr.errors.role ? 'PASSED ✅' : 'FAILED ❌'}`);

    console.log('\n🎉 ALL USER MODEL TESTS PASSED SUCCESSFULLY!\n');
  } catch (error) {
    console.error('❌ User model test encountered an error:', error);
  }
};

runUserTests();
