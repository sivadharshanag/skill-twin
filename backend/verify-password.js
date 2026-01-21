import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import User from './src/models/User.model.js';

dotenv.config();

async function verifyPassword() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/skilltwin');
    console.log('✅ Connected to MongoDB\n');

    const testEmail = 'test@test.com';
    const user = await User.findOne({ email: testEmail }).select('+password');
    
    if (!user) {
      console.log('❌ User not found:', testEmail);
      process.exit(1);
    }

    console.log('📧 User found:', user.email);
    console.log('👤 Name:', user.name);
    console.log('\n🔐 Testing passwords:');
    
    const passwords = ['password123', 'Password123', 'test123', 'admin123'];
    
    for (const pwd of passwords) {
      const isValid = await bcrypt.compare(pwd, user.password);
      console.log(`   "${pwd}": ${isValid ? '✅ VALID' : '❌ invalid'}`);
    }
    
    console.log('\n✅ Use the VALID password above to login');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

verifyPassword();
