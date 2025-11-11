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
import { Calendar, X, Camera, Image as ImageIcon, Trash2 } from "lucide-react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useApp } from "@/contexts/AppContext";
import Colors from "@/constants/colors";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { API_BASE_URL } from "@/services/api";

export default function EditEventScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    eventId: string;
    name: string;
    description: string;
    date: string;
    image: string;
  }>();
  
  const { updateEvent, loadingEvents, uploadEventImage } = useApp();
  
  const [name, setName] = useState(params.name || "");
  const [description, setDescription] = useState(params.description || "");
  const [eventDate, setEventDate] = useState(new Date(params.date || new Date()));
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [eventImage, setEventImage] = useState<string | null>(params.image || null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageChanged, setImageChanged] = useState(false);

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
        setImageChanged(true);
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
        setImageChanged(true);
      }
    } catch (error) {
      console.error("Gallery error:", error);
      Alert.alert("Error", "Failed to pick image");
    }
  };

  const removeImage = () => {
    setEventImage(null);
    setImageChanged(true);
  };

  const handleUpdate = async () => {
    if (!name.trim()) {
      Alert.alert("Error", "Please enter an event name");
      return;
    }

    let uploadedImageUrl: string | undefined;

    try {
      // STEP 1: Upload new image if changed
      if (imageChanged && eventImage && !eventImage.startsWith("http")) {
        try {
          console.log("📤 Uploading new event image:", eventImage);
          setUploadingImage(true);
          uploadedImageUrl = await uploadEventImage(eventImage);
          console.log("✅ Event image uploaded successfully:", uploadedImageUrl);
        } catch (uploadError: any) {
          console.error("❌ Event image upload failed:", uploadError);
          
          const shouldContinue = await new Promise<boolean>((resolve) => {
            Alert.alert(
              "Image Upload Failed",
              `Failed to upload image: ${uploadError.message}\n\nDo you want to update the event without changing the image?`,
              [
                { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
                { text: "Continue", onPress: () => resolve(true) },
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

      // STEP 2: Update event
      const dateString = eventDate.toISOString();

      const updateData: any = {
        name: name.trim(),
        description: description.trim() || undefined,
        date: dateString,
      };

      // Add image URL if changed
      if (imageChanged) {
        if (uploadedImageUrl) {
          updateData.image = uploadedImageUrl;
        } else if (!eventImage) {
          updateData.image = "";
        }
      }

      await updateEvent(params.eventId, updateData);

      Alert.alert("Success", "Event updated successfully!", [
        { 
          text: "OK", 
          onPress: () => {
            // Dismiss edit modal and go back to event detail
            router.dismissAll();
            router.push(`/(tabs)/(home)/event/${params.eventId}`);
          }
        },
      ]);
    } catch (error: any) {
      console.error("Update event error:", error);
      Alert.alert("Error", error.message || "Failed to update event");
    }
  };

  // Get display image URL
  const getDisplayImageUrl = () => {
    if (!eventImage) return null;
    if (eventImage.startsWith("http")) return eventImage;
    if (eventImage.startsWith("/uploads")) return `${API_BASE_URL}${eventImage}`;
    return eventImage; // Local URI
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Stack.Screen
        options={{
          title: "Edit Event",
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

          {/* Event Image */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Event Image (Optional)</Text>
            
            {getDisplayImageUrl() ? (
              <View style={styles.imagePreviewContainer}>
                <Image
                  source={{ uri: getDisplayImageUrl()! }}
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
            styles.updateButton,
            (loadingEvents || uploadingImage) && styles.updateButtonDisabled,
          ]}
          onPress={handleUpdate}
          activeOpacity={0.8}
          disabled={loadingEvents || uploadingImage}
        >
          {uploadingImage ? (
            <Text style={styles.updateButtonText}>Uploading Image...</Text>
          ) : loadingEvents ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.updateButtonText}>Update Event</Text>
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
  footer: {
    padding: 20,
    paddingBottom: Platform.select({ ios: 34, default: 20 }),
    backgroundColor: Colors.light.backgroundElevated,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  updateButton: {
    backgroundColor: Colors.light.tint,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
  },
  updateButtonDisabled: {
    opacity: 0.6,
  },
  updateButtonText: {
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
});
