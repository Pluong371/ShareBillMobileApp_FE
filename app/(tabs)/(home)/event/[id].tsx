import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Modal,
  Pressable,
} from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Plus, Receipt, ArrowRight, Edit2, Trash2, MoreVertical, Check, X } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { formatCurrency } from "@/utils/format";
import Colors from "@/constants/colors";
import { Image } from "expo-image";
import { useState, useEffect, useCallback } from "react";
import type { EventResponse, EventMemberResponse } from "@/services/events";
import { API_BASE_URL } from "@/services/api";
export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { getEventById, getEventMembers, bills, currentUser, deleteEvent } = useApp();

  const [event, setEvent] = useState<EventResponse | null>(null);
  const [members, setMembers] = useState<EventMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showMenu, setShowMenu] = useState(false);

  const loadEventData = useCallback(async () => {
    if (!id) return;

    try {
      setError(null);
      const [eventData, membersData] = await Promise.all([
        getEventById(id),
        getEventMembers(id),
      ]);

      setEvent(eventData);
      setMembers(membersData);
    } catch (error: any) {
      console.error("Load event data error:", error);
      setError(error.message || "Failed to load event data");
    } finally {
      setLoading(false);
    }
  }, [id, getEventById, getEventMembers]);

  useEffect(() => {
    loadEventData();
  }, [loadEventData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadEventData();
    setRefreshing(false);
  }, [loadEventData]);

  const handleEditEvent = () => {
    setShowMenu(false);
    router.push({
      pathname: "/(tabs)/(home)/event/edit",
      params: { 
        eventId: id,
        name: event?.name,
        description: event?.description || "",
        date: event?.date,
        image: event?.image || "",
      },
    });
  };

  const handleDeleteEvent = () => {
    setShowMenu(false);
    Alert.alert(
      "Delete Event",
      "Are you sure you want to delete this event? This will also delete all bills and cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteEvent(id!);
              Alert.alert("Success", "Event deleted successfully", [
                { text: "OK", onPress: () => router.back() },
              ]);
            } catch (error: any) {
              Alert.alert("Error", error.message || "Failed to delete event");
            }
          },
        },
      ]
    );
  };

  // Check if current user is admin or creator
  const userMembership = members.find((m) => m.userId === currentUser?.id);
  const isAdmin = userMembership?.role === "admin";
  const isCreator = event?.creatorId === currentUser?.id;

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContainer]}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
        <Text style={styles.loadingText}>Loading event...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, styles.centerContainer]}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={loadEventData}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!event) {
    return (
      <View style={[styles.container, styles.centerContainer]}>
        <Text style={styles.errorText}>Event not found</Text>
      </View>
    );
  }

  const eventBills = bills.filter((b: any) => b.eventId === id);

  console.log("Event Bills:", eventBills);

  // Calculate user balance from bills
  const userOwes = eventBills
    .filter((bill: any) => {
      const participant = bill.participants?.find(
        (p: any) => p.userId === currentUser?.id
      );
      return participant && !participant.paid;
    })
    .reduce((sum: number, bill: any) => {
      const participant = bill.participants?.find(
        (p: any) => p.userId === currentUser?.id
      );
      return sum + (participant?.amount || 0);
    }, 0);

  const userIsOwed = eventBills
    .filter((bill: any) => bill.paidBy === currentUser?.id)
    .reduce((sum: number, bill: any) => {
      const unpaid =
        bill.participants?.filter(
          (p: any) => !p.paid && p.userId !== currentUser?.id
        ) || [];
      return sum + unpaid.reduce((s: number, p: any) => s + p.amount, 0);
    }, 0);

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: event.name,
          headerRight: () =>
            (isAdmin || isCreator) && (
              <TouchableOpacity
                onPress={() => setShowMenu(!showMenu)}
                style={{ marginRight: 8 }}
              >
                <MoreVertical size={24} color={Colors.light.text} />
              </TouchableOpacity>
            ),
        }}
      />

      {/* Action Menu Modal */}
      <Modal
        visible={showMenu}
        transparent
        animationType="fade"
        onRequestClose={() => setShowMenu(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setShowMenu(false)}
        >
          <View style={styles.menuContainer}>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={handleEditEvent}
              activeOpacity={0.7}
            >
              <Edit2 size={20} color={Colors.light.text} />
              <Text style={styles.menuItemText}>Edit Event</Text>
            </TouchableOpacity>
            
            {isCreator && (
              <TouchableOpacity
                style={[styles.menuItem, styles.menuItemDanger]}
                onPress={handleDeleteEvent}
                activeOpacity={0.7}
              >
                <Trash2 size={20} color={Colors.light.error} />
                <Text style={[styles.menuItemText, styles.menuItemTextDanger]}>
                  Delete Event
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </Pressable>
      </Modal>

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
        {event.image && (
          <View style={styles.imageContainer}>
            <Image
              source={{
                uri: event.image.startsWith("http")
                  ? event.image
                  : `${API_BASE_URL}${event.image}`,
              }}
              style={styles.eventImage}
              contentFit="cover"
            />
            <LinearGradient
              colors={["transparent", "rgba(0,0,0,0.3)"]}
              style={styles.imageGradient}
            />
          </View>
        )}

        <View style={styles.content}>
          <View style={styles.balanceCard}>
            <Text style={styles.balanceTitle}>Your Balance</Text>
            <View style={styles.balanceAmounts}>
              {userOwes > 0 && (
                <View style={styles.balanceItem}>
                  <Text style={styles.balanceLabel}>You owe</Text>
                  <Text
                    style={[styles.balanceAmount, styles.balanceAmountNegative]}
                  >
                    {formatCurrency(userOwes)}
                  </Text>
                </View>
              )}
              {userIsOwed > 0 && (
                <View style={styles.balanceItem}>
                  <Text style={styles.balanceLabel}>You are owed</Text>
                  <Text
                    style={[styles.balanceAmount, styles.balanceAmountPositive]}
                  >
                    {formatCurrency(userIsOwed)}
                  </Text>
                </View>
              )}
              {userOwes === 0 && userIsOwed === 0 && (
                <View style={styles.balanceItem}>
                  <Text style={styles.balanceLabel}>Settled up</Text>
                  <Text style={styles.balanceAmount}>{formatCurrency(0)}</Text>
                </View>
              )}
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Members</Text>
              <TouchableOpacity
                onPress={() =>
                  router.push({
                    pathname: "/add-members" as any,
                    params: { eventId: event.id },
                  })
                }
              >
                <Plus size={24} color={Colors.light.tint} />
              </TouchableOpacity>
            </View>
            <View style={styles.membersGrid}>
              {members.map((member) => (
                <View key={member.id} style={styles.memberItem}>
                  <View style={styles.memberAvatarPlaceholder}>
                    <Text style={styles.memberAvatarText}>
                      {member.user.displayName.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <Text style={styles.memberName} numberOfLines={1}>
                    {member.user.displayName}
                  </Text>
                  {member.role === "admin" && (
                    <Text style={styles.memberBadge}>Admin</Text>
                  )}
                </View>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Bills</Text>
              <TouchableOpacity
                onPress={() =>
                  router.push({
                    pathname: "/create-bill" as any,
                    params: { eventId: event.id },
                  })
                }
              >
                <Plus size={24} color={Colors.light.tint} />
              </TouchableOpacity>
            </View>

            {eventBills.length === 0 ? (
              <View style={styles.emptyBills}>
                <Receipt size={48} color={Colors.light.tabIconDefault} />
                <Text style={styles.emptyBillsText}>No bills yet</Text>
              </View>
            ) : (
              <View style={styles.billsList}>
                {eventBills.map((bill: any) => {
                  const paidByMember = members.find(
                    (m) => m.userId === bill.paidBy
                  );
                  const userParticipant = bill.participants?.find(
                    (p: any) => p.userId === currentUser?.id
                  );

                  return (
                    <TouchableOpacity
                      key={bill.id}
                      style={styles.billCard}
                      onPress={() =>
                        router.push(`/(tabs)/(home)/bill/${bill.id}` as any)
                      }
                      activeOpacity={0.7}
                    >
                      <View style={styles.billIcon}>
                        <Receipt size={20} color={Colors.light.tint} />
                      </View>
                      <View style={styles.billContent}>
                        <Text style={styles.billName}>{bill.title}</Text>
                        <Text style={styles.billMeta}>
                          Paid by {paidByMember?.user.displayName || "Unknown"}
                        </Text>
                        {userParticipant &&
                          userParticipant.userId !== bill.paidBy && (
                            <Text style={styles.billYourShare}>
                              Your share:{" "}
                              {formatCurrency(userParticipant.amount)}
                              {userParticipant.paid && (
                                <Text style={styles.billPaidBadge}>
                                  {" "}
                                  • Paid
                                </Text>
                              )}
                            </Text>
                          )}
                      </View>
                      <View style={styles.billAmount}>
                        <Text style={styles.billAmountText}>
                          {formatCurrency(bill.totalAmount)}
                        </Text>
                        <ArrowRight
                          size={16}
                          color={Colors.light.textSecondary}
                        />
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  centerContainer: {
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    fontSize: 14,
    color: Colors.light.textSecondary,
    marginTop: 12,
  },
  errorText: {
    fontSize: 16,
    color: Colors.light.error,
    textAlign: "center",
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: Colors.light.tint,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: "#fff",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  imageContainer: {
    height: 200,
    position: "relative",
  },
  eventImage: {
    width: "100%",
    height: "100%",
  },
  imageGradient: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 100,
  },
  content: {
    padding: 20,
  },
  balanceCard: {
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
      },
      android: {
        elevation: 4,
      },
      web: {
        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.08)",
      },
    }),
  },
  balanceTitle: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: Colors.light.textSecondary,
    marginBottom: 12,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  balanceAmounts: {
    gap: 12,
  },
  balanceItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  balanceLabel: {
    fontSize: 16,
    color: Colors.light.text,
  },
  balanceAmount: {
    fontSize: 20,
    fontWeight: "700" as const,
    color: Colors.light.text,
  },
  balanceAmountNegative: {
    color: Colors.light.error,
  },
  balanceAmountPositive: {
    color: Colors.light.success,
  },
  section: {
    marginBottom: 32,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "700" as const,
    color: Colors.light.text,
  },
  membersGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  memberItem: {
    alignItems: "center",
    width: 70,
  },
  memberAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginBottom: 8,
  },
  memberAvatarPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.light.tint,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  memberAvatarText: {
    fontSize: 20,
    fontWeight: "700" as const,
    color: "#fff",
  },
  memberName: {
    fontSize: 12,
    color: Colors.light.text,
    textAlign: "center",
  },
  memberBadge: {
    fontSize: 10,
    color: Colors.light.tint,
    fontWeight: "600" as const,
    marginTop: 2,
  },
  emptyBills: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 48,
  },
  emptyBillsText: {
    fontSize: 16,
    color: Colors.light.textSecondary,
    marginTop: 12,
  },
  billsList: {
    gap: 12,
  },
  billCard: {
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.05)",
      },
    }),
  },
  billIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.light.tint + "15",
    justifyContent: "center",
    alignItems: "center",
  },
  billContent: {
    flex: 1,
  },
  billName: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: Colors.light.text,
    marginBottom: 2,
  },
  billMeta: {
    fontSize: 13,
    color: Colors.light.textSecondary,
  },
  billYourShare: {
    fontSize: 13,
    color: Colors.light.text,
    marginTop: 4,
  },
  billPaidBadge: {
    color: Colors.light.success,
    fontWeight: "600" as const,
  },
  billAmount: {
    alignItems: "flex-end",
    gap: 4,
  },
  billAmountText: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: Colors.light.text,
  },
  // Modal Menu Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-start",
    alignItems: "flex-end",
    paddingTop: Platform.OS === "ios" ? 100 : 80,
    paddingRight: 16,
  },
  menuContainer: {
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 12,
    minWidth: 200,
    overflow: "hidden",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  menuItemDanger: {
    borderBottomWidth: 0,
  },
  menuItemText: {
    fontSize: 16,
    fontWeight: "500" as const,
    color: Colors.light.text,
  },
  menuItemTextDanger: {
    color: Colors.light.error,
  },
});
