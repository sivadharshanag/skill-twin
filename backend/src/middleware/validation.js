import Joi from 'joi';

/**
 * Validation middleware factory
 * @param {Joi.Schema} schema - Joi validation schema
 * @param {string} property - Request property to validate ('body', 'query', 'params')
 */
export const validate = (schema, property = 'body') => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,
      stripUnknown: true
    });
    
    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));
      
      return res.status(400).json({
        error: 'Validation failed',
        details: errors
      });
    }
    
    // Replace request property with validated value
    req[property] = value;
    next();
  };
};

// ===== Authentication Schemas =====
export const registerSchema = Joi.object({
  name: Joi.string()
    .min(2)
    .max(100)
    .required()
    .messages({
      'string.min': 'Name must be at least 2 characters',
      'string.max': 'Name cannot exceed 100 characters',
      'any.required': 'Name is required'
    }),
  
  email: Joi.string()
    .email()
    .lowercase()
    .required()
    .messages({
      'string.email': 'Invalid email format',
      'any.required': 'Email is required'
    }),
  
  password: Joi.string()
    .min(6)
    .max(128)
    .required()
    .messages({
      'string.min': 'Password must be at least 6 characters',
      'string.max': 'Password cannot exceed 128 characters',
      'any.required': 'Password is required'
    }),
  
  role: Joi.string()
    .valid('student', 'recruiter')
    .default('student')
});

export const loginSchema = Joi.object({
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.email': 'Invalid email format',
      'any.required': 'Email is required'
    }),
  
  password: Joi.string()
    .required()
    .messages({
      'any.required': 'Password is required'
    })
});

// ===== Skill Schemas =====
export const createSkillSchema = Joi.object({
  name: Joi.string()
    .min(1)
    .max(50)
    .required()
    .messages({
      'string.max': 'Skill name cannot exceed 50 characters',
      'any.required': 'Skill name is required'
    }),
  
  category: Joi.string()
    .valid('frontend', 'backend', 'database', 'devops', 'softskills', 'algorithms', 
           'design', 'cloud', 'mobile', 'security', 'data', 'ml', 'ai', 'testing', 
           'tools', 'languages', 'frameworks', 'other')
    .default('other'),
  
  mastery: Joi.number()
    .min(0)
    .max(100)
    .default(0),
  
  stability: Joi.number()
    .min(0)
    .max(100)
    .default(0),
  
  confidence: Joi.number()
    .min(0)
    .max(100)
    .default(0),
  
  retention: Joi.number()
    .min(0)
    .max(100)
    .default(0)
});

export const practiceSkillSchema = Joi.object({
  activityType: Joi.string()
    .valid('quiz', 'project', 'tutorial', 'challenge')
    .default('quiz'),
  
  duration: Joi.number()
    .min(1)
    .max(480)
    .default(30)
    .messages({
      'number.min': 'Duration must be at least 1 minute',
      'number.max': 'Duration cannot exceed 8 hours (480 minutes)'
    }),
  
  performance: Joi.string()
    .valid('poor', 'average', 'good', 'excellent')
    .default('good')
});

// ===== Practice Schemas =====
export const startPracticeSchema = Joi.object({
  skillId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .messages({
      'string.pattern.base': 'Invalid skill ID format'
    }),
  
  skillName: Joi.string()
    .min(1)
    .max(50),
  
  mode: Joi.string()
    .valid('coding', 'quiz')
    .default('coding'),
  
  duration: Joi.number()
    .min(5)
    .max(120)
    .default(30)
}).or('skillId', 'skillName');

export const challengeSchema = Joi.object({
  skillName: Joi.string()
    .min(1)
    .max(50)
    .required(),
  
  difficulty: Joi.string()
    .valid('beginner', 'intermediate', 'advanced')
    .optional(),
  
  mode: Joi.string()
    .valid('coding', 'quiz')
    .default('coding')
});

export const submitAnswerSchema = Joi.object({
  skillName: Joi.string()
    .required(),
  
  challengeType: Joi.string()
    .valid('coding', 'quiz')
    .required(),
  
  userAnswer: Joi.alternatives()
    .try(Joi.string(), Joi.number())
    .required(),
  
  expectedAnswer: Joi.any()
    .optional(),
  
  challenge: Joi.object()
    .optional()
});

