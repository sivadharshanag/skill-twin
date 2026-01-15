import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

// Connect to MongoDB
await mongoose.connect(process.env.MONGODB_URI);
console.log('✅ Connected to MongoDB Atlas');

// Check what data exists
const courses = await mongoose.connection.db.collection('courses').countDocuments();
const quizzes = await mongoose.connection.db.collection('quizzes').countDocuments();
const enrollments = await mongoose.connection.db.collection('courseenrollments').countDocuments();
const roadmaps = await mongoose.connection.db.collection('roadmaps').countDocuments();

console.log('\n📊 Cloud Database Status:');
console.log(`  Courses: ${courses}`);
console.log(`  Quizzes: ${quizzes}`);
console.log(`  Enrollments: ${enrollments}`);
console.log(`  Roadmaps: ${roadmaps}`);

await mongoose.disconnect();
process.exit(0);
