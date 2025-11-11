import { Alert, Platform } from 'react-native';

export interface AlertButton {
  text: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
}

export function showAlert(
  title: string,
  message?: string,
  buttons?: AlertButton[]
): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const msg = message ? `${title}\n\n${message}` : title;
    if (buttons && buttons.length > 1 && typeof window.confirm === 'function') {
      const confirmed = window.confirm(msg);
      const confirmButton = buttons.find(
        (b) => b.text !== 'Cancel' && b.text !== 'Close'
      );
      if (confirmed && confirmButton?.onPress) {
        confirmButton.onPress();
      }
    } else if (typeof window.alert === 'function') {
      window.alert(msg);
    } else {
      // Fallback to React Native Alert if window.alert is not available
      if (buttons) {
        Alert.alert(title, message, buttons);
      } else {
        Alert.alert(title, message);
      }
    }
  } else {
    if (buttons) {
      Alert.alert(title, message, buttons);
    } else {
      Alert.alert(title, message);
    }
  }
}

export function showConfirmAlert(
  title: string,
  message: string,
  onConfirm: () => void,
  onCancel?: () => void
): void {
  showAlert(title, message, [
    {
      text: 'Cancel',
      style: 'cancel',
      onPress: onCancel,
    },
    {
      text: 'Confirm',
      onPress: onConfirm,
    },
  ]);
}

export function showDeleteConfirmAlert(
  title: string,
  message: string,
  onDelete: () => void
): void {
  showAlert(title, message, [
    {
      text: 'Cancel',
      style: 'cancel',
    },
    {
      text: 'Delete',
      style: 'destructive',
      onPress: onDelete,
    },
  ]);
}

