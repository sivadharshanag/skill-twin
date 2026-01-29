import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import User from './src/models/User.model.js';
import Activity from './src/models/Activity.model.js';

dotenv.config();

// Connect to MongoDB
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error);
    process.exit(1);
  }
};

// Sample student data
const sampleStudents = [
  {
    name: 'Alex Johnson',
    email: 'alex.johnson@gmail.com',
    role: 'student',
    readinessScore: 85,
    totalLearningHours: 120,
    cognitiveScore: {
      planningMaturity: 88,
      executionDiscipline: 82,
      problemSolvingStability: 90,
      overallScore: 87,
      lastUpdated: new Date()
    }
  },
  {
    name: 'Sarah Chen',
    email: 'sarah.chen@gmail.com',
    role: 'student',
    readinessScore: 92,
    totalLearningHours: 180,
    cognitiveScore: {
      planningMaturity: 95,
      executionDiscipline: 89,
      problemSolvingStability: 92,
      overallScore: 92,
      lastUpdated: new Date()
    }
  },
  {
    name: 'Marcus Rodriguez',
    email: 'marcus.rodriguez@gmail.com',
    role: 'student',
    readinessScore: 78,
    totalLearningHours: 95,
    cognitiveScore: {
      planningMaturity: 75,
      executionDiscipline: 80,
      problemSolvingStability: 79,
      overallScore: 78,
      lastUpdated: new Date()
    }
  },
  {
    name: 'Emma Thompson',
    email: 'emma.thompson@gmail.com',
    role: 'student',
    readinessScore: 88,
    totalLearningHours: 145,
    cognitiveScore: {
      planningMaturity: 85,
      executionDiscipline: 91,
      problemSolvingStability: 88,
      overallScore: 88,
      lastUpdated: new Date()
    }
  },
  {
    name: 'David Park',
    email: 'david.park@gmail.com',
    role: 'student',
    readinessScore: 81,
    totalLearningHours: 110,
    cognitiveScore: {
      planningMaturity: 82,
      executionDiscipline: 78,
      problemSolvingStability: 83,
      overallScore: 81,
      lastUpdated: new Date()
    }
  },
  {
    name: 'Priya Patel',
    email: 'priya.patel@gmail.com',
    role: 'student',
    readinessScore: 94,
    totalLearningHours: 200,
    cognitiveScore: {
      planningMaturity: 96,
      executionDiscipline: 92,
      problemSolvingStability: 94,
      overallScore: 94,
      lastUpdated: new Date()
    }
  },
  {
    name: 'James Wilson',
    email: 'james.wilson@gmail.com',
    role: 'student',
    readinessScore: 76,
    totalLearningHours: 85,
    cognitiveScore: {
      planningMaturity: 74,
      executionDiscipline: 78,
      problemSolvingStability: 76,
      overallScore: 76,
      lastUpdated: new Date()
    }
  },
  {
    name: 'Lisa Zhang',
    email: 'lisa.zhang@gmail.com',
    role: 'student',
    readinessScore: 90,
    totalLearningHours: 165,
    cognitiveScore: {
      planningMaturity: 92,
      executionDiscipline: 88,
      problemSolvingStability: 90,
      overallScore: 90,
      lastUpdated: new Date()
    }
  }
];

// Sample recruiter data
const sampleRecruiters = [
  {
    name: 'Michael Foster',
    email: 'michael.foster@techcorp.com',
    role: 'recruiter',
    readinessScore: 0,
    totalLearningHours: 0
  },
  {
    name: 'Jennifer Lee',
    email: 'jennifer.lee@innovatetech.com',
    role: 'recruiter',
    readinessScore: 0,
    totalLearningHours: 0
  },
  {
    name: 'Robert Singh',
    email: 'robert.singh@startupxyz.com',
    role: 'recruiter',
    readinessScore: 0,
    totalLearningHours: 0
  }
];

// Sample activities
const createSampleActivities = (users) => {
  const activities = [];
  const activityTypes = ['practice', 'assessment', 'task_completed', 'simulation', 'milestone', 'skill_update'];
  const skillNames = ['JavaScript', 'Python', 'React', 'Node.js', 'Data Structures', 'Algorithms', 'System Design'];
  const actionTypes = {
    'practice': ['Completed coding practice', 'Solved coding problem', 'Practiced algorithm'],
    'assessment': ['Completed assessment', 'Finished quiz', 'Took cognitive test'],
    'task_completed': ['Completed learning task', 'Finished module', 'Completed challenge'],
    'simulation': ['Ran code simulation', 'Tested algorithm', 'Practiced interview'],
    'milestone': ['Reached learning milestone', 'Completed course', 'Achieved skill level'],
    'skill_update': ['Updated skill level', 'Improved proficiency', 'Gained new skill']
  };
  
  users.forEach(user => {
    if (user.role === 'student') {
      // Generate random activities for each student
      const numActivities = Math.floor(Math.random() * 20) + 10; // 10-30 activities per student
      
      for (let i = 0; i < numActivities; i++) {
        const activityType = activityTypes[Math.floor(Math.random() * activityTypes.length)];
        const skillName = skillNames[Math.floor(Math.random() * skillNames.length)];
        const daysAgo = Math.floor(Math.random() * 30); // Last 30 days
        const actions = actionTypes[activityType];
        const action = actions[Math.floor(Math.random() * actions.length)];
        
        activities.push({
          userId: user._id,
          type: activityType,
          action: action,
          details: {
            skillName: skillName,
            previousValue: Math.floor(Math.random() * 40) + 40, // 40-80
            newValue: Math.floor(Math.random() * 40) + 60, // 60-100
            improvement: Math.floor(Math.random() * 20) + 5 // 5-25 improvement
          },
          impact: ['high', 'medium', 'low'][Math.floor(Math.random() * 3)],
          createdAt: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000)
        });
      }
    }
  });
  
  return activities;
};

