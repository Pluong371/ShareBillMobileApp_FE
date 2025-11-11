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
import {
  DollarSign,
  X,
  Check,
  Calendar,
  Camera,
  Image as ImageIcon,
  Trash2,
  Users,
  ChevronRight,
  Tag,
} from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import type { EventMemberResponse } from "@/services/events";
import Colors from "@/constants/colors";
import { Image } from "expo-image";
import { formatCurrency } from "@/utils/format";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as ImagePicker from "expo-image-picker";
import { BILL_CATEGORIES, getCategoryInfo } from "@/constants/categories";
import type { BillCategory } from "@/types/api";

export default function CreateBillScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    eventId: string;
    returnSplitType?: string;
    returnCustomSplits?: string;
    returnItems?: string;
    // Preserve form state
    name?: string;
    description?: string;
    amount?: string;
    paidBy?: string;
    selectedMembers?: string;
    billDate?: string;
    billImage?: string;
  }>();
  const { eventId } = params;
  const {
    createBill,
    getEventMembers,
    currentUser,
    loadingBills,
    uploadBillImage,
  } = useApp();

  const [members, setMembers] = useState<EventMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState(params.name || "");
  const [description, setDescription] = useState(params.description || "");
  const [amount, setAmount] = useState(params.amount || "");
  const [displayAmount, setDisplayAmount] = useState(
    params.amount ? Number(params.amount).toLocaleString("vi-VN") : ""
  );
  const [paidBy, setPaidBy] = useState(params.paidBy || currentUser?.id || "");
  const [selectedMembers, setSelectedMembers] = useState<string[]>(
    params.selectedMembers ? JSON.parse(params.selectedMembers) : []
  );

  // New state for date picker
  const [billDate, setBillDate] = useState(
    params.billDate ? new Date(params.billDate) : new Date()
  );
  const [showDatePicker, setShowDatePicker] = useState(false);

  // New state for image picker
  const [billImage, setBillImage] = useState<string | null>(
    params.billImage || null
  );
  const [uploadingImage, setUploadingImage] = useState(false);

  // Category state
  const [category, setCategory] = useState<BillCategory>("other");
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);

  // Split configuration state
  const [splitType, setSplitType] = useState<
    "equal" | "percentage" | "custom" | "itemized"
  >("equal");
  const [percentages, setPercentages] = useState<Record<string, number>>({});
  const [customAmounts, setCustomAmounts] = useState<Record<string, number>>(
    {}
  );
  const [items, setItems] = useState<
    Array<{
      name: string;
      price: number;
      quantity: number;
      assignedTo: string[];
    }>
  >([]);

  // Form validation errors
  const [errors, setErrors] = useState<{
    name?: string;
    amount?: string;
    members?: string;
  }>({});

  // Load event members
  useEffect(() => {
    const loadMembers = async () => {
      try {
        const membersData = await getEventMembers(eventId!);
        setMembers(membersData);
        // Auto-select current user as payer and all members to split (only if not already set from params)
        if (!params.paidBy && currentUser?.id) {
          setPaidBy(currentUser.id);
        }
        if (!params.selectedMembers || params.selectedMembers === "[]") {
          setSelectedMembers(membersData.map((m) => m.userId));
        }
      } catch (error) {
        console.error("Failed to load members:", error);
        Alert.alert("Error", "Failed to load event members");
      } finally {
        setLoading(false);
      }
    };
    loadMembers();
  }, [eventId]);

  // Handle return data from split screens
  useEffect(() => {
    if (params.returnSplitType) {
      setSplitType(params.returnSplitType as any);

      if (params.returnCustomSplits) {
        const customSplits = JSON.parse(params.returnCustomSplits);
        if (params.returnSplitType === "percentage") {
          const percentagesObj: Record<string, number> = {};
          customSplits.forEach((split: any) => {
            percentagesObj[split.userId] = split.percentage || 0;
          });
          setPercentages(percentagesObj);
        } else if (params.returnSplitType === "custom") {
          const amountsObj: Record<string, number> = {};
          customSplits.forEach((split: any) => {
            amountsObj[split.userId] = split.amount || 0;
          });
          setCustomAmounts(amountsObj);
        }
      }

      if (params.returnItems) {
        const itemsData = JSON.parse(params.returnItems);
        setItems(itemsData);
      }
    }
  }, [params.returnSplitType, params.returnCustomSplits, params.returnItems]);

  const toggleMember = (memberId: string) => {
    setSelectedMembers((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId]
    );
    // Clear member error when selection changes
    if (errors.members) {
      setErrors((prev) => ({ ...prev, members: undefined }));
    }
  };

  // Format currency input with thousand separators
  const formatAmountInput = (text: string) => {
    // Remove all non-numeric characters
    const numericValue = text.replace(/[^0-9]/g, "");

    if (numericValue === "") {
      setAmount("");
      setDisplayAmount("");
      return;
    }

    // Store numeric value for API
    setAmount(numericValue);

    // Format with thousand separators for display
    const formatted = Number(numericValue).toLocaleString("vi-VN");
    setDisplayAmount(formatted);

    // Clear amount error when user types
    if (errors.amount) {
      setErrors((prev) => ({ ...prev, amount: undefined }));
    }
  };

  // Handle date change
  const onDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(Platform.OS === "ios");
    if (selectedDate) {
      setBillDate(selectedDate);
    }
  };

  // Request camera permission and take photo
  const takePhoto = async () => {
    try {
      const permissionResult =
        await ImagePicker.requestCameraPermissionsAsync();

      if (!permissionResult.granted) {
        Alert.alert(
          "Permission Required",
          "Camera permission is required to take photos"
        );
        return;
      }

      setUploadingImage(true);
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: "images" as any,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setBillImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error("Camera error:", error);
      Alert.alert("Error", "Failed to take photo");
    } finally {
      setUploadingImage(false);
    }
  };

  // Request gallery permission and pick image
  const pickImage = async () => {
    try {
      const permissionResult =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permissionResult.granted) {
        Alert.alert(
          "Permission Required",
          "Gallery permission is required to select photos"
        );
        return;
      }

      setUploadingImage(true);
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: "images" as any,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setBillImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error("Image picker error:", error);
      Alert.alert("Error", "Failed to select image");
    } finally {
      setUploadingImage(false);
    }
  };

  // Show image picker options
  const showImageOptions = () => {
    Alert.alert(
      "Add Bill Image",
      "Choose an option",
      [
        { text: "Take Photo", onPress: takePhoto },
        { text: "Choose from Gallery", onPress: pickImage },
        { text: "Cancel", style: "cancel" },
      ],
      { cancelable: true }
    );
  };

  // Remove selected image
  const removeImage = () => {
    setBillImage(null);
  };

  // Validate form before submission
  const validateForm = (): boolean => {
    const newErrors: typeof errors = {};

    if (!name.trim()) {
      newErrors.name = "Bill name is required";
    }

    const totalAmount = parseFloat(amount);
    if (!amount || isNaN(totalAmount) || totalAmount <= 0) {
      newErrors.amount = "Please enter a valid amount greater than 0";
    }

    if (selectedMembers.length === 0) {
      newErrors.members = "Please select at least one member";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCreateBill = async () => {
    // Validate form
    if (!validateForm()) {
      return;
    }

    const totalAmount = parseFloat(amount);
    let uploadedImageUrl: string | undefined;

    try {
      // STEP 1: Upload image to server if exists
      if (billImage) {
        try {
          console.log("📤 Uploading image:", billImage);
          setUploadingImage(true);
          uploadedImageUrl = await uploadBillImage(billImage);
          console.log("✅ Image uploaded successfully:", uploadedImageUrl);
        } catch (uploadError: any) {
          console.error("❌ Image upload failed:", uploadError);

          // Ask user if they want to continue without image
          const shouldContinue = await new Promise<boolean>((resolve) => {
            Alert.alert(
              "Image Upload Failed",
              `Failed to upload image: ${uploadError.message}\n\nDo you want to create the bill without the image?`,
              [
                {
                  text: "Cancel",
                  style: "cancel",
                  onPress: () => resolve(false),
                },
                {
                  text: "Continue Without Image",
                  onPress: () => resolve(true),
                },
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

      // STEP 2: Map selected members to participants format
      const participants = selectedMembers.map((userId) => {
        const member = members.find((m) => m.userId === userId);
        return {
          userId,
          email: member!.user.email,
          displayName: member!.user.displayName || member!.user.email,
        };
      });

      // STEP 3: Create bill with server image URL and split configuration
      const billData: any = {
        eventId: eventId!,
        title: name.trim(),
        description: description.trim() || undefined,
        totalAmount,
        paidBy,
        participants,
        category,
        billDate: billDate.toISOString(),
        billImageUrl: uploadedImageUrl, // Use server URL, not local URI
        splitType,
      };

      // Add split-specific data based on split type
      if (splitType === "percentage" || splitType === "custom") {
        billData.customSplits = selectedMembers.map((userId) => ({
          userId,
          ...(splitType === "percentage"
            ? { percentage: percentages[userId] || 0 }
            : { amount: customAmounts[userId] || 0 }),
        }));
      } else if (splitType === "itemized") {
        billData.items = items;
      }

      console.log(
        "📝 Creating bill with data:",
        JSON.stringify({ ...billData, billImageUrl: uploadedImageUrl }, null, 2)
      );

      await createBill(billData);

      Alert.alert("Success", "Bill created successfully!", [
        {
          text: "OK",
          onPress: () => {
            // Dismiss all modals and navigate to event detail
            router.dismissAll();
            router.push(`/(tabs)/(home)/event/${eventId}`);
          },
        },
      ]);
    } catch (error: any) {
      console.error("Create bill error:", error);
      console.error("Error details:", JSON.stringify(error, null, 2));
      Alert.alert("Error", error.message || "Failed to create bill");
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
          {/* Bill Name Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Bill Name *</Text>
            <TextInput
              style={[styles.input, errors.name && styles.inputError]}
              placeholder="e.g., Dinner, Hotel, Gas"
              placeholderTextColor={Colors.light.textSecondary}
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (errors.name) {
                  setErrors((prev) => ({ ...prev, name: undefined }));
                }
              }}
              autoFocus
            />
            {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
          </View>

          {/* Date Picker */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Bill Date</Text>
            <TouchableOpacity
              style={styles.dateButton}
              onPress={() => setShowDatePicker(true)}
              activeOpacity={0.7}
            >
              <Calendar size={20} color={Colors.light.tint} />
              <Text style={styles.dateButtonText}>
                {billDate.toLocaleDateString("en-US", {
                  weekday: "short",
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </Text>
            </TouchableOpacity>
            {showDatePicker && (
              <DateTimePicker
                value={billDate}
                mode="date"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                onChange={onDateChange}
                maximumDate={new Date()}
              />
            )}
          </View>

          {/* Category Selector */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Category</Text>
            <TouchableOpacity
              style={styles.categoryButton}
              onPress={() => setShowCategoryPicker(!showCategoryPicker)}
              activeOpacity={0.7}
            >
              {(() => {
                const CategoryIcon = getCategoryInfo(category).icon;
                return (
                  <>
                    <CategoryIcon
                      size={20}
                      color={getCategoryInfo(category).color}
                    />
                    <Text style={styles.categoryButtonText}>
                      {getCategoryInfo(category).label}
                    </Text>
                    <ChevronRight
                      size={20}
                      color={Colors.light.textSecondary}
                      style={{
                        transform: [
                          { rotate: showCategoryPicker ? "90deg" : "0deg" },
                        ],
                      }}
                    />
                  </>
                );
              })()}
            </TouchableOpacity>

            {/* Category Picker Dropdown */}
            {showCategoryPicker && (
              <View style={styles.categoryPicker}>
                {BILL_CATEGORIES.map((cat) => {
                  const CategoryIcon = cat.icon;
                  return (
                    <TouchableOpacity
                      key={cat.value}
                      style={[
                        styles.categoryOption,
                        category === cat.value && styles.categoryOptionSelected,
                      ]}
                      onPress={() => {
                        setCategory(cat.value);
                        setShowCategoryPicker(false);
                      }}
                      activeOpacity={0.7}
                    >
                      <CategoryIcon size={20} color={cat.color} />
                      <Text
                        style={[
                          styles.categoryOptionText,
                          category === cat.value &&
                            styles.categoryOptionTextSelected,
                        ]}
                      >
                        {cat.label}
                      </Text>
                      {category === cat.value && (
                        <Check size={20} color={Colors.light.tint} />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {/* Image Upload Section */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Bill Image (Optional)</Text>
            <Text style={styles.helperText}>
              Add a photo of the receipt or bill
            </Text>

            {billImage ? (
              <View style={styles.imagePreviewContainer}>
                <Image
                  source={{ uri: billImage }}
                  style={styles.imagePreview}
                  contentFit="cover"
                />
                <TouchableOpacity
                  style={styles.removeImageButton}
                  onPress={removeImage}
                  activeOpacity={0.8}
                >
                  <Trash2 size={20} color="#fff" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.changeImageButton}
                  onPress={showImageOptions}
                  activeOpacity={0.8}
                >
                  <Text style={styles.changeImageText}>Change Image</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.imageUploadButton}
                onPress={showImageOptions}
                disabled={uploadingImage}
                activeOpacity={0.7}
              >
                {uploadingImage ? (
                  <ActivityIndicator size="small" color={Colors.light.tint} />
                ) : (
                  <>
                    <View style={styles.imageUploadIconContainer}>
                      <Camera size={24} color={Colors.light.tint} />
                      <ImageIcon
                        size={24}
                        color={Colors.light.tint}
                        style={styles.galleryIcon}
                      />
                    </View>
                    <Text style={styles.imageUploadText}>
                      Take a photo or choose from gallery
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Add details about the bill..."
              placeholderTextColor={Colors.light.textSecondary}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
            />
          </View>

          {/* Total Amount Input with Currency Formatting */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Total Amount (VND) *</Text>
            <View
              style={[styles.inputWithIcon, errors.amount && styles.inputError]}
            >
              <DollarSign size={20} color={Colors.light.tint} />
              <TextInput
                style={styles.inputIcon}
                placeholder="Enter amount"
                placeholderTextColor={Colors.light.textSecondary}
                value={displayAmount}
                onChangeText={formatAmountInput}
                keyboardType="numeric"
              />
            </View>
            {errors.amount && (
              <Text style={styles.errorText}>{errors.amount}</Text>
            )}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Paid By</Text>
            {loading ? (
              <Text style={styles.loadingText}>Loading members...</Text>
            ) : (
              <View style={styles.membersList}>
                {members.map((member) => (
                  <TouchableOpacity
                    key={member.userId}
                    style={[
                      styles.paidByCard,
                      paidBy === member.userId && styles.paidByCardSelected,
                    ]}
                    onPress={() => setPaidBy(member.userId)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.memberAvatarPlaceholder}>
                      <Text style={styles.memberAvatarText}>
                        {(member.user.displayName || member.user.email)
                          .charAt(0)
                          .toUpperCase()}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.memberName,
                        paidBy === member.userId && styles.memberNameSelected,
                      ]}
                    >
                      {member.user.displayName || member.user.email}
                    </Text>
                    {paidBy === member.userId && (
                      <View style={styles.checkIconSmall}>
                        <Check size={16} color="#fff" />
                      </View>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Split With *</Text>
            <Text style={styles.helperText}>
              Select members to split this bill
            </Text>
            {errors.members && (
              <Text style={styles.errorText}>{errors.members}</Text>
            )}
            {loading ? (
              <Text style={styles.loadingText}>Loading members...</Text>
            ) : (
              <View style={styles.membersList}>
                {members.map((member) => {
                  const isSelected = selectedMembers.includes(member.userId);
                  return (
                    <TouchableOpacity
                      key={member.userId}
                      style={[
                        styles.splitCard,
                        isSelected && styles.splitCardSelected,
                      ]}
                      onPress={() => toggleMember(member.userId)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.memberAvatarPlaceholder}>
                        <Text style={styles.memberAvatarText}>
                          {(member.user.displayName || member.user.email)
                            .charAt(0)
                            .toUpperCase()}
                        </Text>
                      </View>
                      <View style={styles.memberInfo}>
                        <Text
                          style={[
                            styles.memberName,
                            isSelected && styles.memberNameSelected,
                          ]}
                        >
                          {member.user.displayName || member.user.email}
                        </Text>
                        {isSelected &&
                          amount &&
                          parseFloat(amount) > 0 &&
                          splitType === "equal" && (
                            <Text style={styles.memberShare}>
                              {formatCurrency(
                                parseFloat(amount) / selectedMembers.length
                              )}
                            </Text>
                          )}
                      </View>
                      {isSelected && (
                        <View style={styles.checkIconSmall}>
                          <Check size={16} color="#fff" />
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {/* Split Type Selection */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Split Method</Text>
            <Text style={styles.helperText}>
              Choose how to split the bill amount
            </Text>
            <TouchableOpacity
              style={styles.splitTypeButton}
              onPress={() => {
                if (!amount || parseFloat(amount) <= 0) {
                  Alert.alert(
                    "Amount Required",
                    "Please enter a bill amount first"
                  );
                  return;
                }
                if (selectedMembers.length === 0) {
                  Alert.alert(
                    "Members Required",
                    "Please select members to split with"
                  );
                  return;
                }
                // Prepare member details for navigation
                const selectedMemberDetails = members
                  .filter((m) => selectedMembers.includes(m.userId))
                  .map((m) => ({
                    userId: m.userId,
                    displayName: m.user.displayName || m.user.email,
                    email: m.user.email,
                  }));

                router.push({
                  pathname: "/(tabs)/(home)/bill/split-type-selection",
                  params: {
                    eventId,
                    // Pass all form state to preserve when coming back
                    name,
                    description,
                    amount,
                    paidBy,
                    selectedMembers: JSON.stringify(selectedMembers), // Pass IDs for state
                    selectedMemberDetails: JSON.stringify(
                      selectedMemberDetails
                    ), // Pass details for split screens
                    billDate: billDate.toISOString(),
                    billImage: billImage || "",
                    // Pass existing split configuration if already set
                    currentSplitType: splitType,
                    currentPercentages:
                      Object.keys(percentages).length > 0
                        ? JSON.stringify(percentages)
                        : undefined,
                    currentCustomAmounts:
                      Object.keys(customAmounts).length > 0
                        ? JSON.stringify(customAmounts)
                        : undefined,
                    currentItems:
                      items.length > 0 ? JSON.stringify(items) : undefined,
                  },
                });
              }}
              activeOpacity={0.7}
            >
              <View style={styles.splitTypeContent}>
                <Users size={20} color={Colors.light.tint} />
                <View style={styles.splitTypeInfo}>
                  <Text style={styles.splitTypeTitle}>
                    {splitType === "equal" && "Equal Split"}
                    {splitType === "percentage" && "Percentage Split"}
                    {splitType === "custom" && "Custom Amount"}
                    {splitType === "itemized" && "Itemized Split"}
                  </Text>
                  <Text style={styles.splitTypeSubtitle}>
                    {splitType === "equal" && "Everyone pays the same amount"}
                    {splitType === "percentage" && "Split by percentage"}
                    {splitType === "custom" && "Set custom amounts"}
                    {splitType === "itemized" && "Split by items"}
                  </Text>
                </View>
              </View>
              <ChevronRight size={20} color={Colors.light.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.createButton,
            (loading || loadingBills || uploadingImage) &&
              styles.createButtonDisabled,
          ]}
          onPress={handleCreateBill}
          disabled={loading || loadingBills || uploadingImage}
          activeOpacity={0.8}
        >
          <Text style={styles.createButtonText}>
            {uploadingImage
              ? "Uploading Image..."
              : loading || loadingBills
              ? "Creating..."
              : "Create Bill"}
          </Text>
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
    paddingBottom: 100,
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
  helperText: {
    fontSize: 13,
    color: Colors.light.textSecondary,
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
    height: 80,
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
  membersList: {
    gap: 12,
  },
  paidByCard: {
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 2,
    borderColor: Colors.light.border,
  },
  paidByCardSelected: {
    borderColor: Colors.light.tint,
    backgroundColor: Colors.light.tint + "10",
  },
  splitCard: {
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 2,
    borderColor: "transparent",
  },
  splitCardSelected: {
    borderColor: Colors.light.tint,
    backgroundColor: Colors.light.tint + "10",
  },
  memberAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  memberAvatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.light.tint,
    justifyContent: "center",
    alignItems: "center",
  },
  memberAvatarText: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: "#fff",
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 16,
    fontWeight: "500" as const,
    color: Colors.light.text,
  },
  memberNameSelected: {
    fontWeight: "600" as const,
    color: Colors.light.tint,
  },
  memberShare: {
    fontSize: 13,
    color: Colors.light.textSecondary,
    marginTop: 2,
  },
  checkIconSmall: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.light.tint,
    justifyContent: "center",
    alignItems: "center",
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
  loadingText: {
    fontSize: 14,
    color: Colors.light.textSecondary,
    padding: 16,
    textAlign: "center",
  },
  inputError: {
    borderColor: Colors.light.error,
    borderWidth: 2,
  },
  errorText: {
    fontSize: 13,
    color: Colors.light.error,
    marginTop: 4,
    fontWeight: "500" as const,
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
  categoryButton: {
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  categoryButtonText: {
    fontSize: 16,
    color: Colors.light.text,
    fontWeight: "500" as const,
    flex: 1,
  },
  categoryPicker: {
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
    marginTop: 8,
    overflow: "hidden",
  },
  categoryOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  categoryOptionSelected: {
    backgroundColor: Colors.light.tint + "10",
  },
  categoryOptionText: {
    fontSize: 15,
    color: Colors.light.text,
    fontWeight: "500" as const,
    flex: 1,
  },
  categoryOptionTextSelected: {
    color: Colors.light.tint,
    fontWeight: "600" as const,
  },
  imageUploadButton: {
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 12,
    padding: 24,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: Colors.light.border,
    borderStyle: "dashed",
    minHeight: 150,
  },
  imageUploadIconContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginBottom: 12,
  },
  galleryIcon: {
    marginLeft: 8,
  },
  imageUploadText: {
    fontSize: 14,
    color: Colors.light.textSecondary,
    textAlign: "center",
  },
  imagePreviewContainer: {
    position: "relative",
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: Colors.light.backgroundElevated,
  },
  imagePreview: {
    width: "100%",
    height: 200,
    borderRadius: 12,
  },
  removeImageButton: {
    position: "absolute",
    top: 12,
    right: 12,
    backgroundColor: Colors.light.error,
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  changeImageButton: {
    position: "absolute",
    bottom: 12,
    left: 12,
    right: 12,
    backgroundColor: Colors.light.tint,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  changeImageText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600" as const,
  },
  currencyLabel: {
    fontSize: 18,
    fontWeight: "600" as const,
    color: Colors.light.tint,
  },
  amountPreview: {
    fontSize: 13,
    color: Colors.light.success,
    marginTop: 4,
    fontWeight: "500" as const,
  },
  splitTypeButton: {
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  splitTypeContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  splitTypeInfo: {
    flex: 1,
    gap: 4,
  },
  splitTypeTitle: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: Colors.light.text,
  },
  splitTypeSubtitle: {
    fontSize: 13,
    color: Colors.light.textSecondary,
  },
});
