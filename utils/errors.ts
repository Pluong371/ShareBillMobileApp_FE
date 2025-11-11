/**
 * User-friendly error messages utility
 * Converts technical error messages to user-friendly ones
 */

export interface UserFriendlyError {
  title: string;
  message: string;
  action?: string;
}

/**
 * Convert technical error to user-friendly message
 * @param error - The error object
 * @returns User-friendly error object
 */
export function getUserFriendlyError(error: any): UserFriendlyError {
  // Network errors
  if (error.message === 'Network Error' || !error.response) {
    return {
      title: 'Connection Problem',
      message: 'Please check your internet connection and try again.',
      action: 'Retry',
    };
  }

  const status = error.response?.status;
  const serverMessage = error.response?.data?.message || error.response?.data?.error;

  // HTTP status-based errors
  switch (status) {
    case 400:
      return {
        title: 'Invalid Request',
        message: serverMessage || 'Please check your input and try again.',
        action: 'OK',
      };

    case 401:
      return {
        title: 'Session Expired',
        message: 'Please log in again to continue.',
        action: 'Login',
      };

    case 403:
      return {
        title: 'Access Denied',
        message: "You don't have permission to perform this action.",
        action: 'OK',
      };

    case 404:
      return {
        title: 'Not Found',
        message: 'The requested item could not be found. It may have been deleted.',
        action: 'Go Back',
      };

    case 409:
      return {
        title: 'Conflict',
        message: serverMessage || 'This action conflicts with existing data.',
        action: 'OK',
      };

    case 413:
      return {
        title: 'File Too Large',
        message: 'The uploaded file is too large. Please choose a smaller file.',
        action: 'OK',
      };

    case 422:
      return {
        title: 'Validation Error',
        message: serverMessage || 'Please check your input and try again.',
        action: 'OK',
      };

    case 429:
      return {
        title: 'Too Many Requests',
        message: 'Please wait a moment before trying again.',
        action: 'OK',
      };

    case 500:
    case 502:
    case 503:
      return {
        title: 'Server Error',
        message: "We're having technical difficulties. Please try again in a few moments.",
        action: 'Retry',
      };

    case 504:
      return {
        title: 'Request Timeout',
        message: 'The request took too long. Please check your connection and try again.',
        action: 'Retry',
      };

    default:
      // Try to use server message if available
      if (serverMessage) {
        return {
          title: 'Error',
          message: serverMessage,
          action: 'OK',
        };
      }

      // Generic error
      return {
        title: 'Something Went Wrong',
        message: 'An unexpected error occurred. Please try again.',
        action: 'OK',
      };
  }
}

/**
 * Format error message for specific operations
 */
export const ErrorMessages = {
  // Bill operations
  createBill: (error: any): UserFriendlyError => {
    const base = getUserFriendlyError(error);
    return {
      ...base,
      title: 'Failed to Create Bill',
      message: base.message || 'Could not create the bill. Please try again.',
    };
  },

  updateBill: (error: any): UserFriendlyError => {
    const base = getUserFriendlyError(error);
    return {
      ...base,
      title: 'Failed to Update Bill',
      message: base.message || 'Could not update the bill. Please try again.',
    };
  },

  deleteBill: (error: any): UserFriendlyError => {
    const base = getUserFriendlyError(error);
    return {
      ...base,
      title: 'Failed to Delete Bill',
      message: base.message || 'Could not delete the bill. Please try again.',
    };
  },

  markAsPaid: (error: any): UserFriendlyError => {
    const base = getUserFriendlyError(error);
    return {
      ...base,
      title: 'Payment Failed',
      message: base.message || 'Could not mark the bill as paid. Please try again.',
    };
  },

  // Event operations
  createEvent: (error: any): UserFriendlyError => {
    const base = getUserFriendlyError(error);
    return {
      ...base,
      title: 'Failed to Create Event',
      message: base.message || 'Could not create the event. Please try again.',
    };
  },

  updateEvent: (error: any): UserFriendlyError => {
    const base = getUserFriendlyError(error);
    return {
      ...base,
      title: 'Failed to Update Event',
      message: base.message || 'Could not update the event. Please try again.',
    };
  },

  deleteEvent: (error: any): UserFriendlyError => {
    const base = getUserFriendlyError(error);
    return {
      ...base,
      title: 'Failed to Delete Event',
      message: base.message || 'Could not delete the event. Please try again.',
    };
  },

  // Upload operations
  uploadImage: (error: any): UserFriendlyError => {
    const base = getUserFriendlyError(error);
    return {
      ...base,
      title: 'Upload Failed',
      message: base.message || 'Could not upload the image. Please try again with a smaller file.',
    };
  },

  // Fetch operations
  fetchBills: (error: any): UserFriendlyError => {
    const base = getUserFriendlyError(error);
    return {
      ...base,
      title: 'Failed to Load Bills',
      message: base.message || 'Could not load your bills. Please check your connection and try again.',
    };
  },

  fetchEvents: (error: any): UserFriendlyError => {
    const base = getUserFriendlyError(error);
    return {
      ...base,
      title: 'Failed to Load Events',
      message: base.message || 'Could not load your events. Please check your connection and try again.',
    };
  },

  // Auth operations
  login: (error: any): UserFriendlyError => {
    const base = getUserFriendlyError(error);
    if (error.response?.status === 401) {
      return {
        title: 'Login Failed',
        message: 'Invalid email or password. Please try again.',
        action: 'OK',
      };
    }
    return {
      ...base,
      title: 'Login Failed',
      message: base.message || 'Could not log in. Please try again.',
    };
  },

  register: (error: any): UserFriendlyError => {
    const base = getUserFriendlyError(error);
    if (error.response?.status === 409) {
      return {
        title: 'Registration Failed',
        message: 'This email is already registered. Please use a different email or try logging in.',
        action: 'OK',
      };
    }
    return {
      ...base,
      title: 'Registration Failed',
      message: base.message || 'Could not create your account. Please try again.',
    };
  },
};
