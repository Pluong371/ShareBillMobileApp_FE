import { Platform } from 'react-native';

/**
 * Check if running on web platform
 */
export const isWeb = Platform.OS === 'web';

/**
 * Check if window object exists and has specific method
 */
export function hasWindowMethod(methodName: string): boolean {
  return (
    isWeb &&
    typeof window !== 'undefined' &&
    typeof (window as any)[methodName] === 'function'
  );
}

/**
 * Safe window.alert wrapper
 */
export function safeWindowAlert(message: string): void {
  if (hasWindowMethod('alert')) {
    window.alert(message);
  }
}

/**
 * Safe window.confirm wrapper
 */
export function safeWindowConfirm(message: string): boolean {
  if (hasWindowMethod('confirm')) {
    return window.confirm(message);
  }
  return false;
}

/**
 * Safe window.addEventListener wrapper
 */
export function safeAddEventListener(
  event: string,
  handler: EventListener
): void {
  if (hasWindowMethod('addEventListener')) {
    window.addEventListener(event, handler);
  }
}

/**
 * Safe window.removeEventListener wrapper
 */
export function safeRemoveEventListener(
  event: string,
  handler: EventListener
): void {
  if (hasWindowMethod('removeEventListener')) {
    window.removeEventListener(event, handler);
  }
}

