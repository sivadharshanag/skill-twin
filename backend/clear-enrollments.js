import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

// Connect to MongoDB
await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/skilltwin');
console.log('✅ Connected to MongoDB');

// Clear all enrollments
const result = await mongoose.connection.db.collection('courseenrollments').deleteMany({});
console.log(`🗑️  Deleted ${result.deletedCount} enrollments`);

// Close connection
await mongoose.disconnect();
console.log('✅ Done');
process.exit(0);
