import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Animated,
  Platform,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import {
  Plus,
  Calendar,
  Users,
  MoreVertical,
  Edit2,
  Trash2,
} from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { formatCurrency, formatShortDate } from "@/utils/format";
import Colors from "@/constants/colors";
import { useRouter } from "expo-router";
import { Image } from "expo-image";
import { useRef, useEffect, useState, useCallback } from "react";
import { API_BASE_URL } from "@/services/api";
import { showDeleteConfirmAlert, showAlert } from "@/utils/alert";
import { useErrorHandler } from "@/hooks/useErrorHandler";
import Modal from "@/components/ui/Modal";

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { events, loadingEvents, fetchEvents, currentUser, deleteEvent } =
    useApp();
  const router = useRouter();
  const { handleError } = useErrorHandler();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const [refreshing, setRefreshing] = useState(false);
  const [showOptionsModal, setShowOptionsModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchEvents();
    } catch (error) {
      handleError(error);
    } finally {
      setRefreshing(false);
    }
  }, [fetchEvents, handleError]);

  const handleShowOptions = (event: any, e: any) => {
    e.stopPropagation();
    setSelectedEvent(event);

    if (Platform.OS === "web") {
      setShowOptionsModal(true);
    } else {
      Alert.alert("Event Options", `Manage "${event.name}"`, [
        {
          text: "Edit Event",
          onPress: () => router.push(`/(tabs)/(home)/event/edit/${event.id}`),
        },
        {
          text: "Delete Event",
          style: "destructive",
          onPress: () => handleDeleteEvent(event),
        },
        {
          text: "Cancel",
          style: "cancel",
        },
      ]);
    }
  };

  const handleEditEvent = () => {
    if (!selectedEvent) return;
    setShowOptionsModal(false);
    router.push(`/(tabs)/(home)/event/edit/${selectedEvent.id}`);
  };

  const handleDeleteEvent = async (event: any) => {
    if (!event) return;

    showDeleteConfirmAlert(
      "Delete Event",
      `Are you sure you want to delete "${event.name}"? All bills and data will be permanently removed.`,
      async () => {
            try {
              setDeleting(true);
              await deleteEvent(event.id);
              showAlert("Success", "Event deleted successfully");
              await fetchEvents();
            } catch (error: any) {
          handleError(error);
            } finally {
              setDeleting(false);
            }
      }
    );
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[Colors.light.cardGradientStart, Colors.light.background]}
        style={[styles.header, { paddingTop: insets.top }]}
      >
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.greeting}>Hello,</Text>
            <Text style={styles.userName}>{currentUser?.name || "User"}</Text>
          </View>
          <TouchableOpacity style={styles.avatar}>
            {currentUser?.avatar ? (
              <Image
                source={{ uri: currentUser.avatar }}
                style={styles.avatarImage}
                contentFit="cover"
              />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarText}>
                  {(currentUser?.name || "U").charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.light.tint}
            colors={[Colors.light.tint]}
          />
        }
      >
        <Animated.View
          style={[
            styles.sectionHeader,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <Text style={styles.sectionTitle}>Your Events</Text>
          <Text style={styles.sectionSubtitle}>
            {events.length} active {events.length === 1 ? "event" : "events"}
          </Text>
        </Animated.View>

        {loadingEvents && events.length === 0 ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.light.tint} />
            <Text style={styles.loadingText}>Loading events...</Text>
          </View>
        ) : events.length === 0 ? (
          <Animated.View
            style={[
              styles.emptyState,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <Calendar size={64} color={Colors.light.tabIconDefault} />
            <Text style={styles.emptyTitle}>No events yet</Text>
            <Text style={styles.emptySubtitle}>
              Create your first event to start splitting bills
            </Text>
          </Animated.View>
        ) : (
          <View style={styles.eventsGrid}>
            {events.map((event, index) => (
              <Animated.View
                key={event.id}
                style={{
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }],
                }}
              >
                <TouchableOpacity
                  style={styles.eventCard}
                  onPress={() =>
                    router.push(`/(tabs)/(home)/event/${event.id}`)
                  }
                  activeOpacity={0.7}
                >
                  {/* Creator Badge */}
                  {event.creatorId === currentUser?.id && (
                    <View style={styles.creatorBadge}>
                      <Text style={styles.creatorBadgeText}>Your Event</Text>
                    </View>
                  )}

                  {event.image && (
                    <Image
                      source={{
                        uri: event.image.startsWith("http")
                          ? event.image
                          : `${API_BASE_URL}${event.image}`,
                      }}
                      style={styles.eventImage}
                      contentFit="cover"
                    />
                  )}
                  <LinearGradient
                    colors={["transparent", "rgba(0,0,0,0.8)"]}
                    style={styles.eventGradient}
                  >
                    <View style={styles.eventContent}>
                      <View style={styles.eventHeader}>
                        <Text style={styles.eventName} numberOfLines={1}>
                          {event.name}
                        </Text>

                        {event.creatorId === currentUser?.id && (
                          <TouchableOpacity
                            style={styles.eventActionButtonImproved}
                            onPress={(e) => handleShowOptions(event, e)}
                            activeOpacity={0.7}
                            hitSlop={{
                              top: 10,
                              left: 10,
                              bottom: 10,
                              right: 10,
                            }}
                          >
                            <View style={styles.actionButtonInner}>
                              <MoreVertical
                                size={18}
                                color={Colors.light.tint}
                              />
                            </View>
                          </TouchableOpacity>
                        )}
                      </View>
                      <View style={styles.eventMeta}>
                        <View style={styles.eventMetaItem}>
                          <Calendar size={14} color="#fff" />
                          <Text style={styles.eventMetaText}>
                            {formatShortDate(event.date)}
                          </Text>
                        </View>
                        <View style={styles.eventMetaItem}>
                          <Users size={14} color="#fff" />
                          <Text style={styles.eventMetaText}>
                            {event.memberCount}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.eventAmount}>
                        {formatCurrency(event.totalAmount)}
                      </Text>
                    </View>
                  </LinearGradient>
                </TouchableOpacity>
              </Animated.View>
            ))}
          </View>
        )}
      </ScrollView>

      <TouchableOpacity
        style={[styles.fab, { bottom: insets.bottom + 20 }]}
        onPress={() => router.push("/(tabs)/(home)/create-event")}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={[
            Colors.light.cardGradientStart,
            Colors.light.cardGradientEnd,
          ]}
          style={styles.fabGradient}
        >
          <Plus size={28} color="#fff" />
        </LinearGradient>
      </TouchableOpacity>

      {/* Options Modal for Web */}
      <Modal
        visible={showOptionsModal}
        onClose={() => setShowOptionsModal(false)}
        title="Event Options"
      >
            <TouchableOpacity
              style={styles.modalOption}
              onPress={handleEditEvent}
            >
              <Edit2 size={20} color={Colors.light.tint} />
              <Text style={styles.modalOptionText}>Edit Event</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modalOption, styles.modalOptionDestructive]}
              onPress={() => {
                setShowOptionsModal(false);
                if (selectedEvent) {
                  setTimeout(() => handleDeleteEvent(selectedEvent), 300);
                }
              }}
              disabled={deleting}
            >
              {deleting ? (
                <ActivityIndicator size="small" color={Colors.light.error} />
              ) : (
                <Trash2 size={20} color={Colors.light.error} />
              )}
              <Text
                style={[
                  styles.modalOptionText,
                  styles.modalOptionTextDestructive,
                ]}
              >
                {deleting ? "Deleting..." : "Delete Event"}
              </Text>
            </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 16,
  },
  greeting: {
    fontSize: 16,
    color: "#fff",
    opacity: 0.9,
  },
  userName: {
    fontSize: 28,
    fontWeight: "700" as const,
    color: "#fff",
    marginTop: 4,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: "#fff",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  avatarPlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.light.accent,
  },
  avatarText: {
    fontSize: 20,
    fontWeight: "700" as const,
    color: "#fff",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  sectionHeader: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: "700" as const,
    color: Colors.light.text,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: Colors.light.textSecondary,
    marginTop: 4,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "600" as const,
    color: Colors.light.text,
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    color: Colors.light.textSecondary,
    marginTop: 8,
    textAlign: "center",
    paddingHorizontal: 40,
  },
  eventsGrid: {
    gap: 16,
  },
  eventCard: {
    position: "relative",
    height: 200,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: Colors.light.backgroundElevated,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
      },
      android: {
        elevation: 4,
      },
      web: {
        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.1)",
      },
    }),
  },
  creatorBadge: {
    position: "absolute",
    top: 12,
    left: 12,
    zIndex: 10,
    backgroundColor: Colors.light.tint,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    ...Platform.select({
      ios: {
        shadowColor: Colors.light.tint,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  creatorBadgeText: {
    fontSize: 11,
    fontWeight: "700" as const,
    color: "#fff",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  eventImage: {
    width: "100%",
    height: "100%",
    position: "absolute",
  },
  eventGradient: {
    flex: 1,
    justifyContent: "flex-end",
  },
  eventContent: {
    padding: 20,
  },
  eventHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
    gap: 12,
  },
  eventName: {
    flex: 1,
    fontSize: 24,
    fontWeight: "700" as const,
    color: "#fff",
  },
  eventMeta: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 12,
  },
  eventMetaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  eventMetaText: {
    fontSize: 13,
    color: "#fff",
    opacity: 0.9,
  },
  eventAmount: {
    fontSize: 20,
    fontWeight: "700" as const,
    color: Colors.light.accent,
  },
  loadingContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  loadingText: {
    fontSize: 14,
    color: Colors.light.textSecondary,
    marginTop: 12,
  },
  fab: {
    position: "absolute",
    right: 20,
    width: 64,
    height: 64,
    borderRadius: 32,
    overflow: "hidden",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
      web: {
        boxShadow: "0 4px 16px rgba(16, 185, 129, 0.4)",
      },
    }),
  },
  fabGradient: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  eventActionButton: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 3,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  eventActionButtonImproved: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: "center",
    alignItems: "flex-start",
    marginTop: -8,
    marginRight: -8,
  },
  actionButtonInner: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: Colors.light.tint + "30",
    ...Platform.select({
      ios: {
        shadowColor: Colors.light.tint,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  modalOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    marginBottom: 12,
    backgroundColor: Colors.light.backgroundElevated,
  },
  modalOptionDestructive: {
    backgroundColor: Colors.light.error + "15",
  },
  modalOptionCancel: {
    backgroundColor: Colors.light.background,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  modalOptionText: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: Colors.light.text,
    textAlign: "center",
  },
  modalOptionTextDestructive: {
    color: Colors.light.error,
  },
});
