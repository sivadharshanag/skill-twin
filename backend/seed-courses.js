import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Course from './src/models/Course.model.js';
import { learningTracks } from './src/data/learningTracks.js';

dotenv.config();

const seedCourses = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/skilltwin');
    console.log('✅ Connected to MongoDB');

    // Clear existing courses
    await Course.deleteMany({});
    console.log('🗑️  Cleared existing courses');

    // Insert curated learning tracks
    const courses = await Course.insertMany(learningTracks);
    console.log(`✅ Successfully seeded ${courses.length} courses:`);
    
    courses.forEach(course => {
      console.log(`   - ${course.title} (${course.category}, ${course.difficulty})`);
    });

    console.log('\n🎉 Database seeding complete!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
};

seedCourses();
