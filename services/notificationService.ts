/**
 * Notification Service
 * Handles push notification registration and management
 */

import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { Platform } from "react-native";
import api from "./api";

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/**
 * Request notification permissions
 */
export async function requestNotificationPermissions(): Promise<boolean> {
  try {
    // Skip on web platform - notifications not supported
    if (Platform.OS === "web") {
      if (__DEV__) {
        console.log("⚠️ Push notifications not supported on web platform");
      }
      return false;
    }

    if (!Device.isDevice) {
      if (__DEV__) {
        console.log("⚠️ Push notifications only work on physical devices");
      }
      return false;
    }

    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      if (__DEV__) {
        console.log("❌ Notification permission denied");
      }
      return false;
    }

    if (__DEV__) {
      console.log("✅ Notification permission granted");
    }
    return true;
  } catch (error) {
    if (__DEV__) {
      console.error("❌ Error requesting notification permissions:", error);
    }
    return false;
  }
}

/**
 * Get Expo push token
 */
export async function getExpoPushToken(): Promise<string | null> {
  try {
    // Skip on web platform
    if (Platform.OS === "web") {
      if (__DEV__) {
        console.log("⚠️ Push notifications not supported on web platform");
      }
      return null;
    }

    if (!Device.isDevice) {
      if (__DEV__) {
        console.log("⚠️ Must use physical device for push notifications");
      }
      return null;
    }

    // Check if running in Expo Go (push notifications not supported in Expo Go SDK 53+)
    // Expo Go doesn't have EAS project ID configured
    const projectId = Constants.expoConfig?.extra?.eas?.projectId;

    if (!projectId) {
      if (__DEV__) {
        console.log(
          "⚠️ EAS projectId not configured. Push notifications require a development build or production build with EAS configured."
        );
        console.log(
          "⚠️ Note: Push notifications are not available in Expo Go (SDK 53+). Use a development build instead."
        );
      }
      return null;
    }

    // Validate projectId is a valid UUID format
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(projectId)) {
      if (__DEV__) {
        console.error("❌ Invalid projectId format. Expected UUID format.");
      }
      return null;
    }

    const token = await Notifications.getExpoPushTokenAsync({
      projectId: projectId,
    });

    if (__DEV__) {
      console.log("📱 Expo push token:", token.data);
    }
    return token.data;
  } catch (error: any) {
    // Handle specific Expo Go error
    if (
      error?.message?.includes("Expo Go") ||
      error?.message?.includes("SDK 53")
    ) {
      if (__DEV__) {
        console.log(
          "⚠️ Push notifications not available in Expo Go. Use a development build instead."
        );
      }
      return null;
    }

    // Handle invalid projectId error
    if (
      error?.message?.includes("Invalid uuid") ||
      error?.message?.includes("VALIDATION_ERROR")
    ) {
      if (__DEV__) {
        console.log(
          "⚠️ Invalid projectId. Push notifications require a valid EAS projectId. Use a development build or configure EAS."
        );
      }
      return null;
    }

    if (__DEV__) {
      console.error("❌ Error getting push token:", error?.message || error);
    }
    return null;
  }
}

/**
 * Register device token with backend
 */
export async function registerDeviceToken(token: string): Promise<boolean> {
  try {
    const deviceInfo = {
      token,
      platform: Platform.OS,
      deviceName: Device.deviceName || "Unknown",
      deviceModel: Device.modelName || "Unknown",
    };

    const response = await api.post(
      "/notifications/register-token",
      deviceInfo
    );

    if (response.data.success) {
      console.log("✅ Device token registered with backend");
      return true;
    }

    return false;
  } catch (error) {
    console.error("❌ Error registering device token:", error);
    return false;
  }
}

/**
 * Unregister device token
 */
export async function unregisterDeviceToken(token: string): Promise<boolean> {
  try {
    const response = await api.delete("/notifications/unregister-token", {
      data: { token },
    });

    if (response.data.success) {
      console.log("✅ Device token unregistered");
      return true;
    }

    return false;
  } catch (error) {
    console.error("❌ Error unregistering device token:", error);
    return false;
  }
}

/**
 * Setup push notifications
 * Call this on app startup after user logs in
 */
export async function setupPushNotifications(): Promise<string | null> {
  try {
    // Request permissions
    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) {
      return null;
    }

    // Get push token
    const pushToken = await getExpoPushToken();
    if (!pushToken) {
      return null;
    }

    // Register with backend
    await registerDeviceToken(pushToken);

    return pushToken;
  } catch (error) {
    console.error("❌ Error setting up push notifications:", error);
    return null;
  }
}

/**
 * Add notification received listener
 */
export function addNotificationReceivedListener(
  callback: (notification: Notifications.Notification) => void
) {
  return Notifications.addNotificationReceivedListener(callback);
}

/**
 * Add notification response listener (when user taps notification)
 */
export function addNotificationResponseListener(
  callback: (response: Notifications.NotificationResponse) => void
) {
  return Notifications.addNotificationResponseReceivedListener(callback);
}

/**
 * Get all notifications from backend
 */
export async function getNotifications(page = 1, limit = 20) {
  try {
    const response = await api.get("/notifications", {
      params: { page, limit },
    });

    // Backend returns { success: true, notifications: [...], pagination: {...} }
    // api.get() already returns response.data, so response is the unwrapped data
    return response.notifications || [];
  } catch (error) {
    console.error("❌ Error fetching notifications:", error);
    throw error;
  }
}

/**
 * Get unread notification count
 */
export async function getUnreadCount(): Promise<number> {
  try {
    const response = await api.get("/notifications/unread");
    // Backend returns { success: true, unreadCount: number }
    // api.get() already returns response.data, so response is the unwrapped data
    return response.unreadCount || 0;
  } catch (error) {
    console.error("❌ Error fetching unread count:", error);
    return 0;
  }
}

/**
 * Mark notification as read
 */
export async function markNotificationAsRead(notificationId: string) {
  try {
    const response = await api.patch(`/notifications/${notificationId}/read`);
    // Backend returns { success: true, ... }
    // api.patch() already returns response.data, so response is the unwrapped data
    return response.success || false;
  } catch (error) {
    console.error("❌ Error marking notification as read:", error);
    return false;
  }
}

/**
 * Mark all notifications as read
 */
export async function markAllNotificationsAsRead() {
  try {
    const response = await api.patch("/notifications/read-all");
    // Backend returns { success: true, ... }
    // api.patch() already returns response.data, so response is the unwrapped data
    return response.success || false;
  } catch (error) {
    console.error("❌ Error marking all as read:", error);
    return false;
  }
}

/**
 * Delete notification
 */
export async function deleteNotification(notificationId: string) {
  try {
    const response = await api.delete(`/notifications/${notificationId}`);
    // Backend returns { success: true, ... }
    // api.delete() already returns response.data, so response is the unwrapped data
    return response.success || false;
  } catch (error) {
    console.error("❌ Error deleting notification:", error);
    return false;
  }
}

/**
 * Clear badge count
 */
export async function clearBadgeCount() {
  try {
    await Notifications.setBadgeCountAsync(0);
  } catch (error) {
    console.error("❌ Error clearing badge:", error);
  }
}

/**
 * Set badge count
 */
export async function setBadgeCount(count: number) {
  try {
    await Notifications.setBadgeCountAsync(count);
  } catch (error) {
    console.error("❌ Error setting badge:", error);
  }
}
