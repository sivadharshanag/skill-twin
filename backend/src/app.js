import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import skillRoutes from './routes/skill.routes.js';
import roadmapRoutes from './routes/roadmap.routes.js';
import simulationRoutes from './routes/simulation.routes.js';
import aiRoutes from './routes/ai.routes.js';
import jobRoutes from './routes/job.routes.js';
import applicationRoutes from './routes/application.routes.js';
import recruiterRoutes from './routes/recruiter.routes.js';
import resumeRoutes from './routes/resume.routes.js';
import onboardingRoutes from './routes/onboarding.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import practiceRoutes from './routes/practice.routes.js';
import learningRoutes from './routes/learning.routes.js';
import integrationRoutes from './routes/integration.routes.js';
import cognitiveRoutes from './routes/cognitive.routes.js';
import codeMirrorRoutes from './routes/codeMirror.routes.js';
import pressureRoutes from './routes/pressure.routes.js';
import interviewRoutes from './routes/interview.routes.js';
import courseRoutes from './routes/course.routes.js';
import quizRoutes from './routes/quiz.routes.js';
import skillQuizRoutes from './routes/skillQuiz.routes.js';
import placementRoutes from './routes/placement.routes.js';
import analyticsRoutes from './routes/analytics.routes.js';
import aiContextRoutes from './routes/aiContext.routes.js';
import notesRoutes from './routes/notes.routes.js';
import resumeTemplatesRoutes from './routes/resumeTemplates.routes.js';
import regulationRoutes from './routes/regulation.routes.js';
import recruiterInterviewRoutes from './routes/recruiterInterview.routes.js';
import talentPoolRoutes from './routes/talentPool.routes.js';
import adminRoutes from './routes/admin.routes.js';

dotenv.config();

export default function createApp() {
  const app = express();

  // Security Middleware
  app.use(helmet());
  app.use(mongoSanitize());

  // CORS configuration
  const allowedOrigins = process.env.NODE_ENV === 'production'
    ? (process.env.FRONTEND_URL || '').split(',').filter(Boolean)
    : ['http://localhost:8080', 'http://localhost:8081', 'http://localhost:5173'];

  app.use(cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(null, true); // Allow all in serverless for now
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
  app.use('/api/admin', adminRoutes);

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'SkillTwin API is running (Vercel)' });
  });

  // Cron endpoints
  app.get('/api/cron/skill-decay', async (req, res) => {
    try {
      if (req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
      
      const { applySkillDecay } = await import('./jobs/skillDecay.js');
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
      
      res.json({ success: true, message: 'Daily reminders sent' });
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

  return app;
}
