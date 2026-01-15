/**
 * Validation utilities for edge cases and data integrity
 */

// Date validation
export const isValidDate = (date: any): boolean => {
  if (!date) return false;
  const d = new Date(date);
  return d instanceof Date && !isNaN(d.getTime());
};

export const isFutureDate = (date: string | Date): boolean => {
  const d = new Date(date);
  return d.getTime() > Date.now();
};

export const isPastDate = (date: string | Date): boolean => {
  const d = new Date(date);
  return d.getTime() < Date.now();
};

export const isDateInRange = (date: string | Date, minDate?: Date, maxDate?: Date): boolean => {
  const d = new Date(date);
  const now = Date.now();
  
  if (minDate && d.getTime() < minDate.getTime()) return false;
  if (maxDate && d.getTime() > maxDate.getTime()) return false;
  
  return true;
};

// Prevent future dates for practice sessions, last practiced, etc.
export const sanitizeDate = (date: string | Date): Date => {
  const d = new Date(date);
  const now = new Date();
  
  // If date is in the future, use current date
  if (d.getTime() > now.getTime()) {
    console.warn('Future date detected, using current date:', date);
    return now;
  }
  
  return d;
};

// Number validation
export const isValidNumber = (value: any): boolean => {
  return typeof value === 'number' && !isNaN(value) && isFinite(value);
};

export const clampNumber = (value: number, min: number, max: number): number => {
  return Math.min(Math.max(value, min), max);
};

export const isPercentage = (value: number): boolean => {
  return isValidNumber(value) && value >= 0 && value <= 100;
};

export const sanitizePercentage = (value: number): number => {
  if (!isValidNumber(value)) return 0;
  return clampNumber(Math.round(value), 0, 100);
};

// Mastery, confidence, stability should be 0-100
export const sanitizeSkillMetric = (value: any): number => {
  const num = Number(value);
  if (!isValidNumber(num)) return 0;
  return sanitizePercentage(num);
};

// String validation
export const isValidString = (value: any, minLength = 1, maxLength = 1000): boolean => {
  return typeof value === 'string' && value.length >= minLength && value.length <= maxLength;
};

export const sanitizeString = (value: any, maxLength = 1000): string => {
  if (typeof value !== 'string') return '';
  return value.slice(0, maxLength).trim();
};

// Email validation
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Array validation
export const isValidArray = (value: any): boolean => {
  return Array.isArray(value);
};

export const sanitizeArray = <T>(value: any, defaultValue: T[] = []): T[] => {
  return Array.isArray(value) ? value : defaultValue;
};

// Object validation
export const isValidObject = (value: any): boolean => {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
};

// Practice session validation
export interface PracticeSessionData {
  skillId?: string;
  duration?: number;
  performance?: string;
  score?: number;
  timestamp?: string | Date;
}

export const validatePracticeSession = (data: PracticeSessionData): {
  isValid: boolean;
  errors: string[];
  sanitized: PracticeSessionData;
} => {
  const errors: string[] = [];
  const sanitized: PracticeSessionData = { ...data };

  // Validate skill ID
  if (!data.skillId || !isValidString(data.skillId)) {
    errors.push('Invalid skill ID');
  }

  // Validate duration (should be positive, max 8 hours)
  if (data.duration !== undefined) {
    const duration = Number(data.duration);
    if (!isValidNumber(duration) || duration < 0) {
      errors.push('Invalid duration');
      sanitized.duration = 0;
    } else if (duration > 480) {
      // Max 8 hours (480 minutes)
      errors.push('Duration exceeds maximum (8 hours)');
      sanitized.duration = 480;
    }
  }

  // Validate performance
  const validPerformances = ['excellent', 'good', 'average', 'poor'];
  if (data.performance && !validPerformances.includes(data.performance)) {
    errors.push('Invalid performance level');
    sanitized.performance = 'average';
  }

  // Validate score (0-100)
  if (data.score !== undefined) {
    sanitized.score = sanitizePercentage(Number(data.score));
  }

  // Validate timestamp (no future dates)
  if (data.timestamp) {
    if (!isValidDate(data.timestamp)) {
      errors.push('Invalid timestamp');
      sanitized.timestamp = new Date();
    } else if (isFutureDate(data.timestamp)) {
      errors.push('Timestamp cannot be in the future');
      sanitized.timestamp = new Date();
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    sanitized,
  };
};

// Skill data validation
export interface SkillData {
  name?: string;
  mastery?: number;
  confidence?: number;
  stability?: number;
  retention?: number;
  lastPracticed?: string | Date;
}

export const validateSkillData = (data: SkillData): {
  isValid: boolean;
  errors: string[];
  sanitized: SkillData;
} => {
  const errors: string[] = [];
  const sanitized: SkillData = { ...data };

  // Validate name
  if (!data.name || !isValidString(data.name, 1, 100)) {
    errors.push('Invalid skill name');
  } else {
    sanitized.name = sanitizeString(data.name, 100);
  }

  // Validate metrics (0-100)
  if (data.mastery !== undefined) {
    sanitized.mastery = sanitizeSkillMetric(data.mastery);
  }
  if (data.confidence !== undefined) {
    sanitized.confidence = sanitizeSkillMetric(data.confidence);
  }
  if (data.stability !== undefined) {
    sanitized.stability = sanitizeSkillMetric(data.stability);
  }
  if (data.retention !== undefined) {
    sanitized.retention = sanitizeSkillMetric(data.retention);
  }

  // Validate lastPracticed (no future dates)
  if (data.lastPracticed) {
    if (!isValidDate(data.lastPracticed)) {
      errors.push('Invalid lastPracticed date');
      sanitized.lastPracticed = undefined;
    } else if (isFutureDate(data.lastPracticed)) {
      errors.push('lastPracticed cannot be in the future');
      sanitized.lastPracticed = sanitizeDate(data.lastPracticed);
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    sanitized,
  };
};

// API response validation
export const isSuccessResponse = (response: any): boolean => {
  return isValidObject(response) && response.success === true;
};

export const hasValidData = (response: any, requiredFields: string[] = []): boolean => {
  if (!isValidObject(response)) return false;
  
  for (const field of requiredFields) {
    if (!(field in response)) return false;
  }
  
  return true;
};

// Safe JSON parsing
export const safeJSONParse = <T>(json: string, defaultValue: T): T => {
  try {
    return JSON.parse(json);
  } catch (error) {
    console.warn('JSON parse error:', error);
    return defaultValue;
  }
};

// Safe localStorage operations
export const safeLocalStorageGet = <T>(key: string, defaultValue: T): T => {
  try {
    const item = localStorage.getItem(key);
    if (!item) return defaultValue;
    return JSON.parse(item);
  } catch (error) {
    console.warn('localStorage get error:', error);
    return defaultValue;
  }
};

export const safeLocalStorageSet = (key: string, value: any): boolean => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn('localStorage set error:', error);
    return false;
  }
};
