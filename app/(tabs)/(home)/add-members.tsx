import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Platform,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useState, useEffect } from "react";
import { useRouter, useLocalSearchParams, Stack } from "expo-router";
import { Check, X, Search } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { User, EventMember } from "@/types";
import Colors from "@/constants/colors";
import { Image } from "expo-image";

export default function AddMembersScreen() {
  const router = useRouter();
  const { eventId } = useLocalSearchParams<{ eventId: string }>();
  const { searchUsers, addEventMember, getEventMembers, currentUser } =
    useApp();

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [existingMembers, setExistingMembers] = useState<EventMember[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);

  // Load existing members
  useEffect(() => {
    const loadMembers = async () => {
      try {
        const members = await getEventMembers(eventId!);
        // Map EventMemberDTO to EventMember
        const mappedMembers: EventMember[] = members.map((m: any) => ({
          id: m.id,
          eventId: m.eventId,
          userId: m.userId,
          role: m.role,
          joinedAt: m.joinedAt,
          user: m.user ? {
            id: m.user.id,
            email: m.user.email,
            name: m.user.displayName,
          } : undefined,
        }));
        setExistingMembers(mappedMembers);
      } catch (error) {
        console.error("Failed to load members:", error);
      }
    };
    loadMembers();
  }, [eventId]);

  // Search with debounce
  useEffect(() => {
    const timeoutId = setTimeout(async () => {
      if (searchQuery.trim().length >= 2) {
        setSearching(true);
        try {
          const results = await searchUsers(searchQuery.trim());
          // Filter out existing members and current user
          const existingIds = existingMembers.map((m) => m.userId);
          const filtered = results.filter(
            (u) => !existingIds.includes(u.id) && u.id !== currentUser?.id
          );
          setSearchResults(filtered);
        } catch (error: any) {
          console.error("Search error:", error);
        } finally {
          setSearching(false);
        }
      } else {
        setSearchResults([]);
      }
    }, 500); // Debounce 500ms

    return () => clearTimeout(timeoutId);
  }, [searchQuery, existingMembers]);

  const toggleUser = (userId: string) => {
    setSelectedUsers((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const handleAddMembers = async () => {
    if (selectedUsers.length === 0) {
      Alert.alert("Error", "Please select at least one member");
      return;
    }

    setLoading(true);
    try {
      // Add members one by one
      for (const userId of selectedUsers) {
        await addEventMember(eventId!, userId);
      }

      Alert.alert(
        "Success",
        `Added ${selectedUsers.length} ${
          selectedUsers.length === 1 ? "member" : "members"
        } successfully!`,
        [{ text: "OK", onPress: () => router.back() }]
      );
    } catch (error: any) {
      console.error("Add members error:", error);
      Alert.alert("Error", error.message || "Failed to add members");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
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
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Add Members</Text>
        <Text style={styles.subtitle}>Search and add people to this event</Text>

        {/* Search Input */}
        <View style={styles.searchContainer}>
          <Search size={20} color={Colors.light.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by email or name...\"
            placeholderTextColor={Colors.light.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searching && (
            <ActivityIndicator size="small" color={Colors.light.primary} />
          )}
        </View>

        {/* Search Results or Instructions */}
        {searchQuery.trim().length === 0 && (
          <View style={styles.instructionBox}>
            <Text style={styles.instructionText}>
              Type at least 2 characters to search for users
            </Text>
          </View>
        )}

        {searchQuery.trim().length > 0 && searchQuery.trim().length < 2 && (
          <View style={styles.instructionBox}>
            <Text style={styles.instructionText}>
              Keep typing... (min 2 characters)
            </Text>
          </View>
        )}

        <View style={styles.usersList}>
          {searchResults.map((user) => {
            const isSelected = selectedUsers.includes(user.id);

            return (
              <TouchableOpacity
                key={user.id}
                style={[styles.userCard, isSelected && styles.userCardSelected]}
                onPress={() => toggleUser(user.id)}
                activeOpacity={0.7}
              >
                <View style={styles.userAvatarPlaceholder}>
                  <Text style={styles.userAvatarText}>
                    {(user.name || user.email).charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.userInfo}>
                  <Text style={styles.userName}>{user.name || "No Name"}</Text>
                  <Text style={styles.userEmail}>{user.email}</Text>
                </View>
                {isSelected && (
                  <View style={styles.checkIcon}>
                    <Check size={20} color="#fff" />
                  </View>
                )}
              </TouchableOpacity>
            );
          })}

          {searchQuery.trim().length >= 2 &&
            !searching &&
            searchResults.length === 0 && (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>
                  No users found matching {searchQuery}
                </Text>
                <Text style={styles.emptySubtext}>
                  Try searching with a different email or name
                </Text>
              </View>
            )}
        </View>
      </ScrollView>

      {selectedUsers.length > 0 && (
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.addButton, loading && styles.addButtonDisabled]}
            onPress={handleAddMembers}
            disabled={loading}
            activeOpacity={0.8}
          >
            <Text style={styles.addButtonText}>
              {loading
                ? "Adding..."
                : `Add ${selectedUsers.length} ${
                    selectedUsers.length === 1 ? "Member" : "Members"
                  }`}
            </Text>
          </TouchableOpacity>
        </View>
      )}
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
  searchContainer: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: "#fff",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 20,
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
    }),
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: Colors.light.text,
  },
  instructionBox: {
    backgroundColor: Colors.light.primary + "10",
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  instructionText: {
    fontSize: 14,
    color: Colors.light.textSecondary,
    textAlign: "center" as const,
  },
  title: {
    fontSize: 28,
    fontWeight: "700" as const,
    color: Colors.light.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.light.textSecondary,
    marginBottom: 24,
  },
  usersList: {
    gap: 12,
  },
  userCard: {
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 2,
    borderColor: "transparent",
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
  userCardSelected: {
    borderColor: Colors.light.tint,
    backgroundColor: Colors.light.tint + "10",
  },
  userAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  userAvatarPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.light.tint,
    justifyContent: "center",
    alignItems: "center",
  },
  userAvatarText: {
    fontSize: 20,
    fontWeight: "700" as const,
    color: "#fff",
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: Colors.light.text,
    marginBottom: 2,
  },
  userEmail: {
    fontSize: 13,
    color: Colors.light.textSecondary,
  },
  checkIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.light.tint,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 48,
  },
  emptyText: {
    fontSize: 16,
    color: Colors.light.textSecondary,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: Colors.light.textSecondary,
  },
  footer: {
    padding: 20,
    paddingBottom: Platform.select({ ios: 34, default: 20 }),
    backgroundColor: Colors.light.backgroundElevated,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  addButton: {
    backgroundColor: Colors.light.tint,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
  },
  addButtonDisabled: {
    opacity: 0.6,
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: "#fff",
  },
});
