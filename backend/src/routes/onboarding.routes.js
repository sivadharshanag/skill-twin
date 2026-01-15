import express from 'express';
import User from '../models/User.model.js';
import Skill from '../models/Skill.model.js';
import Roadmap from '../models/Roadmap.model.js';
import geminiService from '../services/gemini.service.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Helper function to calculate roadmap duration from timeline
function getWeeksFromTimeline(timeline) {
  switch (timeline) {
    case '3months': return 12;
    case '6months': return 24;
    case '1year': return 52;
    default: return 12;
  }
}

// Helper function to generate initial roadmap after onboarding
async function generateInitialRoadmap(user, skills) {
  try {
    const { targetRole, experienceLevel, targetTimeline, hoursPerDay, availableDays } = user.onboarding;
    
    // Calculate weekly hours available
    const weeklyHours = (hoursPerDay || 2) * (availableDays?.length || 5);
    const totalWeeks = getWeeksFromTimeline(targetTimeline);
    
    // Limit initial roadmap to first 8 weeks for manageability
    const initialWeeks = Math.min(8, totalWeeks);
    
    console.log(`🚀 Generating roadmap for ${user.name}: ${targetRole}, ${experienceLevel}, ${weeklyHours}h/week, ${initialWeeks} weeks`);
    
    // Use Gemini to generate personalized roadmap
    const aiRoadmap = await geminiService.generateRoadmap(targetRole, skills, initialWeeks);
    
    // Transform AI response to match Roadmap model
    const weeks = aiRoadmap.weeks.map((week, index) => ({
      number: week.weekNumber || index + 1,
      focus: week.focus,
      tasks: week.tasks.map(task => ({
        title: task.title,
        reason: task.reason,
        duration: task.duration || '2h',
        type: task.type || 'mandatory',
        completed: false,
        skillName: task.skillName
      })),
      progress: 0
    }));
    
    // Create or update roadmap
    const roadmap = await Roadmap.findOneAndUpdate(
      { userId: user._id },
      {
        userId: user._id,
        targetRole: targetRole,
        experienceLevel: experienceLevel,
        weeklyHours: weeklyHours,
        totalWeeks: totalWeeks,
        weeks: weeks,
        aiAnalysis: aiRoadmap.aiAnalysis,
        generatedAt: new Date()
      },
      { upsert: true, new: true }
    );
    
    console.log(`✅ Roadmap created with ${weeks.length} weeks for user ${user._id}`);
    return roadmap;
    
  } catch (error) {
    console.error('❌ Error generating initial roadmap:', error);
    // Don't fail onboarding if roadmap generation fails
    return null;
  }
}

// Get onboarding status
router.get('/status', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      completed: user.onboarding.completed,
      currentStep: user.onboarding.currentStep,
      onboarding: user.onboarding
    });
  } catch (error) {
    console.error('Error fetching onboarding status:', error);
    res.status(500).json({ error: 'Failed to fetch onboarding status' });
  }
});

// Update onboarding - Step 1: Career Goals
router.post('/step1', authenticateToken, async (req, res) => {
  try {
    const { targetRole, experienceLevel, targetTimeline, targetDate } = req.body;

    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    user.onboarding.targetRole = targetRole;
    user.onboarding.experienceLevel = experienceLevel;
    user.onboarding.targetTimeline = targetTimeline;
    if (targetDate) {
      user.onboarding.targetDate = new Date(targetDate);
    }
    user.onboarding.currentStep = Math.max(user.onboarding.currentStep, 1);

    await user.save();

    res.json({ 
      success: true, 
      message: 'Step 1 completed',
      currentStep: user.onboarding.currentStep 
    });
  } catch (error) {
    console.error('Error saving step 1:', error);
    res.status(500).json({ error: 'Failed to save step 1' });
  }
});

