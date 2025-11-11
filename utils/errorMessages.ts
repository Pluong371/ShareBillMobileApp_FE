/**
 * Error Messages Utility
 * Provides user-friendly error messages based on error types
 */

export interface ErrorDetails {
  title: string;
  message: string;
  suggestion?: string;
}

/**
 * Get user-friendly error message from error object
 * @param error - Error object
 * @param context - Context where error occurred (e.g., 'upload', 'network')
 * @returns ErrorDetails object
 */
export function getErrorMessage(error: any, context?: string): ErrorDetails {
  const errorMessage = error?.message || error?.toString() || '';
  const errorStatus = error?.response?.status;
  const errorData = error?.response?.data?.error;

  // Network errors
  if (errorMessage.includes('network') || errorMessage.includes('Network')) {
    return {
      title: 'Network Error',
      message: 'Unable to connect to the server. Please check your internet connection.',
      suggestion: 'Try again when you have a stable connection.',
    };
  }

  // Timeout errors
  if (errorMessage.includes('timeout') || errorMessage.includes('ETIMEDOUT')) {
    return {
      title: 'Request Timeout',
      message: 'The request took too long to complete.',
      suggestion: 'Please try again. If the problem persists, check your internet connection.',
    };
  }

  // Authorization errors
  if (errorStatus === 401 || errorMessage.includes('Unauthorized')) {
    return {
      title: 'Session Expired',
      message: 'Your session has expired. Please log in again.',
      suggestion: 'You will be redirected to the login screen.',
    };
  }

  // Forbidden errors
  if (errorStatus === 403) {
    return {
      title: 'Access Denied',
      message: "You don't have permission to perform this action.",
      suggestion: 'Contact the event organizer if you believe this is an error.',
    };
  }

  // Not found errors
  if (errorStatus === 404) {
    return {
      title: 'Not Found',
      message: 'The requested resource could not be found.',
      suggestion: 'It may have been deleted or moved.',
    };
  }

  // Server errors
  if (errorStatus >= 500) {
    return {
      title: 'Server Error',
      message: 'Something went wrong on our end.',
      suggestion: 'Please try again later. We apologize for the inconvenience.',
    };
  }

  // Context-specific errors
  if (context === 'upload') {
    return getUploadErrorMessage(error);
  }

  if (context === 'camera') {
    return getCameraErrorMessage(error);
  }

  if (context === 'parse') {
    return {
      title: 'Data Error',
      message: 'Failed to process the data.',
      suggestion: 'The data may be corrupted. Please try again.',
    };
  }

  // Use server error message if available
  if (errorData) {
    return {
      title: 'Error',
      message: errorData,
      suggestion: 'Please try again or contact support if the problem persists.',
    };
  }

  // Generic error
  return {
    title: 'Error',
    message: errorMessage || 'An unexpected error occurred.',
    suggestion: 'Please try again.',
  };
}

/**
 * Get upload-specific error message
 */
function getUploadErrorMessage(error: any): ErrorDetails {
  const errorMessage = error?.message || '';

  if (errorMessage.includes('size') || errorMessage.includes('large')) {
    return {
      title: 'File Too Large',
      message: 'The selected file is too large.',
      suggestion: 'Please choose a file smaller than 5MB.',
    };
  }

  if (errorMessage.includes('type') || errorMessage.includes('format')) {
    return {
      title: 'Invalid File Type',
      message: 'The selected file type is not supported.',
      suggestion: 'Please choose a JPEG, PNG, or WebP image.',
    };
  }

  if (errorMessage.includes('permission')) {
    return {
      title: 'Storage Permission Required',
      message: 'ShareBill needs permission to access your photos.',
      suggestion: 'Please enable storage access in Settings.',
    };
  }

  return {
    title: 'Upload Failed',
    message: 'Failed to upload the file.',
    suggestion: 'Please check your connection and try again.',
  };
}

/**
 * Get camera/gallery-specific error message
 */
function getCameraErrorMessage(error: any): ErrorDetails {
  const errorMessage = error?.message || '';

  if (errorMessage.includes('permission') || errorMessage.includes('denied')) {
    return {
      title: 'Camera Permission Required',
      message: 'ShareBill needs permission to access your camera.',
      suggestion: 'Please enable camera access in Settings.',
    };
  }

  if (errorMessage.includes('cancelled') || errorMessage.includes('canceled')) {
    return {
      title: 'Cancelled',
      message: 'Photo selection was cancelled.',
      suggestion: '',
    };
  }

  return {
    title: 'Camera Error',
    message: 'Failed to take photo.',
    suggestion: 'Please try again or choose from gallery instead.',
  };
}

/**
 * Format error for console logging
 * @param error - Error object
 * @param context - Error context
 * @returns Formatted error string
 */
export function formatErrorForLogging(error: any, context?: string): string {
  const details = getErrorMessage(error, context);
  return `[${context || 'Error'}] ${details.title}: ${details.message}${
    details.suggestion ? ` - ${details.suggestion}` : ''
  }`;
}

/**
 * Check if error is a network error
 */
export function isNetworkError(error: any): boolean {
  const message = error?.message || '';
  return (
    message.includes('network') ||
    message.includes('Network') ||
    message.includes('ETIMEDOUT') ||
    message.includes('ECONNREFUSED')
  );
}

/**
 * Check if error requires re-authentication
 */
export function requiresReauth(error: any): boolean {
  const status = error?.response?.status;
  const message = error?.message || '';
  return status === 401 || message.includes('Unauthorized') || message.includes('token');
}
