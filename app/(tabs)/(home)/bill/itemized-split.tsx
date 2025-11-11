import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { useState, useEffect } from "react";
import { useRouter, useLocalSearchParams, Stack } from "expo-router";
import { X, Check, Plus, Trash2, ShoppingCart } from "lucide-react-native";
import Colors from "@/constants/colors";
import { formatCurrency } from "@/utils/format";

interface BillItem {
  id: string;
  name: string;
  price: string;
  quantity: string;
  assignedTo: string[]; // Array of user IDs
}

interface Member {
  userId: string;
  displayName: string;
  email: string;
}

export default function ItemizedSplitScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    eventId: string;
    name: string;
    amount: string;
    description?: string;
    paidBy: string;
    selectedMembers: string; // JSON string for state
    selectedMemberDetails: string; // JSON string array of member details
    billDate: string;
    billImage?: string;
    existingItems?: string; // Existing items to load
  }>();

  const totalAmount = parseFloat(params.amount);
  const selectedMemberDetails = JSON.parse(params.selectedMemberDetails || params.selectedMembers) as Array<{
    userId: string;
    displayName: string;
    email: string;
  }>;

  const [members, setMembers] = useState<Member[]>([]);
  const [items, setItems] = useState<BillItem[]>([
    {
      id: Date.now().toString(),
      name: "",
      price: "",
      quantity: "1",
      assignedTo: [],
    },
  ]);

  useEffect(() => {
    // Initialize members from params
    setMembers(selectedMemberDetails);
    
    // Load existing items if available
    if (params.existingItems) {
      try {
        const existingItemsData = JSON.parse(params.existingItems);
        if (existingItemsData && existingItemsData.length > 0) {
          // Convert back to BillItem format
          const loadedItems: BillItem[] = existingItemsData.map((item: any, index: number) => ({
            id: `${Date.now()}-${index}`,
            name: item.name,
            price: item.price.toString(),
            quantity: item.quantity.toString(),
            assignedTo: item.assignedTo,
          }));
          setItems(loadedItems);
        }
      } catch (error) {
        console.error("Failed to parse existing items:", error);
      }
    }
  }, []);

  const addItem = () => {
    setItems([
      ...items,
      {
        id: Date.now().toString(),
        name: "",
        price: "",
        quantity: "1",
        assignedTo: [],
      },
    ]);
  };

  const removeItem = (itemId: string) => {
    if (items.length === 1) {
      Alert.alert("Cannot Remove", "You must have at least one item");
      return;
    }
    setItems(items.filter((item) => item.id !== itemId));
  };

  const updateItem = (
    itemId: string,
    field: keyof BillItem,
    value: string | string[]
  ) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, [field]: value } : item
      )
    );
  };

  const toggleMemberForItem = (itemId: string, userId: string) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id === itemId) {
          const assignedTo = item.assignedTo.includes(userId)
            ? item.assignedTo.filter((id) => id !== userId)
            : [...item.assignedTo, userId];
          return { ...item, assignedTo };
        }
        return item;
      })
    );
  };

  const calculateItemTotal = (item: BillItem) => {
    const price = parseFloat(item.price) || 0;
    const quantity = parseFloat(item.quantity) || 1;
    return price * quantity;
  };

  const calculateTotal = () => {
    return items.reduce((sum, item) => sum + calculateItemTotal(item), 0);
  };

  const calculateMemberTotal = (userId: string) => {
    return items.reduce((sum, item) => {
      if (item.assignedTo.includes(userId)) {
        const itemTotal = calculateItemTotal(item);
        const splitAmount = itemTotal / item.assignedTo.length;
        return sum + splitAmount;
      }
      return sum;
    }, 0);
  };

  const isValidSplit = () => {
    // Check all items have names, prices, and at least one person assigned
    const allValid = items.every((item) => {
      const hasName = item.name.trim().length > 0;
      const hasPrice = parseFloat(item.price) > 0;
      const hasAssignee = item.assignedTo.length > 0;
      return hasName && hasPrice && hasAssignee;
    });

    if (!allValid) return false;

    // Check total matches bill amount (with small tolerance for rounding)
    const itemsTotal = calculateTotal();
    return Math.abs(itemsTotal - totalAmount) < 0.01;
  };

  const handleContinue = () => {
    if (!isValidSplit()) {
      const itemsTotal = calculateTotal();
      const difference = Math.abs(itemsTotal - totalAmount);

      if (difference >= 0.01) {
        Alert.alert(
          "Total Mismatch",
          `Items total ${formatCurrency(itemsTotal)} but bill is ${formatCurrency(totalAmount)}. ` +
          `Difference: ${formatCurrency(difference)}`
        );
        return;
      }

      const invalidItems = items.filter(
        (item) =>
          !item.name.trim() || parseFloat(item.price) <= 0 || item.assignedTo.length === 0
      );

      if (invalidItems.length > 0) {
        Alert.alert(
          "Invalid Items",
          "All items must have a name, price, and at least one person assigned"
        );
        return;
      }
    }

    // Navigate back to create-bill with itemized data
    const itemsData = items.map((item) => ({
      name: item.name.trim(),
      price: parseFloat(item.price),
      quantity: parseFloat(item.quantity) || 1,
      assignedTo: item.assignedTo,
    }));

    // Use replace to go back to create-bill with new params
    router.replace({
      pathname: `/(tabs)/(home)/create-bill`,
      params: {
        eventId: params.eventId,
        name: params.name,
        description: params.description,
        amount: params.amount,
        paidBy: params.paidBy,
        selectedMembers: params.selectedMembers,
        billDate: params.billDate,
        billImage: params.billImage,
        returnSplitType: 'itemized',
        returnItems: JSON.stringify(itemsData),
      },
    });
  };

  const itemsTotal = calculateTotal();
  const difference = itemsTotal - totalAmount;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Stack.Screen
        options={{
          title: "Itemized Split",
          headerRight: () => (
            <TouchableOpacity onPress={() => router.back()}>
              <X size={24} color={Colors.light.text} />
            </TouchableOpacity>
          ),
        }}
      />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          Bill Total: {formatCurrency(totalAmount)}
        </Text>
        <View style={styles.totalContainer}>
          <Text style={styles.totalLabel}>Items Total:</Text>
          <Text style={[
            styles.totalAmount,
            Math.abs(difference) < 0.01 ? styles.totalAmountSuccess : styles.totalAmountError,
          ]}>
            {formatCurrency(itemsTotal)}
          </Text>
        </View>
        {Math.abs(difference) >= 0.01 && (
          <Text style={styles.differenceText}>
            {difference > 0 ? "+" : ""}{formatCurrency(difference)} difference
          </Text>
        )}
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.itemsList}>
          {items.map((item, index) => (
            <View key={item.id} style={styles.itemCard}>
              <View style={styles.itemHeader}>
                <View style={styles.itemNumberContainer}>
                  <ShoppingCart size={16} color="#fff" />
                  <Text style={styles.itemNumber}>{index + 1}</Text>
                </View>
                {items.length > 1 && (
                  <TouchableOpacity
                    onPress={() => removeItem(item.id)}
                    style={styles.removeButton}
                    activeOpacity={0.7}
                  >
                    <Trash2 size={16} color={Colors.light.error} />
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.itemInputGroup}>
                <Text style={styles.inputLabel}>Item Name *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g., Pizza, Burger, Drink"
                  placeholderTextColor={Colors.light.textSecondary}
                  value={item.name}
                  onChangeText={(value) => updateItem(item.id, "name", value)}
                />
              </View>

              <View style={styles.itemRow}>
                <View style={[styles.itemInputGroup, { flex: 2 }]}>
                  <Text style={styles.inputLabel}>Price (VND) *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="0"
                    placeholderTextColor={Colors.light.textSecondary}
                    value={item.price}
                    onChangeText={(value) =>
                      updateItem(item.id, "price", value.replace(/[^0-9.]/g, ""))
                    }
                    keyboardType="decimal-pad"
                  />
                </View>

                <View style={[styles.itemInputGroup, { flex: 1 }]}>
                  <Text style={styles.inputLabel}>Qty</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="1"
                    placeholderTextColor={Colors.light.textSecondary}
                    value={item.quantity}
                    onChangeText={(value) =>
                      updateItem(item.id, "quantity", value.replace(/[^0-9]/g, ""))
                    }
                    keyboardType="number-pad"
                  />
                </View>
              </View>

              <View style={styles.itemInputGroup}>
                <Text style={styles.inputLabel}>
                  Assign To * ({item.assignedTo.length} selected)
                </Text>
                <View style={styles.membersList}>
                  {members.map((member) => {
                    const isSelected = item.assignedTo.includes(member.userId);
                    return (
                      <TouchableOpacity
                        key={member.userId}
                        style={[
                          styles.memberChip,
                          isSelected && styles.memberChipSelected,
                        ]}
                        onPress={() => toggleMemberForItem(item.id, member.userId)}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.memberChipText,
                            isSelected && styles.memberChipTextSelected,
                          ]}
                        >
                          {member.displayName}
                        </Text>
                        {isSelected && <Check size={14} color="#fff" />}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.itemTotal}>
                <Text style={styles.itemTotalLabel}>Item Total:</Text>
                <Text style={styles.itemTotalAmount}>
                  {formatCurrency(calculateItemTotal(item))}
                </Text>
                {item.assignedTo.length > 0 && (
                  <Text style={styles.itemSplitAmount}>
                    {formatCurrency(calculateItemTotal(item) / item.assignedTo.length)} per person
                  </Text>
                )}
              </View>
            </View>
          ))}
        </View>

        <TouchableOpacity
          style={styles.addButton}
          onPress={addItem}
          activeOpacity={0.7}
        >
          <Plus size={20} color={Colors.light.tint} />
          <Text style={styles.addButtonText}>Add Another Item</Text>
        </TouchableOpacity>

        {/* Member Summary */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Split Summary</Text>
          <View style={styles.summaryList}>
            {members.map((member) => {
              const total = calculateMemberTotal(member.userId);
              return (
                <View key={member.userId} style={styles.summaryRow}>
                  <View style={styles.summaryMember}>
                    <View style={styles.summaryAvatar}>
                      <Text style={styles.summaryAvatarText}>
                        {member.displayName.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <Text style={styles.summaryMemberName}>{member.displayName}</Text>
                  </View>
                  <Text style={styles.summaryAmount}>{formatCurrency(total)}</Text>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.continueButton,
            !isValidSplit() && styles.continueButtonDisabled,
          ]}
          onPress={handleContinue}
          disabled={!isValidSplit()}
          activeOpacity={0.8}
        >
          <Text style={styles.continueButtonText}>Continue</Text>
          <Check size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  header: {
    backgroundColor: Colors.light.backgroundElevated,
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700" as const,
    color: Colors.light.text,
    marginBottom: 8,
  },
  totalContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: "500" as const,
    color: Colors.light.textSecondary,
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: "700" as const,
  },
  totalAmountSuccess: {
    color: Colors.light.success,
  },
  totalAmountError: {
    color: Colors.light.error,
  },
  differenceText: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: Colors.light.error,
    marginTop: 4,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  itemsList: {
    gap: 16,
  },
  itemCard: {
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.light.border,
    gap: 12,
  },
  itemHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  itemNumberContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.light.tint,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  itemNumber: {
    fontSize: 14,
    fontWeight: "700" as const,
    color: "#fff",
  },
  removeButton: {
    padding: 8,
  },
  itemInputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: Colors.light.text,
  },
  input: {
    backgroundColor: Colors.light.background,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: Colors.light.text,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  itemRow: {
    flexDirection: "row",
    gap: 12,
  },
  membersList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  memberChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.light.background,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  memberChipSelected: {
    backgroundColor: Colors.light.tint,
    borderColor: Colors.light.tint,
  },
  memberChipText: {
    fontSize: 14,
    fontWeight: "500" as const,
    color: Colors.light.text,
  },
  memberChipTextSelected: {
    color: "#fff",
    fontWeight: "600" as const,
  },
  itemTotal: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    gap: 4,
  },
  itemTotalLabel: {
    fontSize: 13,
    color: Colors.light.textSecondary,
  },
  itemTotalAmount: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: Colors.light.text,
  },
  itemSplitAmount: {
    fontSize: 13,
    color: Colors.light.tint,
    fontWeight: "500" as const,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.light.tint + "20",
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    borderWidth: 1,
    borderColor: Colors.light.tint,
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: Colors.light.tint,
  },
  summaryCard: {
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 16,
    padding: 16,
    marginTop: 24,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: Colors.light.text,
    marginBottom: 16,
  },
  summaryList: {
    gap: 12,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryMember: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  summaryAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.light.tint,
    justifyContent: "center",
    alignItems: "center",
  },
  summaryAvatarText: {
    fontSize: 14,
    fontWeight: "700" as const,
    color: "#fff",
  },
  summaryMemberName: {
    fontSize: 16,
    fontWeight: "500" as const,
    color: Colors.light.text,
  },
  summaryAmount: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: Colors.light.tint,
  },
  footer: {
    padding: 20,
    paddingBottom: Platform.select({ ios: 34, default: 20 }),
    backgroundColor: Colors.light.backgroundElevated,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
  },
  continueButton: {
    backgroundColor: Colors.light.tint,
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  continueButtonDisabled: {
    opacity: 0.5,
  },
  continueButtonText: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: "#fff",
  },
});