// Update onboarding - Step 2: Current Skills (handled by resume upload or manual selection)
router.post('/step2', authenticateToken, async (req, res) => {
  try {
    const { skills, resumeUploaded, githubConnected } = req.body;

    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Save skills if provided
    if (skills && skills.length > 0) {
      for (const skillName of skills) {
        const existingSkill = await Skill.findOne({ 
          userId: user._id, 
          name: { $regex: new RegExp(`^${skillName}$`, 'i') } 
        });

        if (!existingSkill) {
          await Skill.create({
            userId: user._id,
            name: skillName,
            category: 'other',
            mastery: user.onboarding.experienceLevel === 'beginner' ? 30 : 
                     user.onboarding.experienceLevel === 'intermediate' ? 60 : 80
          });
        }
      }
    }

    user.onboarding.resumeUploaded = resumeUploaded || false;
    user.onboarding.githubConnected = githubConnected || false;
    user.onboarding.currentStep = Math.max(user.onboarding.currentStep, 2);

    await user.save();

    res.json({ 
      success: true, 
      message: 'Step 2 completed',
      currentStep: user.onboarding.currentStep 
    });
  } catch (error) {
    console.error('Error saving step 2:', error);
    res.status(500).json({ error: 'Failed to save step 2' });
  }
});

// Update onboarding - Step 3: Learning Availability
router.post('/step3', authenticateToken, async (req, res) => {
  try {
    const { hoursPerDay, availableDays, preferredTime, unavailableDates } = req.body;

    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    user.onboarding.hoursPerDay = hoursPerDay;
    user.onboarding.availableDays = availableDays;
    user.onboarding.preferredTime = preferredTime;
    if (unavailableDates) {
      user.onboarding.unavailableDates = unavailableDates.map(d => new Date(d));
    }
    user.onboarding.currentStep = Math.max(user.onboarding.currentStep, 3);

    // Calculate daily hours for each track
    const totalDailyMinutes = hoursPerDay * 60;
    user.learningTracks.goalTrack.hoursPerDay = (totalDailyMinutes * 0.7) / 60;
    user.learningTracks.personalTrack.hoursPerDay = (totalDailyMinutes * 0.3) / 60;

    // Calculate weekly targets
    const daysPerWeek = availableDays?.length || 5;
    user.weeklyProgress.targetGoalHours = user.learningTracks.goalTrack.hoursPerDay * daysPerWeek;
    user.weeklyProgress.targetPersonalHours = user.learningTracks.personalTrack.hoursPerDay * daysPerWeek;

    await user.save();

    res.json({ 
      success: true, 
      message: 'Step 3 completed',
      currentStep: user.onboarding.currentStep 
    });
  } catch (error) {
    console.error('Error saving step 3:', error);
    res.status(500).json({ error: 'Failed to save step 3' });
  }
});

// Update onboarding - Step 4: Learning Preferences
router.post('/step4', authenticateToken, async (req, res) => {
  try {
    const { learningStyle, focusArea, difficultyProgression, emailPreferences } = req.body;

    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    user.onboarding.learningStyle = learningStyle;
    user.onboarding.focusArea = focusArea;
    user.onboarding.difficultyProgression = difficultyProgression;
    user.onboarding.currentStep = Math.max(user.onboarding.currentStep, 4);

    // Set email preferences
    if (emailPreferences) {
      user.emailPreferences = {
        ...user.emailPreferences,
        ...emailPreferences,
        reminderDays: user.onboarding.availableDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
      };
    }

    await user.save();

    res.json({ 
      success: true, 
      message: 'Step 4 completed',
      currentStep: user.onboarding.currentStep 
    });
  } catch (error) {
    console.error('Error saving step 4:', error);
    res.status(500).json({ error: 'Failed to save step 4' });
  }
});

