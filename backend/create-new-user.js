import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/skilltwin';

// User Schema (simplified)
const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true, lowercase: true },
  password: { type: String, select: false },
  role: { type: String, default: 'student' },
  avatar: String,
  onboarding: {
    completed: { type: Boolean, default: false },
    currentStep: { type: Number, default: 0 },
    targetRole: String,
    experienceLevel: { type: String, default: 'beginner' }
  }
});

const User = mongoose.model('User', userSchema);

async function createTestUser() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Check existing users
    const existingUsers = await User.find({}, 'name email').limit(10);
    console.log('\n📋 Existing users:');
    existingUsers.forEach(u => console.log(`  - ${u.email} (${u.name})`));

    // Create test user
    const testEmail = 'demo@skilltwin.com';
    const testPassword = 'demo123';

    // Delete if exists
    await User.deleteOne({ email: testEmail });
    console.log(`\n🗑️  Deleted old demo user if existed`);

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(testPassword, salt);

    // Create new user
    const newUser = await User.create({
      name: 'Demo User',
      email: testEmail,
      password: hashedPassword,
      role: 'student',
      avatar: 'DU',
      onboarding: {
        completed: false,
        currentStep: 0,
        targetRole: '',
        experienceLevel: 'beginner'
      }
    });

    console.log('\n✅ Created test user:');
    console.log(`   Email: ${testEmail}`);
    console.log(`   Password: ${testPassword}`);
    console.log(`   ID: ${newUser._id}`);
    console.log('\n🎉 You can now login with these credentials!');

    await mongoose.disconnect();
    console.log('\n✅ Disconnected from MongoDB');
    process.exit(0);

  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

createTestUser();
