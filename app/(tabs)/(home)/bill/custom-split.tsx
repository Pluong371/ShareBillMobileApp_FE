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
import { X, Check, Percent, DollarSign } from "lucide-react-native";
import Colors from "@/constants/colors";
import { formatCurrency } from "@/utils/format";

interface MemberSplit {
  userId: string;
  displayName: string;
  email: string;
  value: string; // percentage or amount as string for input
}

export default function CustomSplitScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    eventId: string;
    name: string;
    amount: string;
    description?: string;
    paidBy: string;
    selectedMembers: string; // JSON string array for state
    selectedMemberDetails: string; // JSON string array of member details
    billDate: string;
    billImage?: string;
    splitType: 'percentage' | 'custom';
    existingSplits?: string; // Existing splits to load
  }>();

  const totalAmount = parseFloat(params.amount);
  const isPercentage = params.splitType === 'percentage';
  const selectedMemberDetails = JSON.parse(params.selectedMemberDetails || params.selectedMembers) as Array<{
    userId: string;
    displayName: string;
    email: string;
  }>;

  const [memberSplits, setMemberSplits] = useState<MemberSplit[]>([]);
  const [autoFillRemaining, setAutoFillRemaining] = useState(false);

  useEffect(() => {
    // Parse existing splits if available
    let existingSplitsData: Record<string, number> = {};
    if (params.existingSplits) {
      try {
        existingSplitsData = JSON.parse(params.existingSplits);
      } catch (error) {
        console.error("Failed to parse existing splits:", error);
        // Fallback to empty object if parsing fails
        existingSplitsData = {};
        Alert.alert(
          'Warning',
          'Failed to load existing split data. Starting fresh.',
          [{ text: 'OK' }]
        );
      }
    }

    // Initialize member splits with member details from params
    const initialSplits: MemberSplit[] = selectedMemberDetails.map((member) => ({
      userId: member.userId,
      displayName: member.displayName,
      email: member.email,
      value: existingSplitsData[member.userId]?.toString() || "", // Load existing value
    }));
    setMemberSplits(initialSplits);
  }, []);

  const updateMemberValue = (userId: string, value: string) => {
    // Remove non-numeric characters
    const numericValue = value.replace(/[^0-9.]/g, "");
    
    // CRITICAL FIX: Validate for negative or zero values
    // Allow empty string for user to clear and re-enter
    if (numericValue !== "" && numericValue !== "0") {
      const parsed = parseFloat(numericValue);
      // Prevent negative, NaN, or zero values
      if (isNaN(parsed) || parsed <= 0) {
        return; // Don't update if invalid
      }
    }
    
    setMemberSplits((prev) =>
      prev.map((split) =>
        split.userId === userId ? { ...split, value: numericValue } : split
      )
    );
  };

  const calculateTotal = () => {
    return memberSplits.reduce((sum, split) => {
      const value = parseFloat(split.value) || 0;
      return sum + value;
    }, 0);
  };

  const calculateRemaining = () => {
    const total = calculateTotal();
    if (isPercentage) {
      return 100 - total;
    } else {
      return totalAmount - total;
    }
  };

  const isValidSplit = () => {
    const remaining = calculateRemaining();
    const allFilled = memberSplits.every((split) => split.value && parseFloat(split.value) > 0);
    
    if (!allFilled) return false;
    
    // IMPROVED FIX: Use appropriate tolerance based on split type
    if (isPercentage) {
      // For percentages, use strict 0.01% tolerance
      return Math.abs(remaining) < 0.01;
    } else {
      // For custom amounts, use percentage-based tolerance (0.01%)
      // This works better for both small and large bills
      const tolerance = Math.max(totalAmount * 0.0001, 0.01);
      return Math.abs(remaining) <= tolerance;
    }
  };

  const handleAutoFill = () => {
    const remaining = calculateRemaining();
    const emptySlots = memberSplits.filter((split) => !split.value || parseFloat(split.value) === 0);
    
    if (emptySlots.length === 0) {
      Alert.alert("All Filled", "All members already have values assigned");
      return;
    }

    const valuePerMember = remaining / emptySlots.length;
    
    setMemberSplits((prev) =>
      prev.map((split) => {
        if (!split.value || parseFloat(split.value) === 0) {
          return { ...split, value: valuePerMember.toFixed(2) };
        }
        return split;
      })
    );
  };

  const handleContinue = () => {
    if (!isValidSplit()) {
      const remaining = calculateRemaining();
      Alert.alert(
        "Invalid Split",
        `The split must total exactly ${isPercentage ? "100%" : formatCurrency(totalAmount)}. ` +
        `You have ${isPercentage ? remaining.toFixed(2) + "%" : formatCurrency(remaining)} remaining.`
      );
      return;
    }

    // Navigate back to create-bill with custom splits
    const customSplits = memberSplits.map((split) => ({
      userId: split.userId,
      ...(isPercentage 
        ? { percentage: parseFloat(split.value) }
        : { amount: parseFloat(split.value) }
      ),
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
        returnSplitType: params.splitType,
        returnCustomSplits: JSON.stringify(customSplits),
      },
    });
  };

  const remaining = calculateRemaining();
  const currentTotal = calculateTotal();

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Stack.Screen
        options={{
          title: isPercentage ? "Percentage Split" : "Custom Amount",
          headerRight: () => (
            <TouchableOpacity onPress={() => router.back()}>
              <X size={24} color={Colors.light.text} />
            </TouchableOpacity>
          ),
        }}
      />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          Total: {formatCurrency(totalAmount)}
        </Text>
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${isPercentage ? currentTotal : (currentTotal / totalAmount) * 100}%`,
                  backgroundColor: isValidSplit() ? Colors.light.success : Colors.light.tint,
                },
              ]}
            />
          </View>
          <Text style={[
            styles.remainingText,
            remaining < 0 && styles.remainingTextError,
            Math.abs(remaining) < 0.01 && styles.remainingTextSuccess,
          ]}>
            Remaining: {isPercentage ? `${remaining.toFixed(2)}%` : formatCurrency(remaining)}
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.membersList}>
          {memberSplits.map((split, index) => (
            <View key={split.userId} style={styles.memberCard}>
              <View style={styles.memberInfo}>
                <View style={styles.memberAvatarPlaceholder}>
                  <Text style={styles.memberAvatarText}>
                    {split.displayName.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.memberDetails}>
                  <Text style={styles.memberName}>{split.displayName}</Text>
                  <Text style={styles.memberEmail}>{split.email}</Text>
                </View>
              </View>
              <View style={styles.inputContainer}>
                <View style={styles.inputWrapper}>
                  {isPercentage ? (
                    <Percent size={18} color={Colors.light.tint} />
                  ) : (
                    <DollarSign size={18} color={Colors.light.tint} />
                  )}
                  <TextInput
                    style={styles.input}
                    placeholder={isPercentage ? "0.00" : "0"}
                    placeholderTextColor={Colors.light.textSecondary}
                    value={split.value}
                    onChangeText={(value) => updateMemberValue(split.userId, value)}
                    keyboardType="decimal-pad"
                    autoFocus={index === 0}
                  />
                  {isPercentage && split.value && (
                    <Text style={styles.calculatedAmount}>
                      {formatCurrency((totalAmount * parseFloat(split.value)) / 100)}
                    </Text>
                  )}
                </View>
              </View>
            </View>
          ))}
        </View>

        <TouchableOpacity
          style={styles.autoFillButton}
          onPress={handleAutoFill}
          activeOpacity={0.7}
        >
          <Text style={styles.autoFillButtonText}>
            Auto-Fill Remaining ({isPercentage ? `${remaining.toFixed(2)}%` : formatCurrency(remaining)})
          </Text>
        </TouchableOpacity>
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
    marginBottom: 12,
  },
  progressContainer: {
    gap: 8,
  },
  progressBar: {
    height: 8,
    backgroundColor: Colors.light.border,
    borderRadius: 4,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
  },
  remainingText: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: Colors.light.text,
  },
  remainingTextError: {
    color: Colors.light.error,
  },
  remainingTextSuccess: {
    color: Colors.light.success,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  membersList: {
    gap: 12,
  },
  memberCard: {
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  memberInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },
  memberAvatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.light.tint,
    justifyContent: "center",
    alignItems: "center",
  },
  memberAvatarText: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: "#fff",
  },
  memberDetails: {
    flex: 1,
  },
  memberName: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: Colors.light.text,
  },
  memberEmail: {
    fontSize: 13,
    color: Colors.light.textSecondary,
    marginTop: 2,
  },
  inputContainer: {
    gap: 8,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.light.background,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  input: {
    flex: 1,
    fontSize: 18,
    fontWeight: "600" as const,
    color: Colors.light.text,
  },
  calculatedAmount: {
    fontSize: 14,
    color: Colors.light.textSecondary,
    fontWeight: "500" as const,
  },
  autoFillButton: {
    backgroundColor: Colors.light.tint + "20",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginTop: 16,
    borderWidth: 1,
    borderColor: Colors.light.tint,
  },
  autoFillButtonText: {
    fontSize: 16,
    fontWeight: "600" as const,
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
