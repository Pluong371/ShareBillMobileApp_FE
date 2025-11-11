  /**
   * Notifications Screen
   * Displays all notifications for the user
   */

  import React, { useEffect } from "react";
  import {
    View,
    Text,
    FlatList,
    TouchableOpacity,
    StyleSheet,
    RefreshControl,
    ActivityIndicator,
    Platform,
  } from "react-native";
  import { useRouter } from "expo-router";
  import {
    Bell,
    CheckCheck,
    Trash2,
    DollarSign,
    Calendar,
    Users,
  } from "lucide-react-native";
  import { useNotifications } from "../../contexts/NotificationContext";
  import { formatDistanceToNow } from "../../utils/dateUtils";
  import { LinearGradient } from "expo-linear-gradient";
  import Colors from "@/constants/colors";

  export default function NotificationsScreen() {
    const router = useRouter();
    const {
      notifications,
      unreadCount,
      loading,
      fetchNotifications,
      markAsRead,
      markAllAsRead,
      deleteNotif,
    } = useNotifications();

    useEffect(() => {
      fetchNotifications();
    }, []);

    const getNotificationIcon = (type: string) => {
      if (type.includes("bill")) {
        return <DollarSign size={24} color="#4F46E5" />;
      } else if (type.includes("event")) {
        return <Calendar size={24} color="#10B981" />;
      } else if (type.includes("member")) {
        return <Users size={24} color="#F59E0B" />;
      } else {
        return <Bell size={24} color="#6B7280" />;
      }
    };

    const handleNotificationPress = async (notification: any) => {
      // Mark as read
      if (!notification.read) {
        await markAsRead(notification._id);
      }

      // Navigate based on notification type and data
      try {
        const data = notification.data || {};

        switch (notification.type) {
          case "bill_created":
          case "bill_updated":
          case "payment_marked_paid":
          case "payment_reminder":
            if (data.billId && data.eventId) {
              router.push(`/(tabs)/(home)/event/${data.eventId}`);
            }
            break;

          case "event_invitation":
          case "member_added":
          case "event_updated":
            if (data.eventId) {
              router.push(`/(tabs)/(home)/event/${data.eventId}`);
            }
            break;

          case "settlement_available":
            if (data.eventId) {
              // Open event and show settlement modal
              router.push(
                `/(tabs)/(home)/event/${data.eventId}?showSettlement=true`
              );
            }
            break;

          default:
            console.log("Unknown notification type:", notification.type);
            console.log("Notification data:", data);
        }
      } catch (error) {
        console.error("Navigation error:", error);
      }
    };

    const renderNotification = ({ item }: { item: any }) => (
      <TouchableOpacity
        style={[styles.notificationCard, !item.read && styles.unreadCard]}
        onPress={() => handleNotificationPress(item)}
      >
        <View style={styles.iconContainer}>{getNotificationIcon(item.type)}</View>

        <View style={styles.content}>
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.body}>{item.body}</Text>
          <Text style={styles.time}>
            {formatDistanceToNow(new Date(item.createdAt))}
          </Text>
        </View>

        {!item.read && <View style={styles.unreadDot} />}

        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => deleteNotif(item._id)}
        >
          <Trash2 size={20} color="#EF4444" />
        </TouchableOpacity>
      </TouchableOpacity>
    );

    const renderHeader = () => (
      <LinearGradient
        colors={[Colors.light.cardGradientStart, Colors.light.background]}
        style={styles.header}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Notifications</Text>
            {unreadCount > 0 && (
              <Text style={styles.unreadText}>{unreadCount} unread</Text>
            )}
          </View>

          {unreadCount > 0 && (
            <TouchableOpacity
              style={styles.markAllButton}
              onPress={markAllAsRead}
            >
              <CheckCheck size={20} color="#4F46E5" />
              <Text style={styles.markAllText}>Mark all read</Text>
            </TouchableOpacity>
          )}
        </View>
      </LinearGradient>
    );

    const renderEmpty = () => (
      <View style={styles.emptyContainer}>
        <Bell size={64} color="#D1D5DB" />
        <Text style={styles.emptyTitle}>No notifications</Text>
        <Text style={styles.emptyText}>
          You're all caught up! We'll notify you when there's something new.
        </Text>
      </View>
    );

    if (loading && notifications.length === 0) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4F46E5" />
          <Text style={styles.loadingText}>Loading notifications...</Text>
        </View>
      );
    }

    return (
      <View style={styles.container}>
        <FlatList
          data={notifications}
          renderItem={renderNotification}
          keyExtractor={(item) => item._id}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={renderEmpty}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={fetchNotifications}
              tintColor="#4F46E5"
            />
          }
          contentContainerStyle={
            notifications.length === 0 && styles.emptyListContent
          }
        />
      </View>
    );
  }

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: Colors.light.background,
    },
    loadingContainer: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: "#F9FAFB",
    },
    loadingText: {
      marginTop: 16,
      fontSize: 16,
      color: "#6B7280",
    },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: "#E5E7EB",
      paddingTop: Platform.OS === "ios" ? 60 : 24,
      backgroundColor: "#",
    },
    headerTitle: {
      fontSize: 24,
      fontWeight: "bold",
      color: "#FFFFFF",
    },
    unreadText: {
      fontSize: 14,
      color: "#FFFFFF",
      marginTop: 4,
    },
    markAllButton: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "#EEF2FF",
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 8,
    },
    markAllText: {
      fontSize: 14,
      color: "#4F46E5",
      fontWeight: "600",
      marginLeft: 6,
    },
    notificationCard: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "#FFFFFF",
      padding: 16,
      marginHorizontal: 16,
      marginTop: 12,
      borderRadius: 12,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 1,
    },
    unreadCard: {
      backgroundColor: "#EEF2FF",
      borderLeftWidth: 4,
      borderLeftColor: "#4F46E5",
    },
    iconContainer: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: "#F3F4F6",
      justifyContent: "center",
      alignItems: "center",
      marginRight: 12,
    },
    content: {
      flex: 1,
    },
    title: {
      fontSize: 16,
      fontWeight: "600",
      color: "#111827",
      marginBottom: 4,
    },
    body: {
      fontSize: 14,
      color: "#6B7280",
      lineHeight: 20,
    },
    time: {
      fontSize: 12,
      color: "#9CA3AF",
      marginTop: 4,
    },
    unreadDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: "#4F46E5",
      marginLeft: 8,
    },
    deleteButton: {
      padding: 8,
      marginLeft: 8,
    },
    emptyListContent: {
      flexGrow: 1,
    },
    emptyContainer: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      paddingHorizontal: 32,
      paddingTop: 100,
    },
    emptyTitle: {
      fontSize: 20,
      fontWeight: "600",
      color: "#111827",
      marginTop: 16,
    },
    emptyText: {
      fontSize: 14,
      color: "#6B7280",
      textAlign: "center",
      marginTop: 8,
      lineHeight: 20,
    },
  });
