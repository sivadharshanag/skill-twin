import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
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
import emailRoutes from './routes/email.routes.js';
import { startAllEmailJobs } from './jobs/emailScheduler.js';
import { startSkillDecayJob } from './jobs/skillDecay.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Security Middleware
app.use(helmet());
app.use(mongoSanitize());

// Environment-aware CORS configuration
const allowedOrigins = process.env.NODE_ENV === 'production'
  ? (process.env.FRONTEND_URL || '').split(',')
  : ['http://localhost:8080', 'http://localhost:8081', 'http://localhost:8082', 'http://localhost:5173'];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate Limiting (completely disabled in development)
const isDevelopment = process.env.NODE_ENV !== 'production';

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => isDevelopment, // Skip rate limiting in development
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many authentication attempts, please try again after 15 minutes.',
  skipSuccessfulRequests: true,
  skip: () => isDevelopment, // Skip rate limiting in development
});

const verifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: 'Too many verification requests, please try again later.',
  skip: () => isDevelopment, // Skip rate limiting in development
});

const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 50,
  message: 'AI request limit exceeded. Please try again later.',
  skip: () => isDevelopment, // Skip rate limiting in development
});

// Apply rate limiters (will be skipped in development)
app.use('/api/', generalLimiter);
app.use('/api/auth/verify', verifyLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/ai/', aiLimiter);
app.use('/api/practice/challenge', aiLimiter);
app.use('/api/resume/analyze', aiLimiter);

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
app.use('/api/integrations', integrationRoutes);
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
app.use('/api/email', emailRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'SkillTwin API is running' });
});

// MongoDB Connection and Server Start
async function startServer() {
  try {
    // Connect to MongoDB first
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/skilltwin');
    console.log('✅ Connected to MongoDB');
    
    // Start server after successful DB connection
    const server = app.listen(PORT, () => {
      console.log(`🚀 SkillTwin Backend running on port ${PORT}`);
      console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🔒 Security: Helmet enabled, Rate limiting active`);
      
      // Start scheduled jobs
      console.log('⏰ Starting scheduled jobs...');
      // Temporarily disabled to debug login issue
      // startAllEmailJobs();
      // startSkillDecayJob();
      console.log('✅ All scheduled jobs disabled for debugging');
    });
    
    server.on('error', (error) => {
      console.error('❌ Server error:', error);
      process.exit(1);
    });
    
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Start the server
startServer().catch((error) => {
  console.error('❌ Startup failed:', error);
  process.exit(1);
});

// Error handling
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  mongoose.connection.close(false, () => {
    console.log('MongoDB connection closed');
    process.exit(0);
  });
});
