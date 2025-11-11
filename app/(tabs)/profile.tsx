import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Platform,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { User, Settings, LogOut, ChevronRight, TrendingUp, Calendar, Receipt, DollarSign } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import Colors from "@/constants/colors";
import { Image } from "expo-image";
import { Stack, useRouter } from "expo-router";
import { useState, useEffect } from "react";
import usersService from "@/services/users";
import { formatCurrency } from "@/utils/format";
import { API_BASE_URL } from "@/services/api";
import type { UserStatsDTO } from "@/types/api";

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { currentUser, logout } = useApp();
  const router = useRouter();

  const [stats, setStats] = useState<UserStatsDTO | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    if (currentUser) {
      loadStats();
    }
  }, [currentUser]);

  const loadStats = async () => {
    if (!currentUser) return;

    try {
      setLoadingStats(true);
      const userStats = await usersService.getUserStats(currentUser.id);
      setStats(userStats);
    } catch (error: any) {
      console.error('Load stats error:', error);
    } finally {
      setLoadingStats(false);
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Logout",
          style: "destructive",
          onPress: async () => {
            try {
              await logout();
              router.replace("/(auth)/login");
            } catch (err) {
              Alert.alert("Error", "Failed to logout. Please try again.");
            }
          },
        },
      ]
    );
  };

  const menuItems = [
    {
      icon: User,
      label: "Edit Profile",
      onPress: () => router.push("/(tabs)/(home)/edit-profile"),
    },
    {
      icon: Settings,
      label: "Settings",
      onPress: () => router.push("/(tabs)/(home)/settings"),
    },
    {
      icon: LogOut,
      label: "Log Out",
      onPress: handleLogout,
      danger: true,
    },
  ];

  if (!currentUser) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={[styles.header, { paddingTop: insets.top + 20 }]}>
        <Text style={styles.headerTitle}>Profile</Text>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.profileCard}>
          <View style={styles.avatarContainer}>
            {currentUser.avatar ? (
              <Image
                source={{
                  uri: currentUser.avatar.startsWith('http')
                    ? currentUser.avatar
                    : `${API_BASE_URL}${currentUser.avatar}`,
                }}
                style={styles.avatar}
                contentFit="cover"
              />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarText}>
                  {currentUser.name.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
          </View>
          <Text style={styles.name}>{currentUser.name}</Text>
          <Text style={styles.email}>{currentUser.email}</Text>
        </View>

        {/* Statistics */}
        {loadingStats ? (
          <View style={styles.statsLoading}>
            <ActivityIndicator size="large" color={Colors.light.tint} />
            <Text style={styles.statsLoadingText}>Loading statistics...</Text>
          </View>
        ) : stats ? (
          <View style={styles.statsContainer}>
            <View style={styles.statsGrid}>
              <View style={styles.statCard}>
                <View style={styles.statIconContainer}>
                  <Calendar size={24} color={Colors.light.tint} />
                </View>
                <Text style={styles.statValue}>{stats.eventsCreated}</Text>
                <Text style={styles.statLabel}>Events Created</Text>
              </View>

              <View style={styles.statCard}>
                <View style={styles.statIconContainer}>
                  <TrendingUp size={24} color={Colors.light.tint} />
                </View>
                <Text style={styles.statValue}>{stats.activeEvents}</Text>
                <Text style={styles.statLabel}>Active Events</Text>
              </View>

              <View style={styles.statCard}>
                <View style={styles.statIconContainer}>
                  <Receipt size={24} color={Colors.light.tint} />
                </View>
                <Text style={styles.statValue}>{stats.billsPaid}/{stats.totalBills}</Text>
                <Text style={styles.statLabel}>Bills Paid</Text>
              </View>

              <View style={styles.statCard}>
                <View style={styles.statIconContainer}>
                  <DollarSign size={24} color={Colors.light.tint} />
                </View>
                <Text style={styles.statValue}>{formatCurrency(stats.totalSpent)}</Text>
                <Text style={styles.statLabel}>Total Spent</Text>
              </View>
            </View>

            {stats.totalOwed > 0 && (
              <View style={styles.owedBanner}>
                <Text style={styles.owedText}>
                  You owe: <Text style={styles.owedAmount}>{formatCurrency(stats.totalOwed)}</Text>
                </Text>
              </View>
            )}
          </View>
        ) : null}

        <View style={styles.menu}>
          {menuItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={styles.menuItem}
              onPress={item.onPress}
              activeOpacity={0.7}
            >
              <View style={styles.menuItemLeft}>
                <View
                  style={[
                    styles.menuIconContainer,
                    item.danger && styles.menuIconContainerDanger,
                  ]}
                >
                  <item.icon
                    size={20}
                    color={item.danger ? Colors.light.error : Colors.light.tint}
                  />
                </View>
                <Text
                  style={[
                    styles.menuItemText,
                    item.danger && styles.menuItemTextDanger,
                  ]}
                >
                  {item.label}
                </Text>
              </View>
              <ChevronRight size={20} color={Colors.light.textSecondary} />
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.version}>Version 1.0.0</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: Colors.light.backgroundElevated,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: "700" as const,
    color: Colors.light.text,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  profileCard: {
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    marginBottom: 20,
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
  avatarContainer: {
    marginBottom: 16,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.light.tint,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: 40,
    fontWeight: "700" as const,
    color: "#fff",
  },
  name: {
    fontSize: 24,
    fontWeight: "700" as const,
    color: Colors.light.text,
    marginBottom: 4,
  },
  email: {
    fontSize: 14,
    color: Colors.light.textSecondary,
  },
  menu: {
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 20,
    overflow: "hidden",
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
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  menuItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  menuIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.light.tint + "15",
    justifyContent: "center",
    alignItems: "center",
  },
  menuIconContainerDanger: {
    backgroundColor: Colors.light.error + "15",
  },
  menuItemText: {
    fontSize: 16,
    fontWeight: "500" as const,
    color: Colors.light.text,
  },
  menuItemTextDanger: {
    color: Colors.light.error,
  },
  version: {
    textAlign: "center",
    fontSize: 12,
    color: Colors.light.textSecondary,
    marginTop: 32,
  },
  statsLoading: {
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 20,
    padding: 40,
    alignItems: "center",
    marginBottom: 20,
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
  statsLoadingText: {
    marginTop: 12,
    fontSize: 14,
    color: Colors.light.textSecondary,
  },
  statsContainer: {
    marginBottom: 20,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  statCard: {
    flex: 1,
    minWidth: "47%",
    backgroundColor: Colors.light.backgroundElevated,
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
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
  statIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.light.tint + "15",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  statValue: {
    fontSize: 24,
    fontWeight: "700" as const,
    color: Colors.light.text,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.light.textSecondary,
    textAlign: "center",
  },
  owedBanner: {
    backgroundColor: Colors.light.error + "15",
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: Colors.light.error + "30",
  },
  owedText: {
    fontSize: 14,
    color: Colors.light.text,
    textAlign: "center",
  },
  owedAmount: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: Colors.light.error,
  },
});
