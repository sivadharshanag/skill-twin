import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
  avatar: String,
  onboarding: Object
});

const User = mongoose.model('User', userSchema);

async function createTestUser() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Check if user exists
    const existingUser = await User.findOne({ email: 'test@test.com' });
    
    if (existingUser) {
      console.log('✅ Test user already exists');
      console.log('Email: test@test.com');
      console.log('Password: password123');
      console.log('\nUse these credentials to login!');
    } else {
      // Create new test user
      const hashedPassword = await bcrypt.hash('password123', 10);
      
      const newUser = new User({
        name: 'Test User',
        email: 'test@test.com',
        password: hashedPassword,
        avatar: 'TU',
        onboarding: {
          completed: true,
          targetRole: 'Frontend Developer Intern',
          hoursPerDay: 2,
          targetWeeks: 8,
          experienceLevel: 'beginner'
        }
      });

      await newUser.save();
      console.log('✅ Test user created successfully!');
      console.log('\nLogin Credentials:');
      console.log('Email: test@test.com');
      console.log('Password: password123');
    }

    // List all users
    const allUsers = await User.find({}, 'name email');
    console.log('\n📋 All users in database:');
    allUsers.forEach((user, i) => {
      console.log(`${i + 1}. ${user.name} (${user.email})`);
    });

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

createTestUser();
