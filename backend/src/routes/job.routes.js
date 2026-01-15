import express from 'express';
import Job from '../models/Job.model.js';
import Application from '../models/Application.model.js';
import RecruiterProfile from '../models/RecruiterProfile.model.js';
import { validate, createJobSchema } from '../middleware/validation.js';

const router = express.Router();

// Get all active jobs (for students/applicants)
router.get('/', async (req, res) => {
  try {
    const { search, experienceLevel, employmentType, location, skills } = req.query;
    
    let query = { status: 'active' };
    
    if (experienceLevel) {
      query.experienceLevel = experienceLevel;
    }
    
    if (employmentType) {
      query.employmentType = employmentType;
    }
    
    if (location) {
      query.location = { $regex: location, $options: 'i' };
    }
    
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (skills) {
      const skillsArray = skills.split(',').map(s => s.trim());
      query.requiredSkills = { $in: skillsArray };
    }

    const jobs = await Job.find(query)
      .sort({ createdAt: -1 })
      .limit(50);

    res.json(jobs);
  } catch (error) {
    console.error('Get jobs error:', error);
    res.status(500).json({ error: 'Failed to fetch jobs' });
  }
});

// Get job by ID
router.get('/:id', async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    res.json(job);
  } catch (error) {
    console.error('Get job error:', error);
    res.status(500).json({ error: 'Failed to fetch job' });
  }
});

// Create a new job (recruiter only)
router.post('/', async (req, res) => {
  try {
    const { recruiterId, ...jobData } = req.body;
    
    // Get recruiter profile to auto-fill company details
    const recruiterProfile = await RecruiterProfile.findOne({ userId: recruiterId });
    
    const job = new Job({
      ...jobData,
      recruiterId,
      company: recruiterProfile?.company || jobData.company || '',
      companyDescription: recruiterProfile?.companyDescription || '',
      companyWebsite: recruiterProfile?.companyWebsite || '',
      companyLocation: recruiterProfile?.companyLocation || ''
    });

    await job.save();
    res.status(201).json(job);
  } catch (error) {
    console.error('Create job error:', error);
    res.status(500).json({ error: 'Failed to create job' });
  }
});

// Update a job (recruiter only)
router.put('/:id', async (req, res) => {
  try {
    const { recruiterId, ...updates } = req.body;
    
    const job = await Job.findOneAndUpdate(
      { _id: req.params.id, recruiterId },
      updates,
      { new: true }
    );
    
    if (!job) {
      return res.status(404).json({ error: 'Job not found or unauthorized' });
    }

    res.json(job);
  } catch (error) {
    console.error('Update job error:', error);
    res.status(500).json({ error: 'Failed to update job' });
  }
});

// Delete a job (recruiter only)
router.delete('/:id', async (req, res) => {
  try {
    const { recruiterId } = req.body;
    
    const job = await Job.findOneAndDelete({ _id: req.params.id, recruiterId });
    
    if (!job) {
      return res.status(404).json({ error: 'Job not found or unauthorized' });
    }

    // Also delete all applications for this job
    await Application.deleteMany({ jobId: req.params.id });

    res.json({ message: 'Job deleted successfully' });
  } catch (error) {
    console.error('Delete job error:', error);
    res.status(500).json({ error: 'Failed to delete job' });
  }
});

// Get jobs by recruiter
router.get('/recruiter/:recruiterId', async (req, res) => {
  try {
    const jobs = await Job.find({ recruiterId: req.params.recruiterId })
      .sort({ createdAt: -1 });

    res.json(jobs);
  } catch (error) {
    console.error('Get recruiter jobs error:', error);
    res.status(500).json({ error: 'Failed to fetch recruiter jobs' });
  }
});

// Get job statistics for recruiter dashboard
router.get('/recruiter/:recruiterId/stats', async (req, res) => {
  try {
    const { recruiterId } = req.params;
    
    const jobs = await Job.find({ recruiterId });
    const jobIds = jobs.map(j => j._id);
    
    const applications = await Application.find({ jobId: { $in: jobIds } });
    
    const stats = {
      totalJobs: jobs.length,
      activeJobs: jobs.filter(j => j.status === 'active').length,
      closedJobs: jobs.filter(j => j.status === 'closed').length,
      totalApplicants: applications.length,
      pendingCount: applications.filter(a => a.status === 'pending').length,
      reviewingCount: applications.filter(a => ['reviewing', 'under_review'].includes(a.status)).length,
      selectedCount: applications.filter(a => ['selected', 'hired'].includes(a.status)).length,
      rejectedCount: applications.filter(a => a.status === 'rejected').length,
      avgScore: applications.length > 0 
        ? Math.round(applications.reduce((acc, a) => acc + (a.aiInsights?.overallScore || 0), 0) / applications.length)
        : 0
    };

    res.json(stats);
  } catch (error) {
    console.error('Get recruiter stats error:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

export default router;
