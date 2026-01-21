import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import User from './src/models/User.model.js';

dotenv.config();

async function createRecruiter() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/skilltwin');
    console.log('✅ Connected to MongoDB\n');

    const recruiterEmail = 'recruiter@test.com';
    
    // Check if recruiter already exists
    const existing = await User.findOne({ email: recruiterEmail });
    if (existing) {
      console.log('✅ Recruiter already exists!');
      console.log('\n📋 Login Credentials:');
      console.log('Email: recruiter@test.com');
      console.log('Password: password123');
      console.log('Role: recruiter');
      process.exit(0);
    }

    // Create recruiter
    const hashedPassword = await bcrypt.hash('password123', 10);
    
    const recruiter = await User.create({
      name: 'Test Recruiter',
      email: recruiterEmail,
      password: hashedPassword,
      role: 'recruiter',
      avatar: 'TR'
    });

    console.log('✅ Recruiter created successfully!\n');
    console.log('📋 Login Credentials:');
    console.log('Email: recruiter@test.com');
    console.log('Password: password123');
    console.log('Role: recruiter');
    console.log('\nUser ID:', recruiter._id);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

createRecruiter();
