/**
 * Analytics Screen
 * Displays spending analytics and statistics
 * Optimized for mobile devices
 */

import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
  Platform,
  TouchableOpacity,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import {
  TrendingUp,
  DollarSign,
  PieChart as PieChartIcon,
  Users,
  Filter,
} from "lucide-react-native";
import { PieChart } from "react-native-chart-kit";
import { getAnalytics } from "../../services/analytics";
import Colors from "@/constants/colors";
import { getCategoryInfo, CATEGORY_CHART_COLORS } from "@/constants/categories";

const { width: screenWidth } = Dimensions.get("window");

const chartConfig = {
  backgroundColor: "#ffffff",
  backgroundGradientFrom: "#ffffff",
  backgroundGradientTo: "#ffffff",
  decimalPlaces: 0,
  color: (opacity = 1) => `rgba(79, 70, 229, ${opacity})`,
  labelColor: (opacity = 1) => `rgba(107, 114, 128, ${opacity})`,
  style: {
    borderRadius: 16,
  },
};

export default function AnalyticsScreen() {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(false);
  const [analytics, setAnalytics] = useState<any>(null);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const data = await getAnalytics();
      setAnalytics(data);
    } catch (error) {
      console.error("Error fetching analytics:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading && !analytics) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4F46E5" />
        <Text style={styles.loadingText}>Đang tải dữ liệu...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={fetchAnalytics} />
      }
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}

      <LinearGradient
        colors={[Colors.light.cardGradientStart, Colors.light.background]}
        style={[styles.header, { paddingTop: insets.top }]}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Thống kê chi tiêu</Text>
          <Text style={styles.subtitle}>Phân tích dữ liệu của bạn</Text>
        </View>
      </LinearGradient>
      {analytics && (
        <>
          {/* Overview Cards */}
          <View style={styles.cardsContainer}>
            <View style={[styles.card, styles.cardPrimary]}>
              <View style={styles.cardIcon}>
                <DollarSign size={20} color="#4F46E5" />
              </View>
              <Text style={styles.cardLabel}>Tổng chi tiêu</Text>
              <Text style={styles.cardValue}>
                {analytics.overview?.totalSpent?.toLocaleString("vi-VN") || "0"}
              </Text>
              <Text style={styles.cardUnit}>đồng</Text>
            </View>

            <View style={[styles.card, styles.cardSuccess]}>
              <View style={styles.cardIcon}>
                <TrendingUp size={20} color="#10B981" />
              </View>
              <Text style={styles.cardLabel}>Số hóa đơn</Text>
              <Text style={styles.cardValue}>
                {analytics.overview?.billCount || 0}
              </Text>
              <Text style={styles.cardUnit}>hóa đơn</Text>
            </View>
          </View>

          {/* Category Breakdown */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <PieChartIcon size={18} color="#4F46E5" />
              <Text style={styles.sectionTitle}>Phân loại chi tiêu</Text>
            </View>

            {analytics.categories && analytics.categories.length > 0 ? (
              <>
                <View style={styles.chartContainer}>
                  <PieChart
                    data={analytics.categories
                      .slice(0, 9)
                      .map((cat: any, index: number) => {
                        const categoryInfo = getCategoryInfo(cat.category);
                        return {
                          name: categoryInfo.label,
                          population: cat.amount || 0,
                          color: categoryInfo.color,
                          legendFontColor: "#6B7280",
                          legendFontSize: 11,
                        };
                      })}
                    width={screenWidth - 56}
                    height={200}
                    chartConfig={chartConfig}
                    accessor="population"
                    backgroundColor="transparent"
                    paddingLeft="10"
                    absolute
                    hasLegend={false}
                  />
                </View>

                <View style={styles.categoryList}>
                  {analytics.categories.map((category: any, index: number) => {
                    const categoryInfo = getCategoryInfo(category.category);
                    const CategoryIcon = categoryInfo.icon;
                    return (
                      <View key={index} style={styles.categoryItem}>
                        <View style={styles.categoryLeft}>
                          <View
                            style={[
                              styles.categoryIconContainer,
                              { backgroundColor: categoryInfo.color + "20" },
                            ]}
                          >
                            <CategoryIcon
                              size={18}
                              color={categoryInfo.color}
                            />
                          </View>
                          <Text style={styles.categoryName}>
                            {categoryInfo.label}
                          </Text>
                        </View>
                        <View style={styles.categoryRight}>
                          <Text style={styles.categoryAmount}>
                            {category.amount.toLocaleString("vi-VN")}đ
                          </Text>
                          <View
                            style={[
                              styles.percentageBadge,
                              { backgroundColor: categoryInfo.color + "15" },
                            ]}
                          >
                            <Text
                              style={[
                                styles.categoryPercentage,
                                { color: categoryInfo.color },
                              ]}
                            >
                              {category.percentage}%
                            </Text>
                          </View>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </>
            ) : (
              <View style={styles.emptyState}>
                <PieChartIcon size={40} color="#D1D5DB" />
                <Text style={styles.emptyText}>Chưa có dữ liệu</Text>
              </View>
            )}
          </View>

          {/* Top Spenders */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Users size={18} color="#4F46E5" />
              <Text style={styles.sectionTitle}>Người chi tiêu nhiều nhất</Text>
            </View>

            {analytics.topSpenders && analytics.topSpenders.length > 0 ? (
              <View style={styles.spendersList}>
                {analytics.topSpenders.map((spender: any, index: number) => (
                  <View key={index} style={styles.spenderItem}>
                    <View
                      style={[
                        styles.rank,
                        index === 0 && styles.rankGold,
                        index === 1 && styles.rankSilver,
                        index === 2 && styles.rankBronze,
                      ]}
                    >
                      <Text
                        style={[
                          styles.rankText,
                          index <= 2 && styles.rankTextTop,
                        ]}
                      >
                        {index + 1}
                      </Text>
                    </View>
                    <View style={styles.spenderInfo}>
                      <Text style={styles.spenderName}>{spender.name}</Text>
                      <View style={styles.spenderStatsRow}>
                        <Text style={styles.spenderStats}>
                          {spender.billCount} hóa đơn
                        </Text>
                        <View style={styles.spenderDivider} />
                        <Text style={styles.spenderAmount}>
                          {spender.totalPaid.toLocaleString("vi-VN")}đ
                        </Text>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.emptyState}>
                <Users size={40} color="#D1D5DB" />
                <Text style={styles.emptyText}>Chưa có dữ liệu</Text>
              </View>
            )}
          </View>
        </>
      )}

      <View style={styles.footer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  content: {
    paddingBottom: 24,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: "#6B7280",
    fontWeight: "500",
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: Platform.OS === "ios" ? 60 : 24,
    paddingBottom: 20,
    backgroundColor: "#",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: "#FFFFFF",
  },
  cardsContainer: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  card: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 16,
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
  cardPrimary: {
    borderLeftWidth: 3,
    borderLeftColor: "#4F46E5",
  },
  cardSuccess: {
    borderLeftWidth: 3,
    borderLeftColor: "#10B981",
  },
  cardIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  cardLabel: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 8,
    fontWeight: "500",
  },
  cardValue: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 2,
  },
  cardUnit: {
    fontSize: 11,
    color: "#9CA3AF",
  },
  section: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    marginTop: 16,
    padding: 16,
    borderRadius: 16,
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
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
  },
  chartContainer: {
    alignItems: "center",
    marginVertical: 12,
    paddingVertical: 8,
  },
  categoryList: {
    marginTop: 8,
  },
  categoryItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 8,
    backgroundColor: "#F9FAFB",
    borderRadius: 10,
    marginBottom: 8,
  },
  categoryLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  categoryIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  categoryDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  categoryName: {
    fontSize: 14,
    fontWeight: "500",
    color: "#111827",
    textTransform: "capitalize",
    flex: 1,
  },
  categoryRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  categoryAmount: {
    fontSize: 13,
    fontWeight: "600",
    color: "#111827",
  },
  percentageBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    minWidth: 48,
    alignItems: "center",
  },
  categoryPercentage: {
    fontSize: 12,
    fontWeight: "600",
  },
  spendersList: {
    gap: 8,
  },
  spenderItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  rank: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#E5E7EB",
    justifyContent: "center",
    alignItems: "center",
  },
  rankGold: {
    backgroundColor: "#FCD34D",
  },
  rankSilver: {
    backgroundColor: "#D1D5DB",
  },
  rankBronze: {
    backgroundColor: "#FCA572",
  },
  rankText: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#6B7280",
  },
  rankTextTop: {
    color: "#FFFFFF",
  },
  spenderInfo: {
    flex: 1,
  },
  spenderName: {
    fontSize: 15,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 4,
  },
  spenderStatsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  spenderStats: {
    fontSize: 13,
    color: "#6B7280",
  },
  spenderDivider: {
    width: 1,
    height: 12,
    backgroundColor: "#D1D5DB",
  },
  spenderAmount: {
    fontSize: 13,
    fontWeight: "600",
    color: "#4F46E5",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 32,
    gap: 12,
  },
  emptyText: {
    fontSize: 14,
    color: "#9CA3AF",
    fontWeight: "500",
  },
  footer: {
    height: 8,
  },
});
