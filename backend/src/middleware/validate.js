/**
 * Validation middleware for backend routes
 */

// Validate date fields (no future dates for practice sessions)
export const validateDates = (req, res, next) => {
  const dateFields = ['timestamp', 'lastPracticed', 'createdAt', 'date'];
  
  for (const field of dateFields) {
    if (req.body[field]) {
      const date = new Date(req.body[field]);
      
      // Check if valid date
      if (isNaN(date.getTime())) {
        return res.status(400).json({
          success: false,
          error: `Invalid ${field}: must be a valid date`,
        });
      }
      
      // Check if future date (for practice-related dates)
      if (date.getTime() > Date.now()) {
        console.warn(`Future ${field} detected, using current date`);
        req.body[field] = new Date(); // Sanitize to current date
      }
    }
  }
  
  next();
};

// Validate number ranges (mastery, confidence, stability should be 0-100)
export const validatePercentages = (req, res, next) => {
  const percentageFields = ['mastery', 'confidence', 'stability', 'retention', 'score', 'performance'];
  
  for (const field of percentageFields) {
    if (req.body[field] !== undefined) {
      const value = Number(req.body[field]);
      
      if (isNaN(value)) {
        return res.status(400).json({
          success: false,
          error: `Invalid ${field}: must be a number`,
        });
      }
      
      if (value < 0 || value > 100) {
        return res.status(400).json({
          success: false,
          error: `Invalid ${field}: must be between 0 and 100`,
        });
      }
      
      // Round to integer
      req.body[field] = Math.round(value);
    }
  }
  
  next();
};

// Validate duration (should be positive, max 8 hours = 480 minutes)
export const validateDuration = (req, res, next) => {
  if (req.body.duration !== undefined) {
    const duration = Number(req.body.duration);
    
    if (isNaN(duration)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid duration: must be a number',
      });
    }
    
    if (duration < 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid duration: must be positive',
      });
    }
    
    if (duration > 480) {
      console.warn(`Duration ${duration} exceeds maximum (480 minutes), clamping`);
      req.body.duration = 480;
    }
  }
  
  next();
};

// Validate required fields
export const validateRequired = (fields) => {
  return (req, res, next) => {
    const missing = [];
    
    for (const field of fields) {
      if (!req.body[field]) {
        missing.push(field);
      }
    }
    
    if (missing.length > 0) {
      return res.status(400).json({
        success: false,
        error: `Missing required fields: ${missing.join(', ')}`,
      });
    }
    
    next();
  };
};

// Sanitize string inputs (prevent XSS, limit length)
export const sanitizeStrings = (req, res, next) => {
  const sanitize = (obj) => {
    for (const key in obj) {
      if (typeof obj[key] === 'string') {
        // Trim whitespace
        obj[key] = obj[key].trim();
        
        // Limit length (max 10000 chars)
        if (obj[key].length > 10000) {
          obj[key] = obj[key].slice(0, 10000);
        }
        
        // Basic XSS prevention (strip script tags)
        obj[key] = obj[key].replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
      } else if (typeof obj[key] === 'object' && obj[key] !== null) {
        sanitize(obj[key]);
      }
    }
  };
  
  if (req.body) {
    sanitize(req.body);
  }
  
  next();
};

// Validate email format
export const validateEmail = (req, res, next) => {
  if (req.body.email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(req.body.email)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid email format',
      });
    }
  }
  
  next();
};

// Validate ObjectId format (MongoDB)
export const validateObjectId = (paramName = 'id') => {
  return (req, res, next) => {
    const id = req.params[paramName] || req.body[paramName];
    
    if (id) {
      // Simple ObjectId validation (24 hex characters)
      if (!/^[0-9a-fA-F]{24}$/.test(id)) {
        return res.status(400).json({
          success: false,
          error: `Invalid ${paramName}: must be a valid ID`,
        });
      }
    }
    
    next();
  };
};

// Combine all validation middleware
export const validatePracticeRequest = [
  sanitizeStrings,
  validateRequired(['skillId']),
  validateDates,
  validatePercentages,
  validateDuration,
];

export const validateSkillRequest = [
  sanitizeStrings,
  validateRequired(['name']),
  validatePercentages,
  validateDates,
];

export const validateUserUpdate = [
  sanitizeStrings,
  validateEmail,
  validateDates,
];
