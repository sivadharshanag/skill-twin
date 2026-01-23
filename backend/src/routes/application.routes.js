import express from 'express';
import Application from '../models/Application.model.js';
import Job from '../models/Job.model.js';
import User from '../models/User.model.js';
import geminiService from '../services/gemini.service.js';
import applicationNotificationService from '../services/applicationNotification.service.js';
import enhancedScoringService from '../services/enhancedScoring.service.js';
import { validate, createApplicationSchema } from '../middleware/validation.js';

const router = express.Router();

// Apply for a job (student)
router.post('/apply', async (req, res) => {
  try {
    console.log('📩 Application request received:', {
      body: req.body,
      hasApplicantId: !!req.body.applicantId,
      hasStudentId: !!req.body.studentId,
      hasJobId: !!req.body.jobId
    });

    const { applicantId, jobId, coverLetter, applicantProfile, studentId, applicantName, applicantEmail } = req.body;
    
    // Use studentId if applicantId is not provided (for backwards compatibility)
    const finalApplicantId = applicantId || studentId;

    if (!finalApplicantId || !jobId) {
      console.error('❌ Missing required fields:', { finalApplicantId, jobId });
      return res.status(400).json({ error: 'applicantId and jobId are required' });
    }
    
    // Validate ObjectID format
    const isValidObjectId = (id) => /^[0-9a-fA-F]{24}$/.test(id);
    if (!isValidObjectId(finalApplicantId)) {
      console.error('❌ Invalid applicantId format:', finalApplicantId);
      return res.status(400).json({ error: 'Invalid applicant ID format' });
    }
    if (!isValidObjectId(jobId)) {
      console.error('❌ Invalid jobId format:', jobId);
      return res.status(400).json({ error: 'Invalid job ID format' });
    }
    
    console.log('✅ Validation passed, checking for existing application...');
    
    // Check if already applied
    const existingApplication = await Application.findOne({
      applicantId: finalApplicantId,
      jobId: jobId
    });
    
    if (existingApplication) {
      console.log('⚠️ Already applied to this job');
      return res.status(400).json({ error: 'Already applied to this job' });
    }
    
    console.log('✅ No existing application, fetching job...');
    
    // Get job details
    const job = await Job.findById(jobId);
    if (!job) {
      console.error('❌ Job not found:', jobId);
      return res.status(404).json({ error: 'Job not found' });
    }
    
    if (job.status !== 'active') {
      console.log('⚠️ Job not active:', job.status);
      return res.status(400).json({ error: 'Job is no longer accepting applications' });
    }

    console.log('✅ Job found and active, fetching candidate...');

    // Get candidate user data for enhanced scoring
    const candidate = await User.findById(finalApplicantId);

    // Calculate enhanced AI score with GitHub and LeetCode analysis
    let aiInsights = {
      skillMatch: 0,
      overallScore: 0,
      githubScore: 0,
      leetcodeScore: 0,
      strengths: [],
      gaps: [],
      recommendation: 'review',
      confidence: 50
    };

    try {
      // Use enhanced scoring if candidate profile exists
      if (candidate && candidate.profile) {
        console.log('🎯 Calculating enhanced AI score with GitHub/LeetCode...');
        const enhancedScore = await enhancedScoringService.calculateEnhancedScore(
          { applicantProfile: candidate.profile },
          candidate,
          job
        );
        
        aiInsights = {
          skillMatch: enhancedScore.skillMatch || 0,
          experienceScore: enhancedScore.experienceScore || 0,
          githubScore: enhancedScore.githubScore || 0,
          leetcodeScore: enhancedScore.leetcodeScore || 0,
          educationScore: enhancedScore.educationScore || 0,
          profileCompleteness: enhancedScore.profileCompleteness || 0,
          overallScore: enhancedScore.overallScore || 0,
          strengths: enhancedScore.strengths || [],
          gaps: enhancedScore.gaps || [],
          recommendation: enhancedScore.recommendation || 'review',
          confidence: enhancedScore.confidence || 50,
          insights: enhancedScore.insights || []
        };
      } else {
        // Fallback to basic skill matching if no profile
        console.log('⚠️ Using basic skill matching (no profile found)');
        if (applicantProfile?.skills && job.requiredSkills && job.requiredSkills.length > 0) {
          const applicantSkills = applicantProfile.skills.map(s => s.toLowerCase());
          const requiredSkills = job.requiredSkills.map(s => s.toLowerCase());
          
          const matchedSkills = requiredSkills.filter(req => 
            applicantSkills.some(app => app.includes(req) || req.includes(app))
          );
          
          const matchPercentage = Math.round((matchedSkills.length / requiredSkills.length) * 100);
          
          aiInsights = {
            skillMatch: matchPercentage,
            overallScore: matchPercentage,
            githubScore: 0,
            leetcodeScore: 0,
            strengths: matchedSkills.map(s => `Strong in ${s}`),
            gaps: requiredSkills.filter(s => !matchedSkills.includes(s)).map(s => `Missing: ${s}`),
            recommendation: matchPercentage >= 70 ? 'select' : matchPercentage >= 50 ? 'review' : 'reject',
            confidence: Math.min(matchPercentage + 20, 90)
          };
        }
      }
    } catch (scoringError) {
      console.error('Error calculating enhanced score:', scoringError);
      // Continue with default aiInsights
    }

    // Create application
    const application = new Application({
      applicantId: finalApplicantId,
      applicantName: applicantName || candidate?.name || '',
      applicantEmail: applicantEmail || candidate?.email || '',
      jobId,
      coverLetter,
      status: 'pending',
      statusHistory: [{
        status: 'pending',
        timestamp: new Date(),
        note: 'Application submitted'
      }],
      aiInsights,
      appliedAt: new Date()
    });

    console.log('💾 Saving application to database...');
    await application.save();
    console.log('✅ Application saved successfully:', application._id);

    // Update job applicant count
    await Job.findByIdAndUpdate(jobId, { $inc: { applicantCount: 1 } });

    // Send notification email to recruiter
    try {
      await applicationNotificationService.notifyRecruiter(application, job, candidate);
    } catch (emailError) {
      console.error('Email notification error:', emailError);
      // Don't fail the application if email fails
    }

    console.log('🎉 Application process completed successfully');
    res.status(201).json(application);
  } catch (error) {
    console.error('❌ Apply error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ error: error.message || 'Failed to submit application' });
  }
});

// Get applications for a student
router.get('/student/:applicantId', async (req, res) => {
  try {
    console.log('📋 Fetching applications for student:', req.params.applicantId);
    
    const applications = await Application.find({ applicantId: req.params.applicantId })
      .populate('jobId')
      .sort({ appliedAt: -1 });

    console.log(`✅ Found ${applications.length} applications for student`);
    res.json(applications);
  } catch (error) {
    console.error('❌ Get student applications error:', error);
    res.status(500).json({ error: 'Failed to fetch applications' });
  }
});

// Get applications for a job (recruiter)
router.get('/job/:jobId', async (req, res) => {
  try {
    const applications = await Application.find({ jobId: req.params.jobId })
      .populate('applicantId', 'name email')
      .sort({ 'aiInsights.overallScore': -1 });

    res.json(applications);
  } catch (error) {
    console.error('Get job applications error:', error);
    res.status(500).json({ error: 'Failed to fetch applications' });
  }
});

// Update application status (recruiter)
router.put('/:id/status', async (req, res) => {
  try {
    const { status, note, changedBy } = req.body;
    
    const application = await Application.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    application.status = status;
    application.statusHistory.push({
      status,
      timestamp: new Date(),
      note,
      changedBy
    });
    
    if (['selected', 'rejected'].includes(status)) {
      application.reviewedAt = new Date();
    }

    await application.save();

    res.json(application);
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ error: 'Failed to update status' });
  }
});

