import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { createRequire } from 'module';
import mammoth from 'mammoth';
import User from '../models/User.model.js';
import Skill from '../models/Skill.model.js';
import Activity from '../models/Activity.model.js';
import geminiService from '../services/gemini.service.js';
import { authenticate } from '../middleware/auth.js';

const require = createRequire(import.meta.url);
const pdfParseModule = require('pdf-parse');
const pdfParse = pdfParseModule.default || pdfParseModule;

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads/resumes');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `resume-${req.user.userId}-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.pdf', '.doc', '.docx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF and DOCX files are allowed.'));
    }
  }
});

/**
 * POST /api/resume/upload
 * Upload and parse resume
 */
router.post('/upload', authenticate, upload.single('resume'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const filePath = req.file.path;
    const ext = path.extname(req.file.originalname).toLowerCase();

    // Extract text based on file type
    let resumeText = '';
    
    if (ext === '.pdf') {
      const dataBuffer = fs.readFileSync(filePath);
      const pdfData = await pdfParse(dataBuffer);
      resumeText = pdfData.text;
    } else if (ext === '.docx' || ext === '.doc') {
      const result = await mammoth.extractRawText({ path: filePath });
      resumeText = result.value;
    }

    if (!resumeText || resumeText.trim().length < 100) {
      fs.unlinkSync(filePath); // Delete the file
      return res.status(400).json({ error: 'Could not extract text from resume. Please ensure it contains readable text.' });
    }

    // Store resume path in user model
    await User.findByIdAndUpdate(req.user.userId, {
      resumePath: filePath,
      resumeAnalyzed: false
    });

    res.json({
      message: 'Resume uploaded successfully',
      resumeText: resumeText.substring(0, 500) + '...', // Preview
      fileName: req.file.originalname
    });

  } catch (error) {
    console.error('Resume upload error:', error);
    if (req.file) {
      fs.unlinkSync(req.file.path); // Clean up on error
    }
    res.status(500).json({ error: error.message || 'Resume upload failed' });
  }
});

/**
 * POST /api/resume/analyze
 * Analyze resume with Gemini AI and extract skills
 */
router.post('/analyze', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    
    if (!user || !user.resumePath) {
      return res.status(400).json({ error: 'No resume uploaded. Please upload a resume first.' });
    }

    // Read resume file
    const filePath = user.resumePath;
    const ext = path.extname(filePath).toLowerCase();
    let resumeText = '';

    if (ext === '.pdf') {
      const dataBuffer = fs.readFileSync(filePath);
      const pdfData = await pdfParse(dataBuffer);
      resumeText = pdfData.text;
    } else if (ext === '.docx' || ext === '.doc') {
      const result = await mammoth.extractRawText({ path: filePath });
      resumeText = result.value;
    }

    if (!resumeText || resumeText.trim().length < 100) {
      return res.status(400).json({ error: 'Could not extract text from resume' });
    }

    // Analyze with Gemini AI
    const analysis = await geminiService.analyzeResume(resumeText);

    if (!analysis || !analysis.skills || analysis.skills.length === 0) {
      return res.status(400).json({ error: 'Could not extract skills from resume. Please try again.' });
    }

    // Delete existing skills for this user
    await Skill.deleteMany({ userId: req.user.userId });

    // Create skills from analysis
    const createdSkills = [];
    for (const skillData of analysis.skills) {
      const skill = await Skill.create({
        userId: req.user.userId,
        name: skillData.name,
        category: skillData.category || 'other',
        mastery: Math.min(100, skillData.proficiency || 0),
        stability: Math.min(100, Math.max(0, (skillData.proficiency || 0) - 10)),
        confidence: Math.min(100, Math.max(0, (skillData.proficiency || 0) - 15)),
        retention: Math.min(100, Math.max(0, (skillData.proficiency || 0) - 5)),
        status: skillData.proficiency >= 70 ? 'strong' : skillData.proficiency >= 40 ? 'developing' : 'weak'
      });
      createdSkills.push(skill);
    }

    // Update user
    await User.findByIdAndUpdate(req.user.userId, {
      resumeAnalyzed: true,
      'onboarding.experienceLevel': analysis.totalYearsExperience >= 3 ? 'advanced' : 
                                     analysis.totalYearsExperience >= 1 ? 'intermediate' : 'beginner'
    });

    // Log activity
    await Activity.create({
      userId: req.user.userId,
      type: 'milestone',
      action: 'Resume analyzed',
      impact: `Extracted ${createdSkills.length} skills`
    });

    // Recalculate readiness score
    let totalScore = 0;
    createdSkills.forEach(skill => {
      const skillScore = (skill.mastery * 0.35) + (skill.confidence * 0.30) + 
                        (skill.stability * 0.20) + (skill.retention * 0.15);
      totalScore += skillScore;
    });
    
    const readinessScore = createdSkills.length > 0 ? Math.round(totalScore / createdSkills.length) : 0;
    
    let riskLevel = 'high';
    if (readinessScore >= 70) riskLevel = 'low';
    else if (readinessScore >= 50) riskLevel = 'medium';
    
    await User.findByIdAndUpdate(req.user.userId, {
      readinessScore,
      riskLevel
    });

    res.json({
      message: 'Resume analyzed successfully',
      analysis: {
        skills: createdSkills,
        education: analysis.education,
        totalYearsExperience: analysis.totalYearsExperience,
        readinessScore,
        riskLevel
      }
    });

  } catch (error) {
    console.error('Resume analysis error:', error);
    res.status(500).json({ error: error.message || 'Resume analysis failed' });
  }
});

/**
 * DELETE /api/resume
 * Delete uploaded resume
 */
router.delete('/', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    
    if (user && user.resumePath && fs.existsSync(user.resumePath)) {
      fs.unlinkSync(user.resumePath);
    }

    await User.findByIdAndUpdate(req.user.userId, {
      resumePath: '',
      resumeAnalyzed: false
    });

    res.json({ message: 'Resume deleted successfully' });
  } catch (error) {
    console.error('Resume deletion error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
