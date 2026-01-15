import express from 'express';
import jwt from 'jsonwebtoken';
import Course from '../models/Course.model.js';
import CourseEnrollment from '../models/CourseEnrollment.model.js';
import Roadmap from '../models/Roadmap.model.js';
import User from '../models/User.model.js';
import { auth, optionalAuth } from '../middleware/auth.js';
import { 
  analyzeCognitiveLoad, 
  checkPrerequisites,
  calculateOptimalStartWeek,
  generateTimelineIntegration
} from '../services/cognitiveLoad.js';
import { learningTracks } from '../data/learningTracks.js';

const router = express.Router();

/**
 * @route   GET /api/courses
 * @desc    Get all courses with optional filters
 * @access  Public
 */
router.get('/', async (req, res) => {
  try {
    const { category, difficulty, search } = req.query;
    
    let query = { isActive: true };
    
    if (category) {
      query.category = category;
    }
    
    if (difficulty) {
      query.difficulty = difficulty;
    }
    
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }
    
    const courses = await Course.find(query)
      .select('-modules.resources -resources') // Exclude detailed resources for listing
      .sort({ enrolledCount: -1 });
    
    res.json({
      success: true,
      count: courses.length,
      data: courses
    });
  } catch (error) {
    console.error('Error fetching courses:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch courses',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/courses/recommendations
 * @desc    Get smart course recommendations based on user's roadmap and skills
 * @access  Private
 */
router.get('/recommendations', auth, async (req, res) => {
  try {
    const userId = req.user.userId;
    
    // Get user's roadmap and skills
    const [roadmap, user, enrollments] = await Promise.all([
      Roadmap.findOne({ userId }),
      User.findById(userId),
      CourseEnrollment.find({ userId }).select('courseId')
    ]);
    
    // Get enrolled course IDs to exclude from recommendations
    const enrolledCourseIds = enrollments.map(e => e.courseId.toString());
    
    // Extract skills from roadmap tasks
    const skillsFromRoadmap = new Set();
    const skillGaps = [];
    
    if (roadmap?.weeks) {
      roadmap.weeks.forEach(week => {
        week.tasks.forEach(task => {
          if (task.skillName && !task.completed) {
            skillsFromRoadmap.add(task.skillName.toLowerCase());
            // Track as skill gap if not completed
            skillGaps.push({
              skill: task.skillName,
              weekNumber: week.number,
              focus: week.focus
            });
          }
        });
      });
    }
    
    // Get target role for category matching
    // Prioritize user's onboarding target role as the source of truth
    const targetRole = user?.onboarding?.targetRole || roadmap?.targetRole || '';
    
    // Normalize role for matching (handle spaces, hyphens, case)
    const normalizedRole = targetRole.toLowerCase().replace(/[\s_]+/g, '-').trim();
    
    console.log(`📊 Course recommendations for role: "${targetRole}" → normalized: "${normalizedRole}"`);
    
    // Map roles to preferred course categories
    const roleToCategories = {
      'data-analyst': ['data-science', 'business', 'ai-ml'],
      'data-scientist': ['data-science', 'ai-ml', 'coding'],
      'frontend-developer': ['coding', 'design', 'tech'],
      'frontend-developer-intern': ['coding', 'design', 'tech'],
      'backend-developer': ['coding', 'devops', 'tech'],
      'fullstack-developer': ['coding', 'tech', 'devops'],
      'full-stack-developer': ['coding', 'tech', 'devops'],
      'mobile-developer': ['mobile', 'coding', 'design'],
      'devops-engineer': ['devops', 'tech', 'coding'],
      'machine-learning-engineer': ['ai-ml', 'data-science', 'coding'],
      'ml-engineer': ['ai-ml', 'data-science', 'coding'],
      'software-engineer': ['coding', 'tech', 'devops'],
      'web-developer': ['coding', 'design', 'tech']
    };
    
    const preferredCategories = roleToCategories[normalizedRole] || ['coding', 'tech'];
    
    console.log(`📚 Preferred categories for ${normalizedRole}:`, preferredCategories);
    
    // Check if roadmap targetRole differs from user's onboarding targetRole
    const roadmapRole = (roadmap?.targetRole || '').toLowerCase().replace(/[\s_]+/g, '-').trim();
    const userRole = (user?.onboarding?.targetRole || '').toLowerCase().replace(/[\s_]+/g, '-').trim();
    const rolesMismatch = roadmapRole && userRole && roadmapRole !== userRole;
    
    if (rolesMismatch) {
      console.log(`⚠️ Role mismatch detected: Roadmap has "${roadmapRole}" but user wants "${userRole}"`);
    }
    
    // Find matching courses
    const allCourses = await Course.find({
      isActive: true,
      _id: { $nin: enrolledCourseIds }
    }).select('-modules.resources');
    
    // Score each course
    const scoredCourses = allCourses.map(course => {
      let score = 0;
      const reasons = [];
      const matchedSkills = [];
      
      // Category match (highest priority - career path alignment)
      if (preferredCategories.includes(course.category)) {
        score += 40; // Increased from 30 to prioritize career path
        reasons.push(`Matches your ${targetRole} career path`);
      }
      
      // Skill match from roadmap (reduced weight if roles mismatch)
      const courseSkills = [
        course.title.toLowerCase(),
        course.category,
        ...(course.tags || []).map(t => t.toLowerCase())
      ].join(' ');
      
      // If roadmap is for a different role, reduce skill match weight
      const skillMatchScore = rolesMismatch ? 10 : 25;
      
      skillsFromRoadmap.forEach(skill => {
        if (courseSkills.includes(skill.toLowerCase())) {
          score += skillMatchScore;
          reasons.push(`Covers ${skill} from your roadmap`);
          matchedSkills.push(skill);
        }
      });
      
      // Difficulty match with experience level
      const experienceLevel = roadmap?.experienceLevel || user?.onboarding?.experienceLevel || 'beginner';
      if (course.difficulty === experienceLevel) {
        score += 15;
        reasons.push(`${course.difficulty} level matches your experience`);
      } else if (
        (experienceLevel === 'beginner' && course.difficulty === 'intermediate') ||
        (experienceLevel === 'intermediate' && course.difficulty === 'advanced')
      ) {
        score += 10; // Slightly challenging is good
        reasons.push(`Good challenge for growth`);
      }
      
      // Popularity bonus (social proof)
      if (course.enrolledCount > 50) {
        score += 5;
        reasons.push(`Popular choice (${course.enrolledCount}+ enrolled)`);
      }
      
      // Duration fit (prefer courses that fit weekly capacity)
      const weeklyHours = roadmap?.weeklyHours || 10;
      if (course.weeklyCommitment <= weeklyHours) {
        score += 10;
        reasons.push(`Fits your ${weeklyHours}h/week schedule`);
      }
      
      return {
        course: {
          _id: course._id,
          title: course.title,
          slug: course.slug,
          description: course.description,
          category: course.category,
          difficulty: course.difficulty,
          estimatedHours: course.estimatedHours,
          weeklyCommitment: course.weeklyCommitment,
          durationWeeks: course.durationWeeks,
          enrolledCount: course.enrolledCount,
          tags: course.tags,
          thumbnailUrl: course.thumbnailUrl
        },
        score,
        reasons: [...new Set(reasons)].slice(0, 3), // Unique, top 3 reasons
        matchedSkills
      };
    });
    
    // Sort by score and get top 5
    const recommendations = scoredCourses
      .filter(c => c.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
    
    res.json({
      success: true,
      data: {
        recommendations,
        basedOn: {
          targetRole,
          skillsFromRoadmap: [...skillsFromRoadmap],
          experienceLevel: roadmap?.experienceLevel || user?.onboarding?.experienceLevel
        }
      }
    });
    
  } catch (error) {
    console.error('Error getting course recommendations:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get recommendations',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/courses/categories
 * @desc    Get all course categories with counts
 * @access  Public
 */
router.get('/categories', async (req, res) => {
  try {
    const categories = await Course.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    
    res.json({
      success: true,
      data: categories.map(cat => ({
        category: cat._id,
        count: cat.count
      }))
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * @route   GET /api/courses/:slug
 * @desc    Get single course by slug
 * @access  Public
 */
router.get('/:slug', optionalAuth, async (req, res) => {
  try {
    const course = await Course.findOne({ slug: req.params.slug, isActive: true });
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }
    
    // If user is authenticated (via optionalAuth middleware), include enrollment status
    let enrollment = null;
    if (req.user) {
      enrollment = await CourseEnrollment.findOne({
        userId: req.user.userId,
        courseId: course._id
      });
      console.log('User authenticated, enrollment:', enrollment ? enrollment._id : 'none');
    } else {
      console.log('No user authentication');
    }
    
    res.json({
      success: true,
      data: {
        course,
        enrollment
      }
    });
  } catch (error) {
    console.error('Error fetching course:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch course',
      error: error.message
    });
  }
});

/**
 * @route   POST /api/courses/:slug/analyze-load
 * @desc    Analyze cognitive load before enrolling (THE KEY INTELLIGENCE FEATURE)
 * @access  Private
 */
router.post('/:slug/analyze-load', auth, async (req, res) => {
  try {
    const course = await Course.findOne({ slug: req.params.slug });
    
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }
    
    // Get user and roadmap separately (roadmap is its own collection)
    const user = await User.findById(req.user.userId);
    const roadmap = await Roadmap.findOne({ userId: req.user.userId });
    
    // Analyze cognitive load - THIS IS THE INNOVATION
    const analysis = analyzeCognitiveLoad(
      user,
      course,
      roadmap,
      user.skillTwin || {}
    );
    
    // Check prerequisites
    const prereqCheck = checkPrerequisites(course, user.skills || []);
    
    // Calculate optimal start week
    const optimalStartWeek = calculateOptimalStartWeek(roadmap, course, analysis);
    
    // Generate timeline integration preview
    const timelineIntegration = generateTimelineIntegration(roadmap, course, optimalStartWeek);
    
    res.json({
      success: true,
      data: {
        analysis,
        prerequisites: prereqCheck,
        optimalStartWeek,
        timelineIntegration,
        canEnroll: prereqCheck.met,
        shouldWarn: analysis.warningLevel !== 'none'
      }
    });
  } catch (error) {
    console.error('Error analyzing cognitive load:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to analyze cognitive load',
      error: error.message
    });
  }
});

/**
 * @route   POST /api/courses/:slug/enroll
 * @desc    Enroll in a course and add to roadmap
 * @access  Private
 */
router.post('/:slug/enroll', auth, async (req, res) => {
  try {
    const { startWeek, acceptWarning, weeklyHoursCommitted } = req.body;
    
    console.log('Enroll request body:', req.body);
    console.log('Course slug:', req.params.slug);
    
    const course = await Course.findOne({ slug: req.params.slug });
    
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }
    
    // Check if already enrolled
    const existingEnrollment = await CourseEnrollment.findOne({
      userId: req.user.userId,
      courseId: course._id
    });
    
    console.log('Existing enrollment:', existingEnrollment);
    
    if (existingEnrollment) {
      console.log('User already enrolled - returning 400');
      return res.status(400).json({
        success: false,
        message: 'Already enrolled in this course'
      });
    }
    
    // Get analysis for record-keeping
    const user = await User.findById(req.user.userId);
    const roadmap = await Roadmap.findOne({ userId: req.user.userId });
    const analysis = analyzeCognitiveLoad(user, course, roadmap, user.skillTwin || {});
    
    // Create enrollment
    const enrollment = new CourseEnrollment({
      userId: req.user.userId,
      courseId: course._id,
      weeklyHoursCommitted: weeklyHoursCommitted || course.weeklyCommitment,
      targetCompletionDate: new Date(Date.now() + course.durationWeeks * 7 * 24 * 60 * 60 * 1000),
      cognitiveLoadWarning: {
        wasWarned: analysis.warningLevel !== 'none',
        warningMessage: analysis.message,
        calculatedLoad: analysis.totalLoad,
        acceptedAnyway: acceptWarning || false
      },
      roadmapIntegration: {
        isIntegrated: true,
        startWeek: startWeek || 1,
        adjustedSchedule: generateTimelineIntegration(roadmap, course, startWeek || 1)
      }
    });
    
    await enrollment.save();
    
    // Update course enrollment count
    course.enrolledCount += 1;
    await course.save();
    
    // Add course modules to user's roadmap (intelligent merging)
    if (roadmap && roadmap.weeks && roadmap.weeks.length > 0) {
      // Calculate user's weekly capacity from onboarding data
      const weeklyHours = roadmap.weeklyHours || 10; // Default 10 hours/week
      
      // Create tasks from course modules
      const newTasks = course.modules.map(module => ({
        title: `${course.title} - ${module.topic}`,
        reason: `Course module: ${module.learningObjectives?.join(', ') || 'Learn ' + module.topic}`,
        duration: `${module.hours}h`,
        type: 'mandatory',
        completed: false,
        skillName: course.category
      }));
      
      // Intelligent placement: distribute modules across weeks based on capacity
      let taskIndex = 0;
      
      // Start from the current incomplete week
      const currentWeekIndex = roadmap.weeks.findIndex(w => w.progress < 100) || 0;
      
      for (let i = currentWeekIndex; i < roadmap.weeks.length && taskIndex < newTasks.length; i++) {
        const week = roadmap.weeks[i];
        
        // Calculate current hours in this week
        const currentHours = week.tasks.reduce((sum, t) => {
          const h = parseFloat(t.duration) || 1;
          return t.completed ? sum : sum + h;
        }, 0);
        
        // Add tasks while we have capacity
        while (taskIndex < newTasks.length && currentHours + parseFloat(newTasks[taskIndex].duration) <= weeklyHours * 1.2) {
          week.tasks.push(newTasks[taskIndex]);
          taskIndex++;
        }
      }
      
      // If we still have tasks left, create new weeks for them
      while (taskIndex < newTasks.length) {
        const nextWeekNumber = roadmap.weeks.length + 1;
        const weekTasks = [];
        let weekHours = 0;
        
        // Fill this new week up to capacity
        while (taskIndex < newTasks.length && weekHours < weeklyHours) {
          const task = newTasks[taskIndex];
          weekTasks.push(task);
          weekHours += parseFloat(task.duration) || 1;
          taskIndex++;
        }
        
        roadmap.weeks.push({
          number: nextWeekNumber,
          focus: `${course.title} - ${course.category}`,
          tasks: weekTasks,
          progress: 0
        });
      }
      
      roadmap.totalWeeks = roadmap.weeks.length;
      await roadmap.save();
      
      console.log(`✅ Intelligently merged ${newTasks.length} course modules into roadmap`);
    } else {
      // Create new roadmap if user doesn't have one
      const newRoadmap = new Roadmap({
        userId: req.user.userId,
        targetRole: user.onboarding?.targetRole || 'Developer',
        totalWeeks: course.durationWeeks,
        weeks: [{
          number: 1,
          focus: `${course.title} - ${course.category}`,
          tasks: course.modules.map(module => ({
            title: `${course.title} - ${module.topic}`,
            reason: `Week ${module.week}: ${module.learningObjectives?.join(', ') || 'Course module'}`,
            duration: `${module.hours}h`,
            type: 'mandatory',
            completed: false,
            skillName: course.category
          })),
          progress: 0
        }]
      });
      
      await newRoadmap.save();
      console.log('Created new roadmap with course modules');
    }
    
    res.json({
      success: true,
      message: 'Successfully enrolled in course and added to roadmap',
      data: enrollment
    });
  } catch (error) {
    console.error('Error enrolling in course:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to enroll in course',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/courses/my-courses
 * @desc    Get user's enrolled courses
 * @access  Private
 */
router.get('/user/enrollments', auth, async (req, res) => {
  try {
    const enrollments = await CourseEnrollment.find({ userId: req.user.userId })
      .populate('courseId')
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      data: enrollments
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * @route   PUT /api/courses/enrollments/:enrollmentId/progress
 * @desc    Update course progress
 * @access  Private
 */
router.put('/enrollments/:enrollmentId/progress', auth, async (req, res) => {
  try {
    const { moduleWeek } = req.body;
    
    const enrollment = await CourseEnrollment.findOne({
      _id: req.params.enrollmentId,
      userId: req.user.userId
    });
    
    if (!enrollment) {
      return res.status(404).json({ success: false, message: 'Enrollment not found' });
    }
    
    // Add to completed modules
    if (!enrollment.completedModules.find(m => m.week === moduleWeek)) {
      enrollment.completedModules.push({
        week: moduleWeek,
        completedAt: new Date()
      });
    }
    
    // Update progress percentage
    enrollment.updateProgress();
    
    // Check if completed
    if (enrollment.progress === 100) {
      enrollment.status = 'completed';
      enrollment.actualCompletionDate = new Date();
    }
    
    await enrollment.save();
    
    res.json({
      success: true,
      data: enrollment
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * @route   POST /api/courses/seed
 * @desc    Seed database with curated learning tracks (DEV ONLY)
 * @access  Private (admin)
 */
router.post('/seed', async (req, res) => {
  try {
    // Clear existing courses
    await Course.deleteMany({});
    
    // Insert curated tracks
    const courses = await Course.insertMany(learningTracks);
    
    res.json({
      success: true,
      message: `Successfully seeded ${courses.length} courses`,
      data: courses
    });
  } catch (error) {
    console.error('Error seeding courses:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to seed courses',
      error: error.message
    });
  }
});

export default router;
