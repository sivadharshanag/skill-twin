import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

// Connect to MongoDB
await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/skilltwin');
console.log('✅ Connected to MongoDB');

// Check collections
const enrollments = await mongoose.connection.db.collection('courseenrollments').find({}).toArray();
console.log(`\n📊 Found ${enrollments.length} enrollments:`);
enrollments.forEach(e => {
  console.log(`  - User: ${e.userId}, Course: ${e.courseId}, Status: ${e.status}`);
});

const roadmaps = await mongoose.connection.db.collection('roadmaps').find({}).toArray();
console.log(`\n🗺️  Found ${roadmaps.length} roadmaps:`);
roadmaps.forEach(r => {
  console.log(`  - User: ${r.userId}, Target: ${r.targetRole}, Weeks: ${r.weeks?.length || 0}`);
});

// Close connection
await mongoose.disconnect();
process.exit(0);
