import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

// Connect to MongoDB
await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/skilltwin');
console.log('✅ Connected to MongoDB');

// Check for users
const users = await mongoose.connection.db.collection('users').find({}).toArray();
console.log(`\n👥 Found ${users.length} users:`);
users.forEach(u => {
  console.log(`  - Email: ${u.email}, Name: ${u.name}, targetRole: "${u.onboarding?.targetRole || 'NOT SET'}"`);
});

// Close connection
await mongoose.disconnect();
process.exit(0);
