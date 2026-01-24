import express from 'express';
import nodemailer from 'nodemailer';
import Roadmap from '../models/Roadmap.model.js';
import Skill from '../models/Skill.model.js';
import Activity from '../models/Activity.model.js';
import CourseEnrollment from '../models/CourseEnrollment.model.js';
import Course from '../models/Course.model.js';
import User from '../models/User.model.js';
import geminiService from '../services/gemini.service.js';

const router = express.Router();

// Email transporter for task notifications
const taskTransporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});

// Send task completion email notification
async function sendTaskCompletionNotification(user, task, weekNumber, skillUpdate) {
  try {
    const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 25px; text-align: center; border-radius: 12px 12px 0 0; }
    .content { padding: 25px; background: white; }
    .task-card { background: #e8f5e9; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #4caf50; }
    .skill-boost { background: #fff3cd; padding: 15px; border-radius: 8px; text-align: center; margin: 20px 0; }
    .boost-value { font-size: 36px; font-weight: bold; color: #4caf50; }
    .cta-button { display: inline-block; background: #667eea; color: white !important; padding: 12px 30px; text-decoration: none; border-radius: 5px; }
    .footer { text-align: center; padding: 20px; color: #999; font-size: 12px; background: #f8f9fa; border-radius: 0 0 12px 12px; }
  </style>
</head>
<body>
  <div class="header">
    <div style="font-size: 48px;">✅</div>
    <h1>Task Completed!</h1>
  </div>
  
  <div class="content">
    <p>Hi <strong>${user.name}</strong>,</p>
    <p>Great job completing your roadmap task!</p>
    
    <div class="task-card">
      <h3 style="margin-top: 0;">📋 ${task.title}</h3>
      <p><strong>Week:</strong> ${weekNumber}</p>
      <p><strong>Duration:</strong> ${task.duration || 'N/A'}</p>
      ${task.skillName ? `<p><strong>Skill:</strong> ${task.skillName}</p>` : ''}
    </div>
    
    ${skillUpdate ? `
    <div class="skill-boost">
      <p style="margin: 0;">Your <strong>${skillUpdate.skillName}</strong> mastery increased by</p>
      <div class="boost-value">+${skillUpdate.masteryBoost}%</div>
      <p style="margin: 0; color: #666;">Keep completing tasks to level up!</p>
    </div>
    ` : ''}
    
    <div style="text-align: center; margin-top: 30px;">
      <a href="https://skill-twin-nu.vercel.app/roadmap" class="cta-button">View Roadmap</a>
    </div>
  </div>
  
  <div class="footer">
    <p>© ${new Date().getFullYear()} SkillTwin. All rights reserved.</p>
  </div>
</body>
</html>`;

    await taskTransporter.sendMail({
      from: `"SkillTwin" <${process.env.EMAIL_USER}>`,
      to: user.email,
      subject: `✅ Task Completed: ${task.title.substring(0, 40)}...`,
      html
    });
    console.log(`✅ Task completion email sent to ${user.email}`);
  } catch (error) {
    console.error('Error sending task completion email:', error.message);
  }
}

// Get roadmap for user
router.get('/:userId', async (req, res) => {
  try {
    let roadmap = await Roadmap.findOne({ userId: req.params.userId });
    
    // Generate default roadmap if none exists
    if (!roadmap) {
      roadmap = await generateSmartRoadmap(req.params.userId);
    }
    
    res.json(roadmap);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Generate a new roadmap based on current skills
router.post('/generate/:userId', async (req, res) => {
  try {
    const { targetRole = 'Frontend Developer Intern' } = req.body;
    
    // Delete existing roadmap
    await Roadmap.deleteOne({ userId: req.params.userId });
    
    // Generate new one
    const roadmap = await generateSmartRoadmap(req.params.userId, targetRole);
    
    await Activity.create({
      userId: req.params.userId,
      type: 'milestone',
      action: 'Generated new learning roadmap',
      impact: `Target: ${targetRole}`
    });
    
    res.json(roadmap);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Complete a task
router.post('/complete-task/:userId/:weekNumber/:taskId', async (req, res) => {
  try {
    const roadmap = await Roadmap.findOne({ userId: req.params.userId });
    
    if (!roadmap) {
      return res.status(404).json({ error: 'Roadmap not found' });
    }
    
    const week = roadmap.weeks.find(w => w.number === parseInt(req.params.weekNumber));
    if (!week) {
      return res.status(404).json({ error: 'Week not found' });
    }
    
    const task = week.tasks.id(req.params.taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    
    task.completed = true;
    task.completedAt = new Date();
    
    await roadmap.save();
    
    // Extract duration from task (e.g., "2h" -> 120 minutes)
    const durationMatch = task.duration?.match(/(\d+(\.\d+)?)/);
    const durationHours = durationMatch ? parseFloat(durationMatch[1]) : 1;
    const durationMinutes = Math.round(durationHours * 60);
    
    // Find or create skill for this task
    let skill = null;
    if (task.skillName) {
      skill = await Skill.findOne({ 
        userId: req.params.userId, 
        name: task.skillName 
      });
      
      if (!skill) {
        // Create skill if it doesn't exist
        skill = await Skill.create({
          userId: req.params.userId,
          name: task.skillName,
          category: 'technical',
          mastery: 0
        });
      }
    }
    
    // Log activity with duration and skillId so it counts toward progress
    await Activity.create({
      userId: req.params.userId,
      type: 'task_completed',
      action: task.title,
      details: { taskId: task._id, weekNumber: week.number },
      impact: `Week ${week.number} progress`,
      duration: durationMinutes,
      skillId: skill?._id
    });
    
    // Update or create skill for the completed task
    if (task.skillName) {
      await updateSkillFromTask(req.params.userId, task.skillName, durationMinutes);
    }
    
    // Sync with course enrollment if this is a course task
    if (task.title.includes(' - ')) {
      try {
        const [courseName, moduleTopic] = task.title.split(' - ');
        const courseSlug = courseName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        
        const course = await Course.findOne({ slug: courseSlug });
        if (course) {
          const enrollment = await CourseEnrollment.findOne({
            userId: req.params.userId,
            courseId: course._id
          });
          
          if (enrollment) {
            // Find matching module by topic
            const moduleIndex = course.modules.findIndex(m => 
              m.topic.toLowerCase().includes(moduleTopic.toLowerCase()) ||
              moduleTopic.toLowerCase().includes(m.topic.toLowerCase())
            );
            
            if (moduleIndex !== -1 && enrollment.progress.modules[moduleIndex]) {
              enrollment.progress.modules[moduleIndex].completed = true;
              enrollment.progress.modules[moduleIndex].completedAt = new Date();
              
              // Recalculate overall progress
              const completedModules = enrollment.progress.modules.filter(m => m.completed).length;
              enrollment.progress.percentage = Math.round((completedModules / course.modules.length) * 100);
              
              await enrollment.save();
              console.log(`✅ Synced course progress: ${courseName} module "${moduleTopic}" marked complete`);
            }
          }
        }
      } catch (syncError) {
        console.error('Error syncing course progress:', syncError);
        // Don't fail the request if course sync fails
      }
    }
    
    // Send task completion email notification
    try {
      const user = await User.findById(req.params.userId);
      if (user && user.email) {
        const skillUpdate = task.skillName ? { skillName: task.skillName, masteryBoost: 8 } : null;
        sendTaskCompletionNotification(user, task, week.number, skillUpdate);
      }
    } catch (emailError) {
      console.error('Error sending task completion email:', emailError);
    }
    
    res.json({ roadmap, completedTask: task });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Uncomplete a task
router.post('/uncomplete-task/:userId/:weekNumber/:taskId', async (req, res) => {
  try {
    const roadmap = await Roadmap.findOne({ userId: req.params.userId });
    
    if (!roadmap) {
      return res.status(404).json({ error: 'Roadmap not found' });
    }
    
    const week = roadmap.weeks.find(w => w.number === parseInt(req.params.weekNumber));
    if (!week) {
      return res.status(404).json({ error: 'Week not found' });
    }
    
    const task = week.tasks.id(req.params.taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    
    task.completed = false;
    task.completedAt = undefined;
    
    await roadmap.save();
    
    res.json({ roadmap, task });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Helper function to generate smart roadmap
async function generateSmartRoadmap(userId, targetRole = 'Frontend Developer Intern') {
  // Get user's current skills to personalize roadmap
  const skills = await Skill.find({ userId });
  
  try {
    // Try to use Gemini first
    const aiData = await geminiService.generateRoadmap(targetRole, skills);
    
    // Map AI data to Mongoose schema structure
    const weeks = aiData.weeks.map(w => ({
      number: w.weekNumber,
      focus: w.focus,
      tasks: w.tasks.map(t => ({
        title: t.title,
        reason: t.reason,
        duration: t.duration,
        type: t.type,
        completed: false,
        skillName: t.skillName
      }))
    }));
    
    const roadmap = await Roadmap.create({
      userId,
      targetRole,
      totalWeeks: weeks.length,
      weeks,
      aiRecommendations: [{
        message: aiData.aiAnalysis?.observation || `Roadmap generated for ${targetRole}`,
        priority: 'high'
      }]
    });
    
    return roadmap;
    
  } catch (error) {
    console.error('AI Roadmap Generation failed, falling back to default:', error);
    // Fallback to existing logic if AI fails
    return generateFallbackRoadmap(userId, targetRole, skills);
  }
}

// Role-based skill templates for fallback
const roleSkillTemplates = {
  'data-analyst': {
    skills: ['Python', 'SQL', 'Excel', 'Data Visualization', 'Statistics'],
    tasks: {
      week1: [
        { title: 'Master SQL JOINs and aggregations', reason: 'Core skill for data querying', duration: '3h', type: 'mandatory' },
        { title: 'Practice Python Pandas basics', reason: 'Essential for data manipulation', duration: '2h', type: 'mandatory' },
        { title: 'Learn pivot tables in Excel', reason: 'Quick data analysis tool', duration: '1.5h', type: 'mandatory' },
        { title: 'Study descriptive statistics', reason: 'Foundation for data analysis', duration: '2h', type: 'optional' }
      ],
      week2: [
        { title: 'Build interactive dashboards', reason: 'Key skill for presenting insights', duration: '3h', type: 'mandatory' },
        { title: 'Practice data cleaning techniques', reason: 'Real data is messy', duration: '2h', type: 'mandatory' },
        { title: 'Learn Matplotlib/Seaborn', reason: 'Create professional visualizations', duration: '2h', type: 'mandatory' }
      ],
      week3: [
        { title: 'Practice SQL subqueries', reason: 'Complex data retrieval', duration: '2h', type: 'mandatory' },
        { title: 'Analyze a real dataset', reason: 'Apply skills to real problems', duration: '4h', type: 'mandatory' },
        { title: 'Learn Power BI basics', reason: 'Industry standard BI tool', duration: '2h', type: 'optional' }
      ],
      week4: [
        { title: 'Build a data analysis portfolio project', reason: 'Showcase your skills', duration: '6h', type: 'mandatory' },
        { title: 'Practice presenting insights', reason: 'Communication is key', duration: '2h', type: 'mandatory' }
      ]
    }
  },
  'data-scientist': {
    skills: ['Python', 'Machine Learning', 'SQL', 'Statistics', 'Deep Learning'],
    tasks: {
      week1: [
        { title: 'Master NumPy and Pandas', reason: 'Foundation for data science', duration: '3h', type: 'mandatory' },
        { title: 'Learn statistical hypothesis testing', reason: 'Core analytical skill', duration: '2h', type: 'mandatory' },
        { title: 'Practice SQL for data extraction', reason: 'Data retrieval essential', duration: '2h', type: 'mandatory' }
      ],
      week2: [
        { title: 'Study supervised learning algorithms', reason: 'Core ML knowledge', duration: '3h', type: 'mandatory' },
        { title: 'Practice Scikit-learn basics', reason: 'Industry standard ML library', duration: '3h', type: 'mandatory' },
        { title: 'Learn feature engineering', reason: 'Improve model performance', duration: '2h', type: 'mandatory' }
      ],
      week3: [
        { title: 'Build a classification model', reason: 'Apply ML to real problem', duration: '4h', type: 'mandatory' },
        { title: 'Learn model evaluation metrics', reason: 'Measure model success', duration: '2h', type: 'mandatory' },
        { title: 'Study unsupervised learning', reason: 'Expand ML toolkit', duration: '2h', type: 'optional' }
      ],
      week4: [
        { title: 'Complete an end-to-end ML project', reason: 'Portfolio-ready work', duration: '6h', type: 'mandatory' },
        { title: 'Learn model deployment basics', reason: 'Take models to production', duration: '2h', type: 'mandatory' }
      ]
    }
  },
  'frontend-developer': {
    skills: ['JavaScript', 'React', 'CSS', 'TypeScript', 'HTML'],
    tasks: {
      week1: [
        { title: 'Master JavaScript ES6+ features', reason: 'Foundation for modern frontend', duration: '3h', type: 'mandatory' },
        { title: 'Learn React hooks deeply', reason: 'Core React patterns', duration: '2h', type: 'mandatory' },
        { title: 'Practice CSS Flexbox and Grid', reason: 'Modern layouts', duration: '2h', type: 'mandatory' }
      ],
      week2: [
        { title: 'Build responsive UI components', reason: 'Mobile-first approach', duration: '3h', type: 'mandatory' },
        { title: 'Learn TypeScript basics', reason: 'Type safety improves code quality', duration: '2h', type: 'mandatory' },
        { title: 'Practice state management', reason: 'Handle complex app state', duration: '2h', type: 'mandatory' }
      ],
      week3: [
        { title: 'Study React performance optimization', reason: 'Build fast apps', duration: '2h', type: 'mandatory' },
        { title: 'Learn testing with Jest/RTL', reason: 'Write reliable code', duration: '3h', type: 'mandatory' },
        { title: 'Practice API integration', reason: 'Connect to backends', duration: '2h', type: 'mandatory' }
      ],
      week4: [
        { title: 'Build a portfolio website', reason: 'Showcase your skills', duration: '5h', type: 'mandatory' },
        { title: 'Deploy to production', reason: 'Complete the full cycle', duration: '2h', type: 'mandatory' }
      ]
    }
  },
  'backend-developer': {
    skills: ['Node.js', 'SQL', 'REST APIs', 'MongoDB', 'Docker'],
    tasks: {
      week1: [
        { title: 'Master Node.js fundamentals', reason: 'Foundation for backend', duration: '3h', type: 'mandatory' },
        { title: 'Learn Express.js routing', reason: 'Build REST APIs', duration: '2h', type: 'mandatory' },
        { title: 'Practice SQL queries', reason: 'Database essentials', duration: '2h', type: 'mandatory' }
      ],
      week2: [
        { title: 'Design RESTful API endpoints', reason: 'API design patterns', duration: '3h', type: 'mandatory' },
        { title: 'Learn authentication/authorization', reason: 'Security basics', duration: '2h', type: 'mandatory' },
        { title: 'Practice MongoDB operations', reason: 'NoSQL database skills', duration: '2h', type: 'mandatory' }
      ],
      week3: [
        { title: 'Build error handling middleware', reason: 'Robust applications', duration: '2h', type: 'mandatory' },
        { title: 'Learn database optimization', reason: 'Performance matters', duration: '2h', type: 'mandatory' },
        { title: 'Practice Docker basics', reason: 'Containerization skills', duration: '2h', type: 'optional' }
      ],
      week4: [
        { title: 'Build a complete REST API project', reason: 'Portfolio-ready work', duration: '5h', type: 'mandatory' },
        { title: 'Write API documentation', reason: 'Professional standard', duration: '2h', type: 'mandatory' }
      ]
    }
  },
  'fullstack-developer': {
    skills: ['JavaScript', 'React', 'Node.js', 'MongoDB', 'Git'],
    tasks: {
      week1: [
        { title: 'Review React fundamentals', reason: 'Frontend foundation', duration: '2h', type: 'mandatory' },
        { title: 'Master Node.js/Express', reason: 'Backend foundation', duration: '3h', type: 'mandatory' },
        { title: 'Connect frontend to backend', reason: 'Full stack integration', duration: '2h', type: 'mandatory' }
      ],
      week2: [
        { title: 'Learn MongoDB with Mongoose', reason: 'Database layer', duration: '3h', type: 'mandatory' },
        { title: 'Build authentication system', reason: 'Security essentials', duration: '2h', type: 'mandatory' },
        { title: 'Practice Git workflows', reason: 'Collaboration skills', duration: '1h', type: 'mandatory' }
      ],
      week3: [
        { title: 'Deploy frontend and backend', reason: 'DevOps basics', duration: '3h', type: 'mandatory' },
        { title: 'Learn environment management', reason: 'Professional setup', duration: '1h', type: 'mandatory' },
        { title: 'Practice debugging techniques', reason: 'Solve problems faster', duration: '2h', type: 'mandatory' }
      ],
      week4: [
        { title: 'Build a full stack project', reason: 'Demonstrate all skills', duration: '6h', type: 'mandatory' },
        { title: 'Write documentation', reason: 'Professional standard', duration: '2h', type: 'mandatory' }
      ]
    }
  }
};

// Fallback logic (previously generateDefaultRoadmap)
async function generateFallbackRoadmap(userId, targetRole, skills) {
  // Normalize role name
  const normalizedRole = targetRole.toLowerCase().replace(/\s+/g, '-');
  
  // Get role-specific template or use generic
  const template = roleSkillTemplates[normalizedRole] || roleSkillTemplates['fullstack-developer'];
  
  // Find weakest skills from user's skills
  const sortedSkills = skills.sort((a, b) => {
    const avgA = (a.mastery + a.confidence) / 2;
    const avgB = (b.mastery + b.confidence) / 2;
    return avgA - avgB;
  });
  
  const weakestSkills = sortedSkills.slice(0, 3).map(s => s.name);
  const skillsToUse = weakestSkills.length > 0 ? weakestSkills : template.skills;
  
  // Generate weeks from template
  const weeks = [
    {
      number: 1,
      focus: `${skillsToUse[0]} Foundations`,
      tasks: template.tasks.week1.map(t => ({ ...t, skillName: skillsToUse[0] })),
      progress: 0
    },
    {
      number: 2,
      focus: `${skillsToUse[1] || skillsToUse[0]} Deep Dive`,
      tasks: template.tasks.week2.map(t => ({ ...t, skillName: skillsToUse[1] || skillsToUse[0] })),
      progress: 0
    },
    {
      number: 3,
      focus: `${skillsToUse[2] || skillsToUse[0]} Practice`,
      tasks: template.tasks.week3.map(t => ({ ...t, skillName: skillsToUse[2] || skillsToUse[0] })),
      progress: 0
    },
    {
      number: 4,
      focus: 'Integration & Portfolio',
      tasks: template.tasks.week4.map(t => ({ ...t, skillName: 'All Skills' })),
      progress: 0
    }
  ];
  
  const roadmap = await Roadmap.create({
    userId,
    targetRole,
    totalWeeks: 4,
    weeks,
    aiRecommendations: [{
      message: `Your ${targetRole} roadmap focuses on ${skillsToUse.slice(0, 3).join(', ')} to build a strong foundation.`,
      priority: 'high'
    }]
  });
  
  return roadmap;
}

/**
 * Helper function to update skill when task is completed
 */
async function updateSkillFromTask(userId, skillName, durationMinutes) {
  try {
    // Find or create the skill
    let skill = await Skill.findOne({ 
      userId, 
      name: { $regex: new RegExp(`^${skillName}$`, 'i') }
    });
    
    if (!skill) {
      // Create new skill with initial values
      skill = await Skill.create({
        userId,
        name: skillName,
        mastery: 40,
        stability: 35,
        confidence: 45,
        retention: 40,
        status: 'developing',
        lastPracticed: new Date(),
        practiceCount: 1,
        practiceHistory: [{
          date: new Date(),
          duration: durationMinutes,
          scoreImprovement: {
            mastery: 40,
            stability: 35,
            confidence: 45,
            retention: 40
          },
          activityType: 'roadmap_task'
        }]
      });
      
      console.log(`✅ Created skill from roadmap task: ${skillName}`);
    } else {
      // Update existing skill - small incremental boost
      skill.mastery = Math.min(100, skill.mastery + 8);
      skill.stability = Math.min(100, skill.stability + 5);
      skill.confidence = Math.min(100, skill.confidence + 10);
      skill.retention = Math.min(100, skill.retention + 5);
      skill.lastPracticed = new Date();
      skill.practiceCount += 1;
      skill.status = skill.mastery >= 70 ? 'strong' : skill.mastery >= 50 ? 'developing' : 'weak';
      
      skill.practiceHistory.push({
        date: new Date(),
        duration: durationMinutes,
        scoreImprovement: {
          mastery: 8,
          stability: 5,
          confidence: 10,
          retention: 5
        },
        activityType: 'roadmap_task'
      });
      
      await skill.save();
      console.log(`🔥 Boosted skill from roadmap task: ${skillName} (Mastery: ${skill.mastery}%)`);
    }
    
    // Recalculate user readiness
    const user = await User.findById(userId);
    if (user) {
      const allSkills = await Skill.find({ userId });
      if (allSkills.length > 0) {
        const totalScore = allSkills.reduce((sum, s) => {
          return sum + (s.mastery * 0.4 + s.stability * 0.3 + s.confidence * 0.2 + s.retention * 0.1);
        }, 0);
        
        user.readinessScore = Math.round(totalScore / allSkills.length);
        user.riskLevel = user.readinessScore >= 70 ? 'low' : user.readinessScore >= 50 ? 'medium' : 'high';
        await user.save();
      }
    }
    
    return skill;
  } catch (error) {
    console.error('Error updating skill from task:', error);
    throw error;
  }
}

export default router;
