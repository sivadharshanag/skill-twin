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
const pdfParse = require('pdf-parse');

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
    console.log('≡ƒôñ Resume upload endpoint hit');
    console.log('User ID:', req.user.userId);
    
    if (!req.file) {
      console.log('Γ¥î No file received');
      return res.status(400).json({ error: 'No file uploaded' });
    }

    console.log('≡ƒôü File received:', req.file.originalname, req.file.size, 'bytes');
    
    const filePath = req.file.path;
    const ext = path.extname(req.file.originalname).toLowerCase();

    // Extract text based on file type
    let resumeText = '';
    
    if (ext === '.pdf') {
      console.log('≡ƒôä Parsing PDF...');
      const dataBuffer = fs.readFileSync(filePath);
      const pdfData = await pdfParse(dataBuffer);
      resumeText = pdfData.text;
      console.log('Γ£à PDF parsed, text length:', resumeText.length);
    } else if (ext === '.docx' || ext === '.doc') {
      console.log('≡ƒôä Parsing DOCX...');
      const result = await mammoth.extractRawText({ path: filePath });
      resumeText = result.value;
      console.log('Γ£à DOCX parsed, text length:', resumeText.length);
    }

    if (!resumeText || resumeText.trim().length < 100) {
      console.log('Γ¥î Insufficient text extracted');
      fs.unlinkSync(filePath); // Delete the file
      return res.status(400).json({ error: 'Could not extract text from resume. Please ensure it contains readable text.' });
    }

    console.log('≡ƒÆ╛ Saving resume path to user...');
    // Store resume path in user model
    await User.findByIdAndUpdate(req.user.userId, {
      resumePath: filePath,
      resumeAnalyzed: false
    });

    console.log('Γ£à Resume upload successful');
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
    console.log('≡ƒôä Resume analyze endpoint hit');
    console.log('User ID:', req.user.userId);
    
    const user = await User.findById(req.user.userId);
    
    if (!user || !user.resumePath) {
      console.log('Γ¥î No resume found for user');
      return res.status(400).json({ error: 'No resume uploaded. Please upload a resume first.' });
    }

    console.log('≡ƒôé Resume path:', user.resumePath);
    
    // Read resume file
    const filePath = user.resumePath;
    const ext = path.extname(filePath).toLowerCase();
    let resumeText = '';

    if (ext === '.pdf') {
      console.log('≡ƒôä Parsing PDF...');
      const dataBuffer = fs.readFileSync(filePath);
      const pdfData = await pdfParse(dataBuffer);
      resumeText = pdfData.text;
      console.log('Γ£à PDF parsed, text length:', resumeText.length);
    } else if (ext === '.docx' || ext === '.doc') {
      console.log('≡ƒôä Parsing DOCX...');
      const result = await mammoth.extractRawText({ path: filePath });
      resumeText = result.value;
      console.log('Γ£à DOCX parsed, text length:', resumeText.length);
    }

    if (!resumeText || resumeText.trim().length < 100) {
      console.log('Γ¥î Insufficient text extracted');
      return res.status(400).json({ error: 'Could not extract text from resume' });
    }

    const extractEducation = (text) => {
      const education = { degree: '', university: '', year: 0, major: '' };
      const degreeMap = [
        { pattern: /\bb\.e\.?\b|bachelor of engineering/gi, value: 'B.E. - Bachelor of Engineering' },
        { pattern: /\bb\.tech\.?\b|bachelor of technology/gi, value: 'B.Tech - Bachelor of Technology' },
        { pattern: /\bb\.sc\.?\b|bachelor of science/gi, value: 'B.Sc - Bachelor of Science' },
        { pattern: /\bm\.e\.?\b|master of engineering/gi, value: 'M.E. - Master of Engineering' },
        { pattern: /\bm\.tech\.?\b|master of technology/gi, value: 'M.Tech - Master of Technology' },
        { pattern: /\bm\.sc\.?\b|master of science/gi, value: 'M.Sc - Master of Science' },
        { pattern: /\bmba\b|master of business administration/gi, value: 'MBA - Master of Business Administration' },
        { pattern: /\bmca\b|master of computer applications/gi, value: 'MCA - Master of Computer Applications' },
        { pattern: /ph\.?d\.?|doctor of philosophy/gi, value: 'Ph.D - Doctor of Philosophy' },
      ];
      const majorList = [
        'Civil Engineering',
        'Mechanical Engineering',
        'Electronics & Communication Engineering',
        'Computer Science & Engineering',
        'Electrical & Electronics Engineering',
        'Electronics & Instrumentation Engineering',
        'Automobile Engineering',
        'Mechatronics Engineering',
        'Computer Science & Design',
        'Chemical Engineering',
        'Information Technology',
        'Food Technology',
        'Artificial Intelligence & Machine Learning',
        'Artificial Intelligence & Data Science'
      ];

      if (/kongu engineering college/i.test(text)) {
        education.university = 'Kongu Engineering College';
      }

      for (const entry of degreeMap) {
        if (entry.pattern.test(text)) {
          education.degree = entry.value;
          break;
        }
      }

      for (const major of majorList) {
        const pattern = new RegExp(major.replace(/&/g, '(&|and)').replace(/\s+/g, '\\s+'), 'i');
        if (pattern.test(text)) {
          education.major = major;
          break;
        }
      }

      const yearMatch = text.match(/\b(19|20)\d{2}\b/);
      if (yearMatch) {
        education.year = parseInt(yearMatch[0], 10);
      }

      return education;
    };

    console.log('≡ƒñû Calling Gemini AI for analysis...');
    // Analyze with Gemini AI
    const analysis = await geminiService.analyzeResume(resumeText);
    
    console.log('≡ƒöì Full Gemini Analysis Result:');
    console.log(JSON.stringify(analysis, null, 2));

    if (!analysis || !analysis.skills || analysis.skills.length === 0) {
      console.log('Γ¥î No skills extracted from analysis');
      return res.status(400).json({ error: 'Could not extract skills from resume. Please try again.' });
    }

    console.log('Γ£à Analysis complete, skills found:', analysis.skills.length);
    console.log('≡ƒôï Projects found:', analysis.projects?.length || 0);
    console.log('≡ƒÆ╝ Experiences found:', analysis.experiences?.length || 0);
    console.log('≡ƒÄô Education:', analysis.education?.degree || 'Not found');
    console.log('≡ƒôà Total experience:', analysis.totalYearsExperience, 'years');
    
    // Delete existing skills for this user
    await Skill.deleteMany({ userId: req.user.userId });

    // Create skills from analysis
    const createdSkills = [];
    const skillNames = [];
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
      skillNames.push(skillData.name);
    }

    // Prepare projects for User model
    const projectsForUser = (analysis.projects || []).map(p => ({
      name: p.name || '',
      description: p.description || '',
      techStack: p.techStack || [],
      githubUrl: '',
      liveUrl: ''
    }));

    // Prepare experiences for User model
    const experiencesForUser = (analysis.experiences || []).map(exp => ({
      company: exp.company || '',
      role: exp.role || '',
      startDate: exp.startDate || '',
      endDate: exp.endDate || '',
      current: exp.current || false,
      description: exp.description || ''
    }));

    // Override education with deterministic extraction if present
    const deterministicEducation = extractEducation(resumeText);
    if (deterministicEducation.university || deterministicEducation.degree || deterministicEducation.major || deterministicEducation.year) {
      analysis.education = {
        degree: deterministicEducation.degree || analysis.education?.degree || '',
        university: deterministicEducation.university || analysis.education?.university || '',
        year: deterministicEducation.year || analysis.education?.year || 0,
        major: deterministicEducation.major || analysis.education?.major || ''
      };
    }

    // Update user with ALL extracted data
    await User.findByIdAndUpdate(req.user.userId, {
      resumeAnalyzed: true,
      skills: skillNames,
      projects: projectsForUser,
      experiences: experiencesForUser,
      education: analysis.education || { degree: '', university: '', year: 0, major: '' },
      yearsOfExperience: analysis.totalYearsExperience || 0,
      // NEW: Contact and profile information
      bio: analysis.bio || '',
      location: analysis.location || '',
      linkedinUrl: analysis.linkedinUrl || '',
      portfolioUrl: analysis.portfolioUrl || '',
      githubUsername: analysis.githubUsername || '',
      leetcodeUsername: analysis.leetcodeUsername || '',
      certifications: (analysis.certifications || []).map(cert => ({
        name: cert.name || '',
        issuer: cert.issuer || '',
        issueDate: cert.issueDate || '',
        expiryDate: cert.expiryDate || '',
        credentialId: cert.credentialId || '',
        credentialUrl: cert.credentialUrl || ''
      })),
      'onboarding.experienceLevel': analysis.totalYearsExperience >= 3 ? 'advanced' : 
                                     analysis.totalYearsExperience >= 1 ? 'intermediate' : 'beginner'
    });
    
    console.log('Γ£à User profile updated with extracted data');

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
        skillNames: skillNames,
        projects: projectsForUser,
        experiences: experiencesForUser,
        education: analysis.education,
        certifications: analysis.certifications || [],
        totalYearsExperience: analysis.totalYearsExperience,
        // Contact and profile information
        bio: analysis.bio || '',
        location: analysis.location || '',
        linkedinUrl: analysis.linkedinUrl || '',
        portfolioUrl: analysis.portfolioUrl || '',
        githubUsername: analysis.githubUsername || '',
        leetcodeUsername: analysis.leetcodeUsername || '',
        email: analysis.email || '',
        phone: analysis.phone || '',
        // Readiness metrics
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
