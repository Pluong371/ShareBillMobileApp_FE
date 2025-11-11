import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Switch,
} from "react-native";
import { useState } from "react";
import { useRouter, useLocalSearchParams, Stack } from "expo-router";
import { X, Check, Calendar, Repeat } from "lucide-react-native";
import Colors from "@/constants/colors";
import DateTimePicker from "@react-native-community/datetimepicker";
import type { RecurrenceRuleDTO } from "@/types/api";

const DAYS_OF_WEEK = [
  { label: "Sun", value: 0 },
  { label: "Mon", value: 1 },
  { label: "Tue", value: 2 },
  { label: "Wed", value: 3 },
  { label: "Thu", value: 4 },
  { label: "Fri", value: 5 },
  { label: "Sat", value: 6 },
];

export default function RecurrenceConfigScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ 
    startDate: string;
    // Form state from create-event (to preserve when going back)
    name?: string;
    description?: string;
    eventDate?: string;
    eventImage?: string;
    isRecurring?: string;
    // Existing recurrence rule (if editing)
    existingRule?: string;
  }>();
  
  // Parse existing rule if available
  const existingRule = params.existingRule ? JSON.parse(params.existingRule) as RecurrenceRuleDTO : null;
  
  const [frequency, setFrequency] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>(
    existingRule?.frequency || 'weekly'
  );
  const [interval, setInterval] = useState(existingRule?.interval?.toString() || "1");
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(existingRule?.daysOfWeek || []);
  const [dayOfMonth, setDayOfMonth] = useState(existingRule?.dayOfMonth?.toString() || "");
  const [endType, setEndType] = useState<'count' | 'date'>(
    existingRule?.count ? 'count' : 'date'
  );
  const [count, setCount] = useState(existingRule?.count?.toString() || "12");
  const [endDate, setEndDate] = useState(
    existingRule?.endDate 
      ? new Date(existingRule.endDate) 
      : new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)
  );
  const [showDatePicker, setShowDatePicker] = useState(false);

  const toggleDayOfWeek = (day: number) => {
    setDaysOfWeek((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const validateAndSave = () => {
    // Validate interval
    const intervalNum = parseInt(interval);
    if (isNaN(intervalNum) || intervalNum < 1) {
      Alert.alert("Invalid Interval", "Interval must be at least 1");
      return;
    }

    // Validate end condition
    if (endType === 'count') {
      const countNum = parseInt(count);
      if (isNaN(countNum) || countNum < 1) {
        Alert.alert("Invalid Count", "Count must be at least 1");
        return;
      }
    }

    // Validate monthly day
    if (frequency === 'monthly' && dayOfMonth) {
      const dayNum = parseInt(dayOfMonth);
      if (isNaN(dayNum) || dayNum < 1 || dayNum > 31) {
        Alert.alert("Invalid Day", "Day of month must be between 1 and 31");
        return;
      }
    }

    // Build recurrence rule
    const recurrenceRule: RecurrenceRuleDTO = {
      frequency,
      interval: intervalNum,
    };

    if (frequency === 'weekly' && daysOfWeek.length > 0) {
      recurrenceRule.daysOfWeek = daysOfWeek;
    }

    if (frequency === 'monthly' && dayOfMonth) {
      recurrenceRule.dayOfMonth = parseInt(dayOfMonth);
    }

    if (endType === 'count') {
      recurrenceRule.count = parseInt(count);
    } else {
      recurrenceRule.endDate = endDate.toISOString();
    }

    // Pass back to create-event screen using replace, preserving all form state
    router.replace({
      pathname: "/(tabs)/(home)/create-event",
      params: {
        // Preserve form state from create-event
        name: params.name,
        description: params.description,
        eventDate: params.eventDate,
        eventImage: params.eventImage,
        isRecurring: params.isRecurring,
        // Add the new recurrence rule
        recurrenceRule: JSON.stringify(recurrenceRule),
      },
    });
  };

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: "Configure Recurrence",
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
        {/* Frequency Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Frequency</Text>
          <View style={styles.frequencyButtons}>
            {[
              { label: "Daily", value: "daily" as const },
              { label: "Weekly", value: "weekly" as const },
              { label: "Monthly", value: "monthly" as const },
              { label: "Yearly", value: "yearly" as const },
            ].map((freq) => (
              <TouchableOpacity
                key={freq.value}
                style={[
                  styles.frequencyButton,
                  frequency === freq.value && styles.frequencyButtonActive,
                ]}
                onPress={() => setFrequency(freq.value)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.frequencyButtonText,
                    frequency === freq.value && styles.frequencyButtonTextActive,
                  ]}
                >
                  {freq.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Interval */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Repeat Every
          </Text>
          <View style={styles.intervalRow}>
            <TextInput
              style={styles.intervalInput}
              value={interval}
              onChangeText={(text) => setInterval(text.replace(/[^0-9]/g, ""))}
              keyboardType="number-pad"
              maxLength={2}
            />
            <Text style={styles.intervalLabel}>
              {frequency === 'daily' && (interval === "1" ? "day" : "days")}
              {frequency === 'weekly' && (interval === "1" ? "week" : "weeks")}
              {frequency === 'monthly' && (interval === "1" ? "month" : "months")}
              {frequency === 'yearly' && (interval === "1" ? "year" : "years")}
            </Text>
          </View>
        </View>

        {/* Days of Week (for weekly) */}
        {frequency === 'weekly' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>On These Days (Optional)</Text>
            <Text style={styles.sectionSubtitle}>
              Select specific days or leave empty for every week
            </Text>
            <View style={styles.daysRow}>
              {DAYS_OF_WEEK.map((day) => (
                <TouchableOpacity
                  key={day.value}
                  style={[
                    styles.dayButton,
                    daysOfWeek.includes(day.value) && styles.dayButtonActive,
                  ]}
                  onPress={() => toggleDayOfWeek(day.value)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.dayButtonText,
                      daysOfWeek.includes(day.value) && styles.dayButtonTextActive,
                    ]}
                  >
                    {day.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Day of Month (for monthly) */}
        {frequency === 'monthly' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>On Day (Optional)</Text>
            <Text style={styles.sectionSubtitle}>
              Specific day of month (1-31) or leave empty for same day as start date
            </Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., 1, 15, 31"
              placeholderTextColor={Colors.light.textSecondary}
              value={dayOfMonth}
              onChangeText={(text) => setDayOfMonth(text.replace(/[^0-9]/g, ""))}
              keyboardType="number-pad"
              maxLength={2}
            />
          </View>
        )}

        {/* End Condition */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>End Condition</Text>
          <View style={styles.endTypeRow}>
            <TouchableOpacity
              style={[
                styles.endTypeButton,
                endType === 'count' && styles.endTypeButtonActive,
              ]}
              onPress={() => setEndType('count')}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.endTypeButtonText,
                  endType === 'count' && styles.endTypeButtonTextActive,
                ]}
              >
                After # of times
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.endTypeButton,
                endType === 'date' && styles.endTypeButtonActive,
              ]}
              onPress={() => setEndType('date')}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.endTypeButtonText,
                  endType === 'date' && styles.endTypeButtonTextActive,
                ]}
              >
                On specific date
              </Text>
            </TouchableOpacity>
          </View>

          {endType === 'count' ? (
            <View style={styles.countRow}>
              <Text style={styles.countLabel}>Number of occurrences:</Text>
              <TextInput
                style={styles.countInput}
                value={count}
                onChangeText={(text) => setCount(text.replace(/[^0-9]/g, ""))}
                keyboardType="number-pad"
                maxLength={3}
              />
            </View>
          ) : (
            <TouchableOpacity
              style={styles.dateButton}
              onPress={() => setShowDatePicker(true)}
              activeOpacity={0.7}
            >
              <Calendar size={20} color={Colors.light.tint} />
              <Text style={styles.dateButtonText}>
                {endDate.toLocaleDateString("en-US", {
                  weekday: "short",
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Preview */}
        <View style={[styles.section, styles.previewSection]}>
          <Text style={styles.previewTitle}>Preview</Text>
          <Text style={styles.previewText}>
            {`Repeats ${interval === "1" ? "" : `every ${interval} `}${frequency}${interval === "1" ? "" : ""}${
              frequency === 'weekly' && daysOfWeek.length > 0
                ? ` on ${daysOfWeek.map(d => DAYS_OF_WEEK[d].label).join(", ")}`
                : ""
            }${
              frequency === 'monthly' && dayOfMonth
                ? ` on day ${dayOfMonth}`
                : ""
            }, ${endType === 'count' ? `for ${count} occurrences` : `until ${endDate.toLocaleDateString()}`}`}
          </Text>
        </View>
      </ScrollView>

      {showDatePicker && (
        <DateTimePicker
          value={endDate}
          mode="date"
          display="default"
          onChange={(event, selectedDate) => {
            setShowDatePicker(false);
            if (selectedDate) {
              setEndDate(selectedDate);
            }
          }}
          minimumDate={new Date()}
        />
      )}

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.saveButton}
          onPress={validateAndSave}
          activeOpacity={0.8}
        >
          <Check size={20} color="#fff" />
          <Text style={styles.saveButtonText}>Save Recurrence</Text>
        </TouchableOpacity>
      </View>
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
    paddingBottom: 100,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: Colors.light.text,
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: Colors.light.textSecondary,
    marginBottom: 12,
  },
  frequencyButtons: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  frequencyButton: {
    flex: 1,
    minWidth: "45%",
    padding: 14,
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.light.border,
    alignItems: "center",
  },
  frequencyButtonActive: {
    backgroundColor: Colors.light.tint + "15",
    borderColor: Colors.light.tint,
  },
  frequencyButtonText: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: Colors.light.text,
  },
  frequencyButtonTextActive: {
    color: Colors.light.tint,
  },
  intervalRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  intervalInput: {
    width: 80,
    height: 56,
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
    fontSize: 24,
    fontWeight: "600" as const,
    color: Colors.light.text,
    textAlign: "center",
  },
  intervalLabel: {
    fontSize: 18,
    fontWeight: "500" as const,
    color: Colors.light.text,
  },
  daysRow: {
    flexDirection: "row",
    gap: 8,
  },
  dayButton: {
    flex: 1,
    aspectRatio: 1,
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.light.border,
    justifyContent: "center",
    alignItems: "center",
  },
  dayButtonActive: {
    backgroundColor: Colors.light.tint,
    borderColor: Colors.light.tint,
  },
  dayButtonText: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: Colors.light.text,
  },
  dayButtonTextActive: {
    color: "#fff",
  },
  input: {
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: Colors.light.text,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  endTypeRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  endTypeButton: {
    flex: 1,
    padding: 12,
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.light.border,
    alignItems: "center",
  },
  endTypeButtonActive: {
    backgroundColor: Colors.light.tint + "15",
    borderColor: Colors.light.tint,
  },
  endTypeButtonText: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: Colors.light.text,
  },
  endTypeButtonTextActive: {
    color: Colors.light.tint,
  },
  countRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  countLabel: {
    fontSize: 15,
    color: Colors.light.text,
    flex: 1,
  },
  countInput: {
    width: 80,
    height: 48,
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
    fontSize: 18,
    fontWeight: "600" as const,
    color: Colors.light.text,
    textAlign: "center",
  },
  dateButton: {
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  dateButtonText: {
    fontSize: 16,
    color: Colors.light.text,
    fontWeight: "500" as const,
    flex: 1,
  },
  previewSection: {
    backgroundColor: Colors.light.tint + "10",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.light.tint + "30",
  },
  previewTitle: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: Colors.light.tint,
    marginBottom: 8,
  },
  previewText: {
    fontSize: 15,
    lineHeight: 22,
    color: Colors.light.text,
  },
  footer: {
    padding: 20,
    paddingBottom: 34,
    backgroundColor: Colors.light.backgroundElevated,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
  },
  saveButton: {
    backgroundColor: Colors.light.tint,
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: "#fff",
  },
});
