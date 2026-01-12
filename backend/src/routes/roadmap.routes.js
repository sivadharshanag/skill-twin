import express from 'express';
import Roadmap from '../models/Roadmap.model.js';
import Skill from '../models/Skill.model.js';
import Activity from '../models/Activity.model.js';

const router = express.Router();

// Get roadmap for user
router.get('/:userId', async (req, res) => {
  try {
    let roadmap = await Roadmap.findOne({ userId: req.params.userId });
    
    // Generate default roadmap if none exists
    if (!roadmap) {
      roadmap = await generateDefaultRoadmap(req.params.userId);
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
    const roadmap = await generateDefaultRoadmap(req.params.userId, targetRole);
    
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
    
    // Log activity
    await Activity.create({
      userId: req.params.userId,
      type: 'task_completed',
      action: task.title,
      details: { taskId: task._id },
      impact: `Week ${week.number} progress: ${week.progress}%`
    });
    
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

// Helper function to generate default roadmap
async function generateDefaultRoadmap(userId, targetRole = 'Frontend Developer Intern') {
  // Get user's current skills to personalize roadmap
  const skills = await Skill.find({ userId });
  
  // Find weakest skills
  const sortedSkills = skills.sort((a, b) => {
    const avgA = (a.mastery + a.confidence) / 2;
    const avgB = (b.mastery + b.confidence) / 2;
    return avgA - avgB;
  });
  
  const weakestSkills = sortedSkills.slice(0, 3).map(s => s.name);
  
  // Generate personalized weeks
  const weeks = [
    {
      number: 1,
      focus: weakestSkills[0] ? `${weakestSkills[0]} Foundations` : 'TypeScript Foundations',
      tasks: [
        { title: `Complete ${weakestSkills[0] || 'TypeScript'} Generics Module`, reason: 'Your generic usage shows hesitation in code reviews', duration: '2h', type: 'mandatory', completed: false, skillName: weakestSkills[0] || 'TypeScript' },
        { title: 'Practice Utility Types (Pick, Omit, Partial)', reason: 'Low retention detected in utility type usage', duration: '1.5h', type: 'mandatory', completed: false, skillName: weakestSkills[0] || 'TypeScript' },
        { title: 'Build a typed API client', reason: 'Apply generics in real context', duration: '3h', type: 'mandatory', completed: false, skillName: weakestSkills[0] || 'TypeScript' },
        { title: 'Review React + TypeScript patterns', reason: 'Maintain React mastery while learning TS', duration: '1h', type: 'optional', completed: false, skillName: 'React' },
      ]
    },
    {
      number: 2,
      focus: weakestSkills[1] ? `${weakestSkills[1]} Basics` : 'System Design Basics',
      tasks: [
        { title: `Study common ${weakestSkills[1] || 'system design'} patterns`, reason: `${weakestSkills[1] || 'System Design'} is one of your weakest skills`, duration: '3h', type: 'mandatory', completed: false, skillName: weakestSkills[1] || 'System Design' },
        { title: 'Practice drawing architecture diagrams', reason: 'Visual communication is key in interviews', duration: '2h', type: 'mandatory', completed: false, skillName: weakestSkills[1] || 'System Design' },
        { title: 'Mock technical interview', reason: 'Build confidence under pressure', duration: '1h', type: 'mandatory', completed: false, skillName: weakestSkills[1] || 'System Design' },
        { title: 'Review caching strategies', reason: 'Frequently asked in internship interviews', duration: '1h', type: 'optional', completed: false, skillName: weakestSkills[1] || 'System Design' },
      ]
    },
    {
      number: 3,
      focus: weakestSkills[2] ? `${weakestSkills[2]} Practice` : 'Algorithm Practice',
      tasks: [
        { title: 'Complete 10 medium LeetCode problems', reason: 'Algorithm confidence needs improvement', duration: '5h', type: 'mandatory', completed: false, skillName: weakestSkills[2] || 'Algorithms' },
        { title: 'Timed coding challenges (3 sessions)', reason: 'Address time pressure hesitation', duration: '3h', type: 'mandatory', completed: false, skillName: weakestSkills[2] || 'Algorithms' },
        { title: 'Study Big O complexity deeply', reason: 'Stability in this area is low', duration: '2h', type: 'mandatory', completed: false, skillName: weakestSkills[2] || 'Algorithms' },
      ]
    },
    {
      number: 4,
      focus: 'Integration & Review',
      tasks: [
        { title: 'Build a full-stack mini project', reason: 'Integrate all skills in realistic context', duration: '8h', type: 'mandatory', completed: false, skillName: 'Full Stack' },
        { title: 'Complete mock internship simulation', reason: 'Test readiness before applying', duration: '2h', type: 'mandatory', completed: false, skillName: 'All Skills' },
        { title: 'Review weak areas from simulation', reason: 'Final adjustments before applications', duration: '2h', type: 'optional', completed: false, skillName: 'Varies' },
      ]
    }
  ];
  
  const roadmap = await Roadmap.create({
    userId,
    targetRole,
    totalWeeks: 4,
    weeks,
    aiRecommendations: [{
      message: `Your roadmap prioritizes ${weakestSkills.join(', ')} because these have the highest impact on your readiness score.`,
      priority: 'high'
    }]
  });
  
  return roadmap;
}

export default router;
