/**
 * Notification Context
 * Manages notification state and provides notification functionality
 */

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import * as Notifications from 'expo-notifications';
import { useApp } from './AppContext';
import {
  setupPushNotifications,
  getNotifications,
  getUnreadCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  clearBadgeCount,
  setBadgeCount,
  addNotificationReceivedListener,
  addNotificationResponseListener,
} from '../services/notificationService';

interface NotificationData {
  _id: string;
  type: string;
  title: string;
  body: string;
  data: any;
  read: boolean;
  createdAt: string;
}

interface NotificationContextType {
  notifications: NotificationData[];
  unreadCount: number;
  loading: boolean;
  pushToken: string | null;
  fetchNotifications: () => Promise<void>;
  refreshUnreadCount: () => Promise<void>;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotif: (notificationId: string) => Promise<void>;
  handleNotificationTap: (notification: any) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { currentUser: user } = useApp();
  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [pushToken, setPushToken] = useState<string | null>(null);

  // Setup push notifications when user logs in
  useEffect(() => {
    if (user) {
      initializePushNotifications();
    }
  }, [user]);

  // Setup notification listeners
  useEffect(() => {
    if (!user) return;

    // Listen for notifications received while app is in foreground
    const receivedListener = addNotificationReceivedListener((notification) => {
      console.log('📬 Notification received:', notification);
      refreshUnreadCount();
      fetchNotifications();
    });

    // Listen for notification taps
    const responseListener = addNotificationResponseListener((response) => {
      console.log('👆 Notification tapped:', response);
      const notificationData = response.notification.request.content.data;
      handleNotificationTap(notificationData);
    });

    return () => {
      receivedListener.remove();
      responseListener.remove();
    };
  }, [user]);

  /**
   * Initialize push notifications
   */
  const initializePushNotifications = async () => {
    try {
      const token = await setupPushNotifications();
      if (token) {
        setPushToken(token);
        console.log('✅ Push notifications initialized');
      }
    } catch (error) {
      console.error('❌ Failed to initialize push notifications:', error);
    }
  };

  /**
   * Fetch notifications from backend
   */
  const fetchNotifications = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);
      const result = await getNotifications(1, 50);
      setNotifications(result.notifications || []);
    } catch (error) {
      console.error('❌ Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  /**
   * Refresh unread count
   */
  const refreshUnreadCount = useCallback(async () => {
    if (!user) return;

    try {
      const count = await getUnreadCount();
      setUnreadCount(count);
      await setBadgeCount(count);
    } catch (error) {
      console.error('❌ Error refreshing unread count:', error);
    }
  }, [user]);

  /**
   * Mark notification as read
   */
  const markAsRead = useCallback(async (notificationId: string) => {
    try {
      const success = await markNotificationAsRead(notificationId);
      if (success) {
        setNotifications(prev =>
          prev.map(n =>
            n._id === notificationId ? { ...n, read: true } : n
          )
        );
        await refreshUnreadCount();
      }
    } catch (error) {
      console.error('❌ Error marking as read:', error);
    }
  }, [refreshUnreadCount]);

  /**
   * Mark all notifications as read
   */
  const markAllAsRead = useCallback(async () => {
    try {
      const success = await markAllNotificationsAsRead();
      if (success) {
        setNotifications(prev =>
          prev.map(n => ({ ...n, read: true }))
        );
        setUnreadCount(0);
        await clearBadgeCount();
      }
    } catch (error) {
      console.error('❌ Error marking all as read:', error);
    }
  }, []);

  /**
   * Delete notification
   */
  const deleteNotif = useCallback(async (notificationId: string) => {
    try {
      const success = await deleteNotification(notificationId);
      if (success) {
        setNotifications(prev =>
          prev.filter(n => n._id !== notificationId)
        );
        await refreshUnreadCount();
      }
    } catch (error) {
      console.error('❌ Error deleting notification:', error);
    }
  }, [refreshUnreadCount]);

  /**
   * Handle notification tap - navigate to relevant screen
   */
  const handleNotificationTap = useCallback((notificationData: any) => {
    // TODO: Implement navigation based on notification type
    console.log('Handle notification tap:', notificationData);

    // Example navigation logic:
    // if (notificationData.billId) {
    //   navigation.navigate('BillDetail', { billId: notificationData.billId });
    // } else if (notificationData.eventId) {
    //   navigation.navigate('EventDetail', { eventId: notificationData.eventId });
    // }
  }, []);

  // Fetch notifications and unread count on mount
  useEffect(() => {
    if (user) {
      fetchNotifications();
      refreshUnreadCount();
    }
  }, [user, fetchNotifications, refreshUnreadCount]);

  const value: NotificationContextType = {
    notifications,
    unreadCount,
    loading,
    pushToken,
    fetchNotifications,
    refreshUnreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotif,
    handleNotificationTap,
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
}
