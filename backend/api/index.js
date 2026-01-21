import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import { connectDB } from '../src/config/db.serverless.js';
import authRoutes from '../src/routes/auth.routes.js';
import userRoutes from '../src/routes/user.routes.js';
import skillRoutes from '../src/routes/skill.routes.js';
import roadmapRoutes from '../src/routes/roadmap.routes.js';
import simulationRoutes from '../src/routes/simulation.routes.js';
import aiRoutes from '../src/routes/ai.routes.js';
import jobRoutes from '../src/routes/job.routes.js';
import applicationRoutes from '../src/routes/application.routes.js';
import recruiterRoutes from '../src/routes/recruiter.routes.js';
import resumeRoutes from '../src/routes/resume.routes.js';
import onboardingRoutes from '../src/routes/onboarding.routes.js';
import dashboardRoutes from '../src/routes/dashboard.routes.js';
import practiceRoutes from '../src/routes/practice.routes.js';
import learningRoutes from '../src/routes/learning.routes.js';
import integrationRoutes from '../src/routes/integration.routes.js';
import cognitiveRoutes from '../src/routes/cognitive.routes.js';
import codeMirrorRoutes from '../src/routes/codeMirror.routes.js';
import pressureRoutes from '../src/routes/pressure.routes.js';
import interviewRoutes from '../src/routes/interview.routes.js';
import courseRoutes from '../src/routes/course.routes.js';
import quizRoutes from '../src/routes/quiz.routes.js';
import skillQuizRoutes from '../src/routes/skillQuiz.routes.js';
import placementRoutes from '../src/routes/placement.routes.js';
import analyticsRoutes from '../src/routes/analytics.routes.js';
import aiContextRoutes from '../src/routes/aiContext.routes.js';
import notesRoutes from '../src/routes/notes.routes.js';
import resumeTemplatesRoutes from '../src/routes/resumeTemplates.routes.js';
import regulationRoutes from '../src/routes/regulation.routes.js';
import recruiterInterviewRoutes from '../src/routes/recruiterInterview.routes.js';
import talentPoolRoutes from '../src/routes/talentPool.routes.js';

dotenv.config();

const app = express();

// Security Middleware
app.use(helmet());
app.use(mongoSanitize());

// CORS configuration for production
const allowedOrigins = [
  process.env.FRONTEND_URL,
  'http://localhost:8080',
  'http://localhost:5173',
  'https://your-frontend.vercel.app' // Update this after deploying frontend
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate Limiting
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
});

const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 50,
});

app.use('/api/', generalLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/ai/', aiLimiter);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/skills', skillRoutes);
app.use('/api/roadmap', roadmapRoutes);
app.use('/api/simulations', simulationRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/recruiter', recruiterRoutes);
app.use('/api/resume', resumeRoutes);
app.use('/api/onboarding', onboardingRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/practice', practiceRoutes);
app.use('/api/learning', learningRoutes);
app.use('/api/integration', integrationRoutes);
app.use('/api/cognitive', cognitiveRoutes);
app.use('/api/code-mirror', codeMirrorRoutes);
app.use('/api/pressure', pressureRoutes);
app.use('/api/interview', interviewRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/skill-quiz', skillQuizRoutes);
app.use('/api/placement', placementRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/ai-context', aiContextRoutes);
app.use('/api/notes', notesRoutes);
app.use('/api/resume-templates', resumeTemplatesRoutes);
app.use('/api/regulation', regulationRoutes);
app.use('/api/recruiter-interviews', recruiterInterviewRoutes);
app.use('/api/talent-pool', talentPoolRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'SkillTwin API is running (Vercel)' });
});

// Cron endpoints for Vercel Cron
app.get('/api/cron/skill-decay', async (req, res) => {
  try {
    // Verify cron secret
    if (req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    const { applySkillDecay } = await import('../src/jobs/skillDecay.js');
    await applySkillDecay();
    res.json({ success: true, message: 'Skill decay applied' });
  } catch (error) {
    console.error('Cron error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/cron/daily-reminder', async (req, res) => {
  try {
    if (req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    // Add daily reminder logic here
    res.json({ success: true, message: 'Daily reminders sent' });
  } catch (error) {
    console.error('Cron error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/cron/weekly-report', async (req, res) => {
  try {
    if (req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    // Add weekly report logic here
    res.json({ success: true, message: 'Weekly reports sent' });
  } catch (error) {
    console.error('Cron error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production' 
      ? 'Internal server error' 
      : err.message
  });
});

// Serverless handler
export default async function handler(req, res) {
  // Connect to MongoDB
  await connectDB();
  
  // Handle request
  return app(req, res);
}
