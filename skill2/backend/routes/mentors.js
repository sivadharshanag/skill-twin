/**
 * SkillForge AI - Mentor Routes
 * Mentor marketplace
 */

const express = require('express');
const router = express.Router();
const MentorProfile = require('../models/MentorProfile');
const { asyncHandler, ApiError } = require('../middleware/errorHandler');
const { protect } = require('../middleware/auth');

const bannedPatterns = [
  /\b(?:hate|abuse|kill|terror|porn|nsfw)\b/i
];

const hasBannedContent = (text = '') => bannedPatterns.some((r) => r.test(text));

/**
 * @route   GET /api/mentors
 * @desc    List approved mentors
 * @access  Public
 */
router.get('/', asyncHandler(async (req, res) => {
  const mentors = await MentorProfile.find({ status: 'approved' })
    .populate('user', 'name avatar')
    .sort({ approvedAt: -1 });

  res.status(200).json({
    success: true,
    data: mentors
  });
}));

/**
 * @route   GET /api/mentors/me
 * @desc    Get current user's mentor application
 * @access  Private
 */
router.get('/me', protect, asyncHandler(async (req, res) => {
  const profile = await MentorProfile.findOne({ user: req.user.id });

  res.status(200).json({
    success: true,
    data: profile || null
  });
}));

/**
 * @route   POST /api/mentors/apply
 * @desc    Apply to be a mentor
 * @access  Private
 */
router.post('/apply', protect, asyncHandler(async (req, res) => {
  const { bio, skills = [], ratePerHour = 0 } = req.body;

  if (hasBannedContent(`${bio || ''} ${(skills || []).join(' ')}`)) {
    throw new ApiError('Application contains disallowed content', 400);
  }

  let profile = await MentorProfile.findOne({ user: req.user.id });
  if (profile) {
    profile.bio = bio || profile.bio;
    profile.skills = skills.length ? skills : profile.skills;
    profile.ratePerHour = ratePerHour || profile.ratePerHour;
    profile.status = 'pending';
    await profile.save();
  } else {
    profile = await MentorProfile.create({
      user: req.user.id,
      bio,
      skills,
      ratePerHour,
      status: 'pending'
    });
  }

  res.status(201).json({
    success: true,
    data: profile
  });
}));

module.exports = router;
