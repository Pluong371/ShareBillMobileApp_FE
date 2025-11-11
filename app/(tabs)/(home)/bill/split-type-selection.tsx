import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { useRouter, useLocalSearchParams, Stack } from "expo-router";
import { X, Users, Percent, DollarSign, ShoppingCart } from "lucide-react-native";
import Colors from "@/constants/colors";

export default function SplitTypeSelectionScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    eventId: string;
    name: string;
    amount: string;
    description?: string;
    paidBy: string;
    selectedMembers: string;
    selectedMemberDetails: string;
    billDate: string;
    billImage?: string;
    // Current split configuration (if already set)
    currentSplitType?: string;
    currentPercentages?: string;
    currentCustomAmounts?: string;
    currentItems?: string;
  }>();

  const handleSelectSplitType = (splitType: 'equal' | 'percentage' | 'custom' | 'itemized') => {
    if (splitType === 'equal') {
      // Navigate back with equal split type using replace
      router.replace({
        pathname: `/(tabs)/(home)/create-bill`,
        params: {
          ...params, // Preserve all form state
          returnSplitType: 'equal',
        },
      });
    } else if (splitType === 'percentage' || splitType === 'custom') {
      router.push({
        pathname: '/(tabs)/(home)/bill/custom-split',
        params: { 
          ...params, 
          splitType,
          // Pass current data if switching between percentage/custom
          existingSplits: splitType === 'percentage' 
            ? params.currentPercentages 
            : params.currentCustomAmounts,
        },
      });
    } else if (splitType === 'itemized') {
      router.push({
        pathname: '/(tabs)/(home)/bill/itemized-split',
        params: {
          ...params,
          existingItems: params.currentItems,
        },
      });
    }
  };

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: "Choose Split Type",
          headerRight: () => (
            <TouchableOpacity onPress={() => router.back()}>
              <X size={24} color={Colors.light.text} />
            </TouchableOpacity>
          ),
        }}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.headerTitle}>How do you want to split this bill?</Text>
        <Text style={styles.headerSubtitle}>
          Choose the method that best fits your needs
        </Text>

        <View style={styles.optionsContainer}>
          {/* Equal Split */}
          <TouchableOpacity
            style={styles.optionCard}
            onPress={() => handleSelectSplitType('equal')}
            activeOpacity={0.7}
          >
            <View style={[styles.iconContainer, { backgroundColor: Colors.light.tint + "20" }]}>
              <Users size={28} color={Colors.light.tint} />
            </View>
            <View style={styles.optionContent}>
              <Text style={styles.optionTitle}>Equal Split</Text>
              <Text style={styles.optionDescription}>
                Split the bill equally among all participants
              </Text>
              <Text style={styles.optionExample}>
                Example: $100 ÷ 4 people = $25 each
              </Text>
            </View>
          </TouchableOpacity>

          {/* Percentage Split */}
          <TouchableOpacity
            style={styles.optionCard}
            onPress={() => handleSelectSplitType('percentage')}
            activeOpacity={0.7}
          >
            <View style={[styles.iconContainer, { backgroundColor: "#FF9500" + "20" }]}>
              <Percent size={28} color="#FF9500" />
            </View>
            <View style={styles.optionContent}>
              <Text style={styles.optionTitle}>Percentage Split</Text>
              <Text style={styles.optionDescription}>
                Assign a percentage to each participant
              </Text>
              <Text style={styles.optionExample}>
                Example: Alice 50%, Bob 30%, Carol 20%
              </Text>
            </View>
          </TouchableOpacity>

          {/* Custom Amount Split */}
          <TouchableOpacity
            style={styles.optionCard}
            onPress={() => handleSelectSplitType('custom')}
            activeOpacity={0.7}
          >
            <View style={[styles.iconContainer, { backgroundColor: "#34C759" + "20" }]}>
              <DollarSign size={28} color="#34C759" />
            </View>
            <View style={styles.optionContent}>
              <Text style={styles.optionTitle}>Custom Amount</Text>
              <Text style={styles.optionDescription}>
                Set a specific amount for each participant
              </Text>
              <Text style={styles.optionExample}>
                Example: Alice $40, Bob $35, Carol $25
              </Text>
            </View>
          </TouchableOpacity>

          {/* Itemized Split */}
          <TouchableOpacity
            style={styles.optionCard}
            onPress={() => handleSelectSplitType('itemized')}
            activeOpacity={0.7}
          >
            <View style={[styles.iconContainer, { backgroundColor: "#FF3B30" + "20" }]}>
              <ShoppingCart size={28} color="#FF3B30" />
            </View>
            <View style={styles.optionContent}>
              <Text style={styles.optionTitle}>Itemized Split</Text>
              <Text style={styles.optionDescription}>
                Split by individual items on the bill
              </Text>
              <Text style={styles.optionExample}>
                Example: Alice: Pizza $20, Bob: Pasta $15
              </Text>
            </View>
          </TouchableOpacity>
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "700" as const,
    color: Colors.light.text,
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 16,
    color: Colors.light.textSecondary,
    marginBottom: 24,
  },
  optionsContainer: {
    gap: 16,
  },
  optionCard: {
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 16,
    padding: 20,
    flexDirection: "row",
    gap: 16,
    borderWidth: 2,
    borderColor: Colors.light.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  optionContent: {
    flex: 1,
    gap: 6,
  },
  optionTitle: {
    fontSize: 18,
    fontWeight: "600" as const,
    color: Colors.light.text,
  },
  optionDescription: {
    fontSize: 14,
    color: Colors.light.textSecondary,
    lineHeight: 20,
  },
  optionExample: {
    fontSize: 13,
    color: Colors.light.tint,
    fontStyle: "italic" as const,
    marginTop: 4,
  },
});