// Get all applications for recruiter (across all their jobs)
router.get('/recruiter/:recruiterId', async (req, res) => {
  try {
    const jobs = await Job.find({ recruiterId: req.params.recruiterId });
    const jobIds = jobs.map(j => j._id);
    
    const applications = await Application.find({ jobId: { $in: jobIds } })
      .populate('jobId')
      .populate('applicantId', 'name email')
      .sort({ appliedAt: -1 });

    res.json(applications);
  } catch (error) {
    console.error('Get recruiter applications error:', error);
    res.status(500).json({ error: 'Failed to fetch applications' });
  }
});

// Get recent applications for recruiter dashboard
router.get('/recruiter/:recruiterId/recent', async (req, res) => {
  try {
    const jobs = await Job.find({ recruiterId: req.params.recruiterId });
    const jobIds = jobs.map(j => j._id);
    
    const applications = await Application.find({ jobId: { $in: jobIds } })
      .populate('jobId', 'title')
      .populate('applicantId', 'name email')
      .sort({ appliedAt: -1 })
      .limit(10);

    const formatted = applications.map(app => ({
      id: app._id,
      applicantName: app.applicantId?.name || 'Unknown',
      applicantEmail: app.applicantId?.email || '',
      jobTitle: app.jobId?.title || 'Unknown Job',
      status: app.status,
      score: app.aiInsights?.overallScore || 0,
      appliedAt: app.appliedAt
    }));

    res.json(formatted);
  } catch (error) {
    console.error('Get recent applications error:', error);
    res.status(500).json({ error: 'Failed to fetch recent applications' });
  }
});

export default router;
