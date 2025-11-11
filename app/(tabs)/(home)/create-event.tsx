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
  ActivityIndicator,
} from "react-native";
import { useState, useEffect } from "react";
import { useRouter, useLocalSearchParams, Stack } from "expo-router";
import { Calendar, X, Camera, Image as ImageIcon, Trash2, Repeat, ChevronRight } from "lucide-react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useApp } from "@/contexts/AppContext";
import Colors from "@/constants/colors";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import type { RecurrenceRuleDTO } from "@/types/api";

export default function CreateEventScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ 
    recurrenceRule?: string;
    // Form state preservation
    name?: string;
    description?: string;
    eventDate?: string;
    eventImage?: string;
    isRecurring?: string;
  }>();
  const { createEvent, loadingEvents, uploadEventImage } = useApp();
  
  // Initialize state from params to preserve data across navigation
  const [name, setName] = useState(params.name || "");
  const [description, setDescription] = useState(params.description || "");
  const [eventDate, setEventDate] = useState(
    params.eventDate ? new Date(params.eventDate) : new Date()
  );
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [eventImage, setEventImage] = useState<string | null>(params.eventImage || null);
  const [uploadingImage, setUploadingImage] = useState(false);
  
  // Recurring event state
  const [isRecurring, setIsRecurring] = useState(params.isRecurring === "true");
  const [recurrenceRule, setRecurrenceRule] = useState<RecurrenceRuleDTO | null>(null);

  // Handle return from recurrence config screen
  useEffect(() => {
    if (params.recurrenceRule) {
      try {
        const rule = JSON.parse(params.recurrenceRule);
        setRecurrenceRule(rule);
        setIsRecurring(true);
      } catch (error) {
        console.error("Failed to parse recurrence rule:", error);
      }
    }
  }, [params.recurrenceRule]);
  
  const minDate = new Date();
  minDate.setDate(minDate.getDate() - 30);
  const onDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(Platform.OS === "ios");
    if (selectedDate) {
      setEventDate(selectedDate);
    }
  };

  // Image picker functions
  const takePhoto = async () => {
    try {
      const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
      
      if (permissionResult.granted === false) {
        Alert.alert("Permission required", "Camera permission is required to take photos");
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setEventImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error("Camera error:", error);
      Alert.alert("Error", "Failed to take photo");
    }
  };

  const pickImage = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (permissionResult.granted === false) {
        Alert.alert("Permission required", "Gallery permission is required to select photos");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setEventImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error("Gallery error:", error);
      Alert.alert("Error", "Failed to pick image");
    }
  };

  const removeImage = () => {
    setEventImage(null);
  };

  const handleCreate = async () => {
    if (!name.trim()) {
      Alert.alert("Error", "Please enter an event name");
      return;
    }

    // Validate recurring event configuration
    if (isRecurring && !recurrenceRule) {
      Alert.alert("Error", "Please configure the recurrence schedule");
      return;
    }

    let uploadedImageUrl: string | undefined;

    try {
      // STEP 1: Upload image if exists
      if (eventImage) {
        try {
          console.log("📤 Uploading event image:", eventImage);
          setUploadingImage(true);
          uploadedImageUrl = await uploadEventImage(eventImage);
          console.log("✅ Event image uploaded successfully:", uploadedImageUrl);
        } catch (uploadError: any) {
          console.error("❌ Event image upload failed:", uploadError);
          
          const shouldContinue = await new Promise<boolean>((resolve) => {
            Alert.alert(
              "Image Upload Failed",
              `Failed to upload image: ${uploadError.message}\n\nDo you want to create the event without the image?`,
              [
                { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
                { text: "Continue Without Image", onPress: () => resolve(true) },
              ]
            );
          });

          if (!shouldContinue) {
            return;
          }
        } finally {
          setUploadingImage(false);
        }
      }

      // STEP 2: Create event with uploaded image URL and recurrence data
      const dateString = eventDate.toISOString();

      const eventData: any = {
        name: name.trim(),
        description: description.trim() || undefined,
        date: dateString,
        image: uploadedImageUrl || undefined,
      };

      // Add recurring event data if enabled
      if (isRecurring && recurrenceRule) {
        eventData.isRecurring = true;
        eventData.recurrenceRule = recurrenceRule;
      }

      const newEvent = await createEvent(eventData);

      console.log("Event created:", newEvent);
      Alert.alert("Success", "Event created successfully!", [
        { 
          text: "OK", 
          onPress: () => {
            // Dismiss all modals and navigate to home screen
            router.dismissAll();
            router.push("/(tabs)/(home)");
          }
        },
      ]);
    } catch (error: any) {
      console.error("Create event error:", error);
      Alert.alert("Error", error.message || "Failed to create event");
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Stack.Screen
        options={{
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
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Event Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Beach Weekend, Birthday Party"
              placeholderTextColor={Colors.light.textSecondary}
              value={name}
              onChangeText={setName}
              autoFocus
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Add details about the event..."
              placeholderTextColor={Colors.light.textSecondary}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Date *</Text>
            <TouchableOpacity
              style={styles.dateButton}
              onPress={() => setShowDatePicker(true)}
              activeOpacity={0.7}
            >
              <Calendar size={20} color={Colors.light.tint} />
              <Text style={styles.dateButtonText}>
                {eventDate.toLocaleDateString("en-US", {
                  weekday: "short",
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Recurring Event Toggle */}
          <View style={styles.inputGroup}>
            <View style={styles.toggleRow}>
              <View style={styles.toggleLabel}>
                <Repeat size={20} color={Colors.light.tint} />
                <Text style={styles.label}>Recurring Event</Text>
              </View>
              <TouchableOpacity
                style={[styles.toggle, isRecurring && styles.toggleActive]}
                onPress={() => {
                  setIsRecurring(!isRecurring);
                  if (isRecurring) {
                    setRecurrenceRule(null);
                  }
                }}
                activeOpacity={0.7}
              >
                <View style={[styles.toggleThumb, isRecurring && styles.toggleThumbActive]} />
              </TouchableOpacity>
            </View>
            {isRecurring && (
              <Text style={styles.helperText}>
                This event will repeat on a schedule
              </Text>
            )}
          </View>

          {/* Recurrence Configuration */}
          {isRecurring && (
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Recurrence Schedule *</Text>
              <TouchableOpacity
                style={styles.configButton}
                onPress={() => {
                  router.push({
                    pathname: "/(tabs)/(home)/event/recurrence-config",
                    params: {
                      startDate: eventDate.toISOString(),
                      // Preserve all form state when navigating
                      name,
                      description,
                      eventDate: eventDate.toISOString(),
                      eventImage: eventImage || "",
                      isRecurring: isRecurring.toString(),
                      // Pass existing recurrence rule if already configured
                      existingRule: recurrenceRule ? JSON.stringify(recurrenceRule) : undefined,
                    },
                  });
                }}
                activeOpacity={0.7}
              >
                <View style={styles.configButtonContent}>
                  <Repeat size={18} color={Colors.light.tint} />
                  <View style={styles.configButtonText}>
                    <Text style={styles.configButtonTitle}>
                      {recurrenceRule 
                        ? `${recurrenceRule.frequency.charAt(0).toUpperCase() + recurrenceRule.frequency.slice(1)} - ${recurrenceRule.count ? `${recurrenceRule.count} times` : 'Until ' + new Date(recurrenceRule.endDate!).toLocaleDateString()}`
                        : 'Configure Recurrence'}
                    </Text>
                    <Text style={styles.configButtonSubtitle}>
                      {recurrenceRule 
                        ? 'Tap to modify schedule'
                        : 'Set how often this event repeats'}
                    </Text>
                  </View>
                </View>
                <ChevronRight size={20} color={Colors.light.textSecondary} />
              </TouchableOpacity>
              {!recurrenceRule && (
                <Text style={styles.errorText}>
                  Please configure the recurrence schedule
                </Text>
              )}
            </View>
          )}

          {/* Event Image */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Event Image (Optional)</Text>
            
            {eventImage ? (
              <View style={styles.imagePreviewContainer}>
                <Image
                  source={{ uri: eventImage }}
                  style={styles.imagePreview}
                  contentFit="cover"
                />
                <TouchableOpacity
                  style={styles.removeImageButton}
                  onPress={removeImage}
                  activeOpacity={0.7}
                >
                  <Trash2 size={20} color="#fff" />
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.imagePickerButtons}>
                <TouchableOpacity
                  style={styles.imagePickerButton}
                  onPress={takePhoto}
                  activeOpacity={0.7}
                >
                  <Camera size={20} color={Colors.light.tint} />
                  <Text style={styles.imagePickerButtonText}>Camera</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.imagePickerButton}
                  onPress={pickImage}
                  activeOpacity={0.7}
                >
                  <ImageIcon size={20} color={Colors.light.tint} />
                  <Text style={styles.imagePickerButtonText}>Gallery</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      {showDatePicker && (
        <DateTimePicker
          value={eventDate}
          mode="date"
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onChange={onDateChange}
          minimumDate={minDate}
        />
      )}

      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.createButton,
            (loadingEvents || uploadingImage) && styles.createButtonDisabled,
          ]}
          onPress={handleCreate}
          activeOpacity={0.8}
          disabled={loadingEvents || uploadingImage}
        >
          {uploadingImage ? (
            <Text style={styles.createButtonText}>Uploading Image...</Text>
          ) : loadingEvents ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.createButtonText}>Create Event</Text>
          )}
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  form: {
    gap: 24,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: Colors.light.text,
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
  textArea: {
    height: 100,
    textAlignVertical: "top",
  },
  inputWithIcon: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  inputIcon: {
    flex: 1,
    fontSize: 16,
    color: Colors.light.text,
  },
  footer: {
    padding: 20,
    paddingBottom: Platform.select({ ios: 34, default: 20 }),
    backgroundColor: Colors.light.backgroundElevated,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  createButton: {
    backgroundColor: Colors.light.tint,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
  },
  createButtonDisabled: {
    opacity: 0.6,
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: "#fff",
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
  // Image Picker Styles
  imagePickerButtons: {
    flexDirection: "row",
    gap: 12,
  },
  imagePickerButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 16,
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.light.tint + "30",
  },
  imagePickerButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.light.tint,
  },
  imagePreviewContainer: {
    position: "relative",
    borderRadius: 12,
    overflow: "hidden",
  },
  imagePreview: {
    width: "100%",
    height: 200,
    backgroundColor: Colors.light.backgroundElevated,
  },
  removeImageButton: {
    position: "absolute",
    top: 12,
    right: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.light.error,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  // Recurring Event Styles
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  toggleLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  toggle: {
    width: 52,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.light.border,
    padding: 2,
    justifyContent: "center",
  },
  toggleActive: {
    backgroundColor: Colors.light.tint,
  },
  toggleThumb: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  toggleThumbActive: {
    alignSelf: "flex-end",
  },
  helperText: {
    fontSize: 13,
    color: Colors.light.textSecondary,
    marginTop: 4,
  },
  configButton: {
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  configButtonContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  configButtonText: {
    flex: 1,
    gap: 4,
  },
  configButtonTitle: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: Colors.light.text,
  },
  configButtonSubtitle: {
    fontSize: 13,
    color: Colors.light.textSecondary,
  },
  errorText: {
    fontSize: 13,
    color: Colors.light.error,
    marginTop: 4,
  },
});