export const completePracticeSchema = Joi.object({
  skillName: Joi.string()
    .required(),
  
  duration: Joi.number()
    .min(1)
    .max(480)
    .required(),
  
  correctAnswers: Joi.number()
    .min(0)
    .required(),
  
  totalChallenges: Joi.number()
    .min(1)
    .required(),
  
  mode: Joi.string()
    .valid('coding', 'quiz')
    .default('coding'),
  
  sessionId: Joi.string()
    .optional()
});

// ===== Job Schemas =====
export const createJobSchema = Joi.object({
  recruiterId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'Invalid recruiter ID format'
    }),
  
  title: Joi.string()
    .min(5)
    .max(200)
    .required()
    .messages({
      'string.min': 'Job title must be at least 5 characters',
      'string.max': 'Job title cannot exceed 200 characters'
    }),
  
  company: Joi.string()
    .max(100)
    .optional(),
  
  location: Joi.string()
    .max(100)
    .required(),
  
  employmentType: Joi.string()
    .valid('full-time', 'part-time', 'contract', 'internship', 'remote')
    .required(),
  
  experienceLevel: Joi.string()
    .valid('entry', 'mid', 'senior', 'lead')
    .default('entry'),
  
  description: Joi.string()
    .min(50)
    .max(5000)
    .required()
    .messages({
      'string.min': 'Job description must be at least 50 characters',
      'string.max': 'Job description cannot exceed 5000 characters'
    }),
  
  requirements: Joi.string()
    .max(3000)
    .optional(),
  
  requiredSkills: Joi.array()
    .items(Joi.string().max(50))
    .min(1)
    .max(20)
    .required()
    .messages({
      'array.min': 'At least one required skill must be specified',
      'array.max': 'Cannot exceed 20 required skills'
    }),
  
  salary: Joi.object({
    min: Joi.number().min(0).optional(),
    max: Joi.number().min(0).optional(),
    currency: Joi.string().length(3).default('USD')
  }).optional()
});

// ===== Application Schemas =====
export const createApplicationSchema = Joi.object({
  applicantId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required(),
  
  jobId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required(),
  
  coverLetter: Joi.string()
    .max(2000)
    .optional()
    .messages({
      'string.max': 'Cover letter cannot exceed 2000 characters'
    }),
  
  applicantProfile: Joi.object({
    skills: Joi.array()
      .items(Joi.string())
      .optional()
  }).optional()
});

// ===== Onboarding Schemas =====
export const onboardingSchema = Joi.object({
  targetRole: Joi.string()
    .max(100)
    .required(),
  
  experienceLevel: Joi.string()
    .valid('beginner', 'intermediate', 'advanced')
    .required(),
  
  targetTimeline: Joi.string()
    .valid('3months', '6months', '1year')
    .default('6months'),
  
  hoursPerDay: Joi.number()
    .min(0.5)
    .max(12)
    .required()
    .messages({
      'number.min': 'Practice time must be at least 30 minutes per day',
      'number.max': 'Practice time cannot exceed 12 hours per day'
    }),
  
  availableDays: Joi.array()
    .items(Joi.string().valid('Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'))
    .min(1)
    .optional(),
  
  preferredTime: Joi.string()
    .valid('morning', 'afternoon', 'evening', 'night')
    .optional()
});

// ===== AI Chat Schemas =====
export const chatSchema = Joi.object({
  message: Joi.string()
    .min(1)
    .max(1000)
    .required()
    .messages({
      'string.max': 'Message cannot exceed 1000 characters',
      'any.required': 'Message is required'
    }),
  
  skills: Joi.array()
    .items(Joi.object())
    .optional(),
  
  readinessScore: Joi.number()
    .min(0)
    .max(100)
    .optional(),
  
  context: Joi.string()
    .max(500)
    .optional()
});

export default {
  validate,
  registerSchema,
  loginSchema,
  createSkillSchema,
  practiceSkillSchema,
  startPracticeSchema,
  challengeSchema,
  submitAnswerSchema,
  completePracticeSchema,
  createJobSchema,
  createApplicationSchema,
  onboardingSchema,
  chatSchema
};
