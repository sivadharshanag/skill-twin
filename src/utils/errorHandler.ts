/**
 * Centralized error handling utilities
 */

export interface AppError {
  message: string;
  code?: string;
  statusCode?: number;
  details?: any;
  timestamp: string;
}

// Error types
export enum ErrorType {
  NETWORK = 'NETWORK_ERROR',
  AUTH = 'AUTH_ERROR',
  VALIDATION = 'VALIDATION_ERROR',
  NOT_FOUND = 'NOT_FOUND',
  SERVER = 'SERVER_ERROR',
  UNKNOWN = 'UNKNOWN_ERROR',
}

// Create standardized error
export const createError = (
  message: string,
  type: ErrorType = ErrorType.UNKNOWN,
  details?: any
): AppError => {
  return {
    message,
    code: type,
    details,
    timestamp: new Date().toISOString(),
  };
};

// Handle API errors
export const handleApiError = (error: any): AppError => {
  // Network error
  if (!navigator.onLine) {
    return createError(
      'No internet connection. Please check your network.',
      ErrorType.NETWORK
    );
  }

  // Fetch error
  if (error instanceof TypeError && error.message.includes('fetch')) {
    return createError(
      'Unable to connect to server. Please try again later.',
      ErrorType.NETWORK,
      error
    );
  }

  // HTTP error
  if (error.response) {
    const status = error.response.status;
    
    if (status === 401) {
      return createError(
        'Session expired. Please login again.',
        ErrorType.AUTH,
        { statusCode: 401 }
      );
    }
    
    if (status === 403) {
      return createError(
        'You do not have permission to perform this action.',
        ErrorType.AUTH,
        { statusCode: 403 }
      );
    }
    
    if (status === 404) {
      return createError(
        'The requested resource was not found.',
        ErrorType.NOT_FOUND,
        { statusCode: 404 }
      );
    }
    
    if (status >= 500) {
      return createError(
        'Server error. Our team has been notified.',
        ErrorType.SERVER,
        { statusCode: status }
      );
    }
  }

  // Error with message
  if (error.message) {
    return createError(error.message, ErrorType.UNKNOWN, error);
  }

  // Unknown error
  return createError(
    'An unexpected error occurred. Please try again.',
    ErrorType.UNKNOWN,
    error
  );
};

// User-friendly error messages
export const getUserFriendlyMessage = (error: AppError): string => {
  switch (error.code) {
    case ErrorType.NETWORK:
      return 'Connection issue. Please check your internet and try again.';
    
    case ErrorType.AUTH:
      return 'Authentication failed. Please login again.';
    
    case ErrorType.VALIDATION:
      return 'Invalid data. Please check your input and try again.';
    
    case ErrorType.NOT_FOUND:
      return 'Resource not found. It may have been removed.';
    
    case ErrorType.SERVER:
      return 'Server error. Please try again in a few moments.';
    
    default:
      return error.message || 'Something went wrong. Please try again.';
  }
};

// Log error (console in dev, service in prod)
export const logError = (error: AppError, context?: string) => {
  const errorLog = {
    ...error,
    context,
    userAgent: navigator.userAgent,
    url: window.location.href,
  };

  if (process.env.NODE_ENV === 'development') {
    console.error('Error:', errorLog);
  } else {
    // TODO: Send to error tracking service (Sentry, LogRocket, etc.)
    console.error('Production error:', errorLog);
  }
};

// Retry logic for failed requests
export const retryAsync = async <T>(
  fn: () => Promise<T>,
  retries = 3,
  delay = 1000
): Promise<T> => {
  try {
    return await fn();
  } catch (error) {
    if (retries <= 0) {
      throw error;
    }
    
    console.log(`Retrying... ${retries} attempts left`);
    await new Promise(resolve => setTimeout(resolve, delay));
    return retryAsync(fn, retries - 1, delay * 2);
  }
};

// Safe async wrapper
export const safeAsync = async <T>(
  fn: () => Promise<T>,
  fallback: T
): Promise<T> => {
  try {
    return await fn();
  } catch (error) {
    console.warn('Async operation failed, using fallback:', error);
    return fallback;
  }
};
