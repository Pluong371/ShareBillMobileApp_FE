import { useCallback } from 'react';
import { Alert, Platform } from 'react-native';

export interface ErrorHandlerOptions {
  title?: string;
  showAlert?: boolean;
  onError?: (error: Error) => void;
}

export function useErrorHandler(options: ErrorHandlerOptions = {}) {
  const { title = 'Error', showAlert = true, onError } = options;

  const handleError = useCallback(
    (error: unknown) => {
      const errorMessage =
        error instanceof Error
          ? error.message
          : typeof error === 'string'
          ? error
          : 'An unexpected error occurred';

      console.error('Error:', error);

      if (onError) {
        onError(error instanceof Error ? error : new Error(errorMessage));
      }

      if (showAlert) {
        if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.alert === 'function') {
          window.alert(`${title}\n\n${errorMessage}`);
        } else {
          Alert.alert(title, errorMessage, [
            { text: 'OK', style: 'cancel' },
          ]);
        }
      }

      return errorMessage;
    },
    [title, showAlert, onError]
  );

  return { handleError };
}

