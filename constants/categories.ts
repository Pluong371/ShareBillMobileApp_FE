/**
 * Bill Category Constants
 * Vietnamese labels and icons for bill categories
 */

import { BillCategory } from "@/types/api";
import {
  Utensils,
  Car,
  Gamepad2,
  ShoppingBag,
  Zap,
  Heart,
  Plane,
  GraduationCap,
  MoreHorizontal,
} from "lucide-react-native";

export interface CategoryInfo {
  value: BillCategory;
  label: string;
  icon: any;
  color: string;
}

export const BILL_CATEGORIES: CategoryInfo[] = [
  {
    value: "food",
    label: "Ăn uống",
    icon: Utensils,
    color: "#EF4444", // Red
  },
  {
    value: "transport",
    label: "Di chuyển",
    icon: Car,
    color: "#3B82F6", // Blue
  },
  {
    value: "entertainment",
    label: "Giải trí",
    icon: Gamepad2,
    color: "#8B5CF6", // Purple
  },
  {
    value: "shopping",
    label: "Mua sắm",
    icon: ShoppingBag,
    color: "#EC4899", // Pink
  },
  {
    value: "utilities",
    label: "Hóa đơn/Tiện ích",
    icon: Zap,
    color: "#F59E0B", // Amber
  },
  {
    value: "healthcare",
    label: "Sức khỏe",
    icon: Heart,
    color: "#10B981", // Green
  },
  {
    value: "travel",
    label: "Du lịch",
    icon: Plane,
    color: "#06B6D4", // Cyan
  },
  {
    value: "education",
    label: "Giáo dục",
    icon: GraduationCap,
    color: "#6366F1", // Indigo
  },
  {
    value: "other",
    label: "Khác",
    icon: MoreHorizontal,
    color: "#6B7280", // Gray
  },
];

/**
 * Get category info by value
 */
export const getCategoryInfo = (category: string): CategoryInfo => {
  return (
    BILL_CATEGORIES.find((cat) => cat.value === category) ||
    BILL_CATEGORIES[BILL_CATEGORIES.length - 1] // Default to "other"
  );
};

/**
 * Get category label by value
 */
export const getCategoryLabel = (category: string): string => {
  return getCategoryInfo(category).label;
};

/**
 * Get category color by value
 */
export const getCategoryColor = (category: string): string => {
  return getCategoryInfo(category).color;
};

/**
 * Get category icon by value
 */
export const getCategoryIcon = (category: string): any => {
  return getCategoryInfo(category).icon;
};

/**
 * Chart colors for analytics (matching category colors)
 */
export const CATEGORY_CHART_COLORS = BILL_CATEGORIES.map((cat) => cat.color);

