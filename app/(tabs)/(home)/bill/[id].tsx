import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import {
  Receipt,
  Check,
  Edit2,
  Trash2,
  MoreVertical,
  Calendar,
  FileText,
  Tag,
} from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { formatCurrency, formatDate, formatLongDate } from "@/utils/format";
import Colors from "@/constants/colors";
import { getCategoryInfo } from "@/constants/categories";
import { useState, useEffect } from "react";
import type { BillResponse } from "@/services/bills";
import billsService from "@/services/bills";
import { Image } from "expo-image";
import { API_BASE_URL } from "@/services/api";

import {
  showAlert,
  showDeleteConfirmAlert,
  showConfirmAlert,
} from "@/utils/alert";
import { useErrorHandler } from "@/hooks/useErrorHandler";
import Modal from "@/components/ui/Modal";

export default function BillDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { currentUser, markBillAsPaid, deleteBill, cancelBill } = useApp();
  const { handleError } = useErrorHandler();

  const [bill, setBill] = useState<BillResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showOptionsModal, setShowOptionsModal] = useState(false);

  useEffect(() => {
    loadBill();
  }, [id]);

  const loadBill = async () => {
    try {
      setError(null);
      const billData = await billsService.getBillById(id!);
      setBill(billData);
    } catch (error: any) {
      const errorMessage = error.message || "Failed to load bill";
      setError(errorMessage);
      handleError(error);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsPaid = async () => {
    if (!bill || !currentUser) return;

    const userParticipant = bill.participants.find(
      (p) => p.userId === currentUser.id
    );

    if (!userParticipant) {
      Alert.alert("Error", "You are not a participant in this bill");
      return;
    }

    if (userParticipant.paid) {
      Alert.alert("Info", "You have already paid this bill");
      return;
    }

    Alert.alert(
      "Mark as Paid",
      `Confirm you paid ${formatCurrency(userParticipant.amount)}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Confirm",
          onPress: async () => {
            try {
              setPaying(true);
              await markBillAsPaid(bill.id);
              await loadBill();
              showAlert("Success", "Bill marked as paid!");
            } catch (error: any) {
              handleError(error);
            } finally {
              setPaying(false);
            }
          },
        },
      ]
    );
  };

  const handleDeleteBill = async () => {
    if (!bill || !currentUser) return;

    // Only creator can delete
    if (bill.creatorId !== currentUser.id) {
      showAlert("Error", "Only the bill creator can delete this bill");
      return;
    }

    showDeleteConfirmAlert(
      "Delete Bill",
      "Are you sure you want to delete this bill? This action cannot be undone.",
      async () => {
        try {
          setDeleting(true);
          await deleteBill(bill.id);
          showAlert("Success", "Bill deleted successfully!", [
            { text: "OK", onPress: () => router.back() },
          ]);
        } catch (error: any) {
          handleError(error);
        } finally {
          setDeleting(false);
        }
      }
    );
  };

  const handleCancelBill = async () => {
    if (!bill || !currentUser) return;

    // Only creator can cancel
    if (bill.creatorId !== currentUser.id) {
      showAlert("Error", "Only the bill creator can cancel this bill");
      return;
    }

    showConfirmAlert(
      "Cancel Bill",
      "Cancel this bill? It will be marked as cancelled and no further payments can be made.",
      async () => {
        try {
          const updatedBill = await cancelBill(bill.id);
          setBill(updatedBill);
          showAlert("Success", "Bill cancelled successfully!");
        } catch (error: any) {
          handleError(error);
        }
      }
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContainer]}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
        <Text style={styles.loadingText}>Loading bill...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, styles.centerContainer]}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={loadBill}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!bill) {
    return (
      <View style={[styles.container, styles.centerContainer]}>
        <Text style={styles.errorText}>Bill not found</Text>
      </View>
    );
  }

  const userParticipant = bill.participants.find(
    (p) => p.userId === currentUser?.id
  );
  const isPayer = bill.paidBy === currentUser?.id;
  const isCreator = bill.creatorId === currentUser?.id;

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: "Bill Details",
          headerTransparent: true,
          headerBlurEffect: "regular",
          headerRight: () =>
            isCreator ? (
              <TouchableOpacity
                onPress={() => {
                  if (!bill || !currentUser) {
                    return;
                  }

                  if (bill.creatorId !== currentUser.id) {
                    if (
                      Platform.OS === "web" &&
                      typeof window !== "undefined" &&
                      typeof window.alert === "function"
                    ) {
                      window.alert(
                        "Only the bill creator can access options menu"
                      );
                    } else {
                      Alert.alert(
                        "Info",
                        "Only the bill creator can access options menu"
                      );
                    }
                    return;
                  }

                  // For web platform, use custom modal
                  if (Platform.OS === "web") {
                    setShowOptionsModal(true);
                  } else {
                    // For native platforms, use Alert
                    Alert.alert("Bill Options", "Choose an action", [
                      {
                        text: "Edit Bill",
                        onPress: () => {
                          Alert.alert(
                            "Edit Bill",
                            "Edit functionality coming soon"
                          );
                        },
                      },
                      {
                        text: "Cancel Bill",
                        style: "destructive",
                        onPress: handleCancelBill,
                      },
                      {
                        text: "Delete Bill",
                        style: "destructive",
                        onPress: handleDeleteBill,
                      },
                      {
                        text: "Close",
                        style: "cancel",
                      },
                    ]);
                  }
                }}
                style={{
                  marginRight: 8,
                  padding: 8,
                  backgroundColor: "rgba(0,0,0,0.05)",
                  borderRadius: 8,
                }}
                activeOpacity={0.6}
              >
                <MoreVertical size={24} color={Colors.light.text} />
              </TouchableOpacity>
            ) : null,
        }}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {/* Bill Image Section */}
          {bill.billImageUrl && (
            <View style={styles.billImageContainer}>
              <Image
                source={{ uri: `${API_BASE_URL}${bill.billImageUrl}` }}
                style={styles.billImage}
                contentFit="cover"
              />
            </View>
          )}

          <View style={styles.billHeader}>
            <View style={styles.billIconLarge}>
              <Receipt size={32} color={Colors.light.tint} />
            </View>
            <Text style={styles.billTitle}>{bill.title}</Text>

            {/* Category Badge */}
            {bill.category &&
              (() => {
                const categoryInfo = getCategoryInfo(bill.category);
                const CategoryIcon = categoryInfo.icon;
                return (
                  <View
                    style={[
                      styles.categoryBadge,
                      { backgroundColor: categoryInfo.color + "15" },
                    ]}
                  >
                    <CategoryIcon size={16} color={categoryInfo.color} />
                    <Text
                      style={[
                        styles.categoryBadgeText,
                        { color: categoryInfo.color },
                      ]}
                    >
                      {categoryInfo.label}
                    </Text>
                  </View>
                );
              })()}

            {/* Bill Date */}
            {bill.billDate && (
              <View style={styles.billDateContainer}>
                <Calendar size={16} color={Colors.light.textSecondary} />
                <Text style={styles.billDateText}>
                  {formatLongDate(bill.billDate)}
                </Text>
              </View>
            )}

            {/* Bill Description */}
            {bill.description && (
              <View style={styles.descriptionSection}>
                <View style={styles.descriptionHeader}>
                  <FileText size={16} color={Colors.light.textSecondary} />
                  <Text style={styles.descriptionLabel}>Description</Text>
                </View>
                <Text style={styles.billDescription}>{bill.description}</Text>
              </View>
            )}
          </View>

          <View style={styles.amountCard}>
            <Text style={styles.amountLabel}>Total Amount</Text>
            <Text style={styles.amountValue}>
              {formatCurrency(bill.totalAmount)}
            </Text>
            <View style={styles.statusBadge}>
              <Text style={styles.statusText}>
                {bill.status === "settled" ? "Settled" : "Active"}
              </Text>
            </View>
          </View>

          {userParticipant && (
            <View style={styles.yourShareCard}>
              <Text style={styles.yourShareLabel}>Your Share</Text>
              <Text style={styles.yourShareAmount}>
                {formatCurrency(userParticipant.amount)}
              </Text>
              {userParticipant.paid ? (
                <View style={styles.paidBadge}>
                  <Check size={16} color={Colors.light.success} />
                  <Text style={styles.paidText}>Paid</Text>
                </View>
              ) : (
                <TouchableOpacity
                  style={[styles.payButton, paying && styles.payButtonDisabled]}
                  onPress={handleMarkAsPaid}
                  disabled={paying}
                >
                  <Text style={styles.payButtonText}>
                    {paying ? "Processing..." : "Mark as Paid"}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Participants</Text>
            <View style={styles.participantsList}>
              {bill.participants.map((participant) => (
                <View key={participant.userId} style={styles.participantCard}>
                  <View style={styles.participantAvatarPlaceholder}>
                    <Text style={styles.participantAvatarText}>
                      {participant.displayName.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.participantInfo}>
                    <Text style={styles.participantName}>
                      {participant.displayName}
                      {participant.userId === bill.paidBy && (
                        <Text style={styles.payerBadge}> • Paid for all</Text>
                      )}
                    </Text>
                    <Text style={styles.participantAmount}>
                      {formatCurrency(participant.amount)}
                    </Text>
                  </View>
                  {participant.paid && (
                    <View style={styles.checkIcon}>
                      <Check size={20} color={Colors.light.success} />
                    </View>
                  )}
                </View>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Summary</Text>
            <View style={styles.summaryCard}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Split Amount</Text>
                <Text style={styles.summaryValue}>
                  {formatCurrency(bill.splitAmount)}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Participants</Text>
                <Text style={styles.summaryValue}>
                  {bill.participants.length} people
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Paid</Text>
                <Text style={styles.summaryValue}>
                  {bill.participants.filter((p) => p.paid).length} /{" "}
                  {bill.participants.length}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Category</Text>
                <Text style={styles.summaryValue}>
                  {bill.category.charAt(0).toUpperCase() +
                    bill.category.slice(1)}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Options Modal for Web */}
      <Modal
        visible={showOptionsModal}
        onClose={() => setShowOptionsModal(false)}
        title="Bill Options"
      >
        <TouchableOpacity
          style={styles.modalOption}
          onPress={() => {
            setShowOptionsModal(false);
            setTimeout(() => {
              showAlert("Edit Bill", "Edit functionality coming soon");
            }, 300);
          }}
        >
          <Text style={styles.modalOptionText}>Edit Bill</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.modalOption, styles.modalOptionDestructive]}
          onPress={() => {
            setShowOptionsModal(false);
            setTimeout(() => handleCancelBill(), 300);
          }}
        >
          <Text
            style={[styles.modalOptionText, styles.modalOptionTextDestructive]}
          >
            Cancel Bill
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.modalOption, styles.modalOptionDestructive]}
          onPress={() => {
            setShowOptionsModal(false);
            setTimeout(() => handleDeleteBill(), 300);
          }}
        >
          <Text
            style={[styles.modalOptionText, styles.modalOptionTextDestructive]}
          >
            Delete Bill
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
  centerContainer: {
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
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
    paddingTop: 100,
    paddingBottom: 40,
  },
  content: {
    padding: 20,
  },
  billImageContainer: {
    marginBottom: 20,
    borderRadius: 16,
    overflow: "hidden",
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
  billImage: {
    width: "100%",
    height: 240,
    backgroundColor: Colors.light.backgroundElevated,
  },
  billHeader: {
    alignItems: "center",
    marginBottom: 24,
  },
  billIconLarge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.light.tint + "15",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  billTitle: {
    fontSize: 24,
    fontWeight: "700" as const,
    color: Colors.light.text,
    textAlign: "center",
    marginBottom: 8,
  },
  billDateContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.light.backgroundElevated,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginTop: 8,
    marginBottom: 12,
  },
  billDateText: {
    fontSize: 13,
    fontWeight: "500" as const,
    color: Colors.light.textSecondary,
  },
  categoryBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    alignSelf: "center",
    marginTop: 12,
  },
  categoryBadgeText: {
    fontSize: 14,
    fontWeight: "600" as const,
  },
  descriptionSection: {
    width: "100%",
    marginTop: 16,
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 12,
    padding: 16,
  },
  descriptionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  descriptionLabel: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: Colors.light.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  billDescription: {
    fontSize: 15,
    color: Colors.light.text,
    lineHeight: 22,
    textAlign: "left",
  },
  amountCard: {
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    marginBottom: 16,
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
  amountLabel: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: Colors.light.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  amountValue: {
    fontSize: 36,
    fontWeight: "700" as const,
    color: Colors.light.text,
    marginBottom: 12,
  },
  statusBadge: {
    backgroundColor: Colors.light.success + "20",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600" as const,
    color: Colors.light.success,
  },
  yourShareCard: {
    backgroundColor: Colors.light.tint + "10",
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    marginBottom: 24,
    borderWidth: 2,
    borderColor: Colors.light.tint,
  },
  yourShareLabel: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: Colors.light.tint,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  yourShareAmount: {
    fontSize: 28,
    fontWeight: "700" as const,
    color: Colors.light.tint,
    marginBottom: 12,
  },
  paidBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.light.success + "20",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
  },
  paidText: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: Colors.light.success,
  },
  payButton: {
    backgroundColor: Colors.light.tint,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  payButtonDisabled: {
    opacity: 0.6,
  },
  payButtonText: {
    fontSize: 14,
    fontWeight: "700" as const,
    color: "#fff",
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "700" as const,
    color: Colors.light.text,
    marginBottom: 16,
  },
  participantsList: {
    gap: 12,
  },
  participantCard: {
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
  participantAvatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.light.tint,
    justifyContent: "center",
    alignItems: "center",
  },
  participantAvatarText: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: "#fff",
  },
  participantInfo: {
    flex: 1,
  },
  participantName: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: Colors.light.text,
    marginBottom: 2,
  },
  payerBadge: {
    fontSize: 13,
    fontWeight: "500" as const,
    color: Colors.light.tint,
  },
  participantAmount: {
    fontSize: 14,
    color: Colors.light.textSecondary,
  },
  checkIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.light.success + "20",
    justifyContent: "center",
    alignItems: "center",
  },
  summaryCard: {
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 16,
    padding: 20,
    gap: 16,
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
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryLabel: {
    fontSize: 15,
    color: Colors.light.textSecondary,
  },
  summaryValue: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: Colors.light.text,
  },
  modalOption: {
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
