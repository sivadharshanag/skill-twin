import express from 'express';
import RecruiterProfile from '../models/RecruiterProfile.model.js';
import Job from '../models/Job.model.js';
import Application from '../models/Application.model.js';

const router = express.Router();

// Get recruiter profile
router.get('/profile/:userId', async (req, res) => {
  try {
    let profile = await RecruiterProfile.findOne({ userId: req.params.userId });
    
    if (!profile) {
      // Create default profile
      profile = new RecruiterProfile({
        userId: req.params.userId,
        company: '',
        profileComplete: false
      });
      await profile.save();
    }

    res.json(profile);
  } catch (error) {
    console.error('Get recruiter profile error:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// Update recruiter profile
router.put('/profile/:userId', async (req, res) => {
  try {
    const updates = req.body;
    
    // Calculate profile completeness
    const requiredFields = ['company', 'companyDescription', 'position'];
    const filledFields = requiredFields.filter(field => updates[field] && updates[field].trim());
    updates.profileComplete = filledFields.length >= 2;

    const profile = await RecruiterProfile.findOneAndUpdate(
      { userId: req.params.userId },
      updates,
      { new: true, upsert: true }
    );

    res.json(profile);
  } catch (error) {
    console.error('Update recruiter profile error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// Get recruiter dashboard data
router.get('/dashboard/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    const profile = await RecruiterProfile.findOne({ userId });
    const jobs = await Job.find({ recruiterId: userId });
    const jobIds = jobs.map(j => j._id);
    const applications = await Application.find({ jobId: { $in: jobIds } });
    
    // Calculate stats
    const stats = {
      totalJobs: jobs.length,
      totalApplicants: applications.length,
      selectedCount: applications.filter(a => ['selected', 'hired'].includes(a.status)).length,
      rejectedCount: applications.filter(a => a.status === 'rejected').length,
      reviewingCount: applications.filter(a => ['reviewing', 'under_review', 'pending'].includes(a.status)).length,
      pendingCount: applications.filter(a => a.status === 'pending').length,
      avgScore: applications.length > 0 
        ? Math.round(applications.reduce((acc, a) => acc + (a.aiInsights?.overallScore || 0), 0) / applications.length)
        : 0
    };

    // Get recent applications
    const recentApplications = await Application.find({ jobId: { $in: jobIds } })
      .populate('jobId', 'title')
      .populate('applicantId', 'name email')
      .sort({ appliedAt: -1 })
      .limit(5);

    const formattedRecent = recentApplications.map(app => ({
      id: app._id,
      applicantName: app.applicantId?.name || 'Unknown',
      applicantEmail: app.applicantId?.email || '',
      jobTitle: app.jobId?.title || 'Unknown',
      status: app.status,
      score: app.aiInsights?.overallScore || 0,
      appliedAt: app.appliedAt
    }));

    res.json({
      profile,
      stats,
      recentApplications: formattedRecent
    });
  } catch (error) {
    console.error('Get dashboard error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

export default router;