// Update onboarding - Step 5: Additional Goals & Complete
router.post('/step5', authenticateToken, async (req, res) => {
  try {
    const { goalSkills, personalSkills, targetCertifications, openToFreelancing } = req.body;

    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Set learning tracks
    user.learningTracks.goalTrack.skills = goalSkills || [];
    user.learningTracks.personalTrack.skills = personalSkills || [];
    
    if (goalSkills && goalSkills.length > 0) {
      user.learningTracks.goalTrack.currentFocus = goalSkills[0];
    }
    if (personalSkills && personalSkills.length > 0) {
      user.learningTracks.personalTrack.currentFocus = personalSkills[0];
    }

    user.onboarding.targetCertifications = targetCertifications || [];
    user.onboarding.openToFreelancing = openToFreelancing || false;
    user.onboarding.completed = true;
    user.onboarding.currentStep = 5;

    await user.save();

    // Auto-generate personalized roadmap based on onboarding data
    let roadmap = null;
    try {
      // Get user's skills
      const userSkills = await Skill.find({ userId: user._id });
      const skillsForRoadmap = userSkills.map(s => ({
        name: s.name,
        mastery: s.mastery || 50
      }));
      
      // Add goal skills with 0% mastery (skills they want to learn)
      const existingSkillNames = skillsForRoadmap.map(s => s.name.toLowerCase());
      const allGoalSkills = [...(goalSkills || []), ...(personalSkills || [])];
      
      for (const skill of allGoalSkills) {
        if (!existingSkillNames.includes(skill.toLowerCase())) {
          skillsForRoadmap.push({ name: skill, mastery: 0 });
        }
      }
      
      // Generate roadmap
      roadmap = await generateInitialRoadmap(user, skillsForRoadmap);
    } catch (roadmapError) {
      console.error('Roadmap generation error (non-blocking):', roadmapError);
    }

    res.json({ 
      success: true, 
      message: 'Onboarding completed! Your personalized roadmap is ready.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        onboarding: user.onboarding,
        learningTracks: user.learningTracks,
        emailPreferences: user.emailPreferences
      },
      roadmapGenerated: !!roadmap,
      roadmapWeeks: roadmap?.weeks?.length || 0
    });
  } catch (error) {
    console.error('Error completing onboarding:', error);
    res.status(500).json({ error: 'Failed to complete onboarding' });
  }
});

// Get recommended skills based on target role
router.get('/recommended-skills/:role', authenticateToken, async (req, res) => {
  try {
    const { role } = req.params;
    
    // Skill recommendations based on common roles
    const skillRecommendations = {
      'frontend-developer': {
        essential: ['HTML', 'CSS', 'JavaScript', 'React', 'TypeScript'],
        recommended: ['Vue.js', 'Angular', 'Webpack', 'Sass', 'Redux'],
        bonus: ['Next.js', 'Tailwind CSS', 'GraphQL', 'Jest', 'Figma']
      },
      'backend-developer': {
        essential: ['Node.js', 'Express', 'SQL', 'MongoDB', 'REST APIs'],
        recommended: ['PostgreSQL', 'Redis', 'Docker', 'AWS', 'GraphQL'],
        bonus: ['Kubernetes', 'Microservices', 'RabbitMQ', 'Nginx', 'CI/CD']
      },
      'fullstack-developer': {
        essential: ['JavaScript', 'React', 'Node.js', 'MongoDB', 'Git'],
        recommended: ['TypeScript', 'PostgreSQL', 'Docker', 'AWS', 'Redux'],
        bonus: ['Next.js', 'GraphQL', 'Kubernetes', 'CI/CD', 'Testing']
      },
      'data-scientist': {
        essential: ['Python', 'Pandas', 'NumPy', 'SQL', 'Machine Learning'],
        recommended: ['Scikit-learn', 'TensorFlow', 'Statistics', 'Data Visualization', 'Jupyter'],
        bonus: ['PyTorch', 'Deep Learning', 'NLP', 'Big Data', 'Apache Spark']
      },
      'mobile-developer': {
        essential: ['React Native', 'JavaScript', 'Mobile UI/UX', 'REST APIs', 'Git'],
        recommended: ['Flutter', 'TypeScript', 'Firebase', 'Redux', 'App Store Guidelines'],
        bonus: ['Swift', 'Kotlin', 'GraphQL', 'Push Notifications', 'Mobile Testing']
      },
      'devops-engineer': {
        essential: ['Linux', 'Docker', 'Kubernetes', 'AWS', 'CI/CD'],
        recommended: ['Terraform', 'Ansible', 'Jenkins', 'Monitoring', 'Scripting'],
        bonus: ['AWS Certified', 'Helm', 'Prometheus', 'ELK Stack', 'Security']
      }
    };

    const normalizedRole = role.toLowerCase().replace(/\s+/g, '-');
    const recommendations = skillRecommendations[normalizedRole] || {
      essential: ['Programming', 'Problem Solving', 'Git', 'Data Structures', 'Algorithms'],
      recommended: ['System Design', 'Testing', 'Debugging', 'Code Review', 'Documentation'],
      bonus: ['Communication', 'Teamwork', 'Time Management', 'Continuous Learning']
    };

    res.json(recommendations);
  } catch (error) {
    console.error('Error fetching skill recommendations:', error);
    res.status(500).json({ error: 'Failed to fetch recommendations' });
  }
});

export default router;