const seedDatabase = async () => {
  try {
    console.log('🔄 Starting database seeding...');
    
    // Clear existing data (optional - comment out if you want to keep existing users)
    // await User.deleteMany({ email: { $ne: 'sivadharshana1312@gmail.com' } }); // Keep admin
    // await Activity.deleteMany({});
    // console.log('🧹 Cleared existing data');
    
    // Hash password
    const hashedPassword = await bcrypt.hash('password123', 10);
    
    // Create students
    console.log('👨‍🎓 Creating students...');
    const students = [];
    for (const studentData of sampleStudents) {
      const existingUser = await User.findOne({ email: studentData.email });
      if (!existingUser) {
        const student = await User.create({
          ...studentData,
          password: hashedPassword,
          avatar: studentData.name.split(' ').map(n => n[0]).join('').toUpperCase(),
          lastLoginAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000), // Random login in last 7 days
          onboarding: {
            completed: true,
            targetRole: 'Software Engineer',
            hoursPerDay: 3,
            targetWeeks: 12,
            experienceLevel: 'intermediate'
          },
          riskLevel: ['low', 'medium', 'high'][Math.floor(Math.random() * 3)],
          streak: {
            current: Math.floor(Math.random() * 20),
            longest: Math.floor(Math.random() * 50),
            lastActivityDate: new Date().toISOString()
          }
        });
        students.push(student);
        console.log(`✅ Created student: ${student.name}`);
      } else {
        students.push(existingUser);
        console.log(`ℹ️ Student already exists: ${studentData.name}`);
      }
    }
    
    // Create recruiters
    console.log('👨‍💼 Creating recruiters...');
    const recruiters = [];
    for (const recruiterData of sampleRecruiters) {
      const existingUser = await User.findOne({ email: recruiterData.email });
      if (!existingUser) {
        const recruiter = await User.create({
          ...recruiterData,
          password: hashedPassword,
          avatar: recruiterData.name.split(' ').map(n => n[0]).join('').toUpperCase(),
          lastLoginAt: new Date(Date.now() - Math.random() * 3 * 24 * 60 * 60 * 1000), // Random login in last 3 days
        });
        recruiters.push(recruiter);
        console.log(`✅ Created recruiter: ${recruiter.name}`);
      } else {
        recruiters.push(existingUser);
        console.log(`ℹ️ Recruiter already exists: ${recruiterData.name}`);
      }
    }
    
    // Create activities
    console.log('📊 Creating activities...');
    const allUsers = [...students, ...recruiters];
    const activities = createSampleActivities(allUsers);
    
    for (const activityData of activities) {
      const existingActivity = await Activity.findOne({ 
        userId: activityData.userId, 
        type: activityData.type, 
        createdAt: activityData.createdAt 
      });
      
      if (!existingActivity) {
        await Activity.create(activityData);
      }
    }
    console.log(`✅ Created ${activities.length} activities`);
    
    // Summary
    const totalUsers = await User.countDocuments();
    const totalStudents = await User.countDocuments({ role: 'student' });
    const totalRecruiters = await User.countDocuments({ role: 'recruiter' });
    const totalActivities = await Activity.countDocuments();
    
    console.log('\n🎉 Database seeding completed!');
    console.log(`📊 Summary:`);
    console.log(`   Total Users: ${totalUsers}`);
    console.log(`   Students: ${totalStudents}`);
    console.log(`   Recruiters: ${totalRecruiters}`);
    console.log(`   Activities: ${totalActivities}`);
    console.log('\n✅ Your admin dashboard now has REAL DATA to display!');
    console.log('🔗 Login as sivadharshana1312@gmail.com to see the data');
    
  } catch (error) {
    console.error('❌ Error seeding database:', error);
  } finally {
    await mongoose.disconnect();
    console.log('👋 Disconnected from MongoDB');
  }
};

// Run the seeding
connectDB().then(seedDatabase);
