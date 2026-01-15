import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Quiz } from './src/models/Quiz.model.js';
import Course from './src/models/Course.model.js';
import { sampleQuizzes } from './src/data/quizData.js';

dotenv.config();

const seedQuizzes = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/skilltwin');
    console.log('✅ Connected to MongoDB');

    // Clear existing quizzes
    await Quiz.deleteMany({});
    console.log('🗑️  Cleared existing quizzes');

    // Get course IDs for linking
    const courses = await Course.find({});
    const courseMap = new Map();
    courses.forEach(course => {
      courseMap.set(course.slug, course._id);
    });

    // Prepare quizzes with correct course IDs
    const quizzesToInsert = sampleQuizzes.map(quiz => {
      const courseId = courseMap.get(quiz.courseSlug);
      if (!courseId) {
        console.warn(`⚠️  Course not found for slug: ${quiz.courseSlug}`);
        return null;
      }
      
      return {
        courseId,
        moduleWeek: quiz.moduleWeek,
        title: quiz.title,
        description: quiz.description,
        questions: quiz.questions,
        passingScore: quiz.passingScore,
        timeLimit: quiz.timeLimit,
        isActive: true
      };
    }).filter(Boolean);

    // Insert quizzes
    const insertedQuizzes = await Quiz.insertMany(quizzesToInsert);
    console.log(`✅ Successfully seeded ${insertedQuizzes.length} quizzes:`);
    
    insertedQuizzes.forEach(quiz => {
      console.log(`   - ${quiz.title} (${quiz.questions.length} questions)`);
    });

    console.log('\n🎉 Quiz seeding complete!');
    console.log('\n💡 Sample quiz IDs for testing:');
    insertedQuizzes.forEach((quiz, i) => {
      console.log(`   ${i + 1}. ${quiz.title}`);
      console.log(`      ID: ${quiz._id}`);
      console.log(`      URL: /quiz/${quiz._id}\n`);
    });

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
};

seedQuizzes();
