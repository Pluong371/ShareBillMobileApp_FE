import React from "react";
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  Platform,
} from "react-native";
import Colors from "@/constants/colors";

export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "outline" | "danger";
  size?: "small" | "medium" | "large";
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  fullWidth?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export default function Button({
  title,
  onPress,
  variant = "primary",
  size = "medium",
  disabled = false,
  loading = false,
  icon,
  fullWidth = false,
  style,
  textStyle,
}: ButtonProps) {
  const isDisabled = disabled || loading;

  const getButtonStyle = (): ViewStyle => {
    const baseStyle: ViewStyle = {
      borderRadius: 12,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
    };

    // Size styles
    switch (size) {
      case "small":
        baseStyle.paddingVertical = 10;
        baseStyle.paddingHorizontal = 16;
        break;
      case "large":
        baseStyle.paddingVertical = 16;
        baseStyle.paddingHorizontal = 24;
        break;
      default: // medium
        baseStyle.paddingVertical = 14;
        baseStyle.paddingHorizontal = 20;
    }

    // Variant styles
    switch (variant) {
      case "primary":
        baseStyle.backgroundColor = Colors.light.tint;
        break;
      case "secondary":
        baseStyle.backgroundColor = Colors.light.backgroundElevated;
        baseStyle.borderWidth = 1;
        baseStyle.borderColor = Colors.light.border;
        break;
      case "outline":
        baseStyle.backgroundColor = "transparent";
        baseStyle.borderWidth = 2;
        baseStyle.borderColor = Colors.light.tint;
        break;
      case "danger":
        baseStyle.backgroundColor = Colors.light.error;
        break;
    }

    if (isDisabled) {
      baseStyle.opacity = 0.6;
    }

    if (fullWidth) {
      baseStyle.width = "100%";
    }

    // Shadow for primary and danger variants
    if ((variant === "primary" || variant === "danger") && !isDisabled) {
      return {
        ...baseStyle,
        ...Platform.select({
          ios: {
            shadowColor:
              variant === "primary" ? Colors.light.tint : Colors.light.error,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
          },
          android: {
            elevation: 4,
          },
        }),
      };
    }

    return baseStyle;
  };

  const getTextStyle = (): TextStyle => {
    const baseStyle: TextStyle = {
      fontWeight: "600" as const,
    };

    switch (size) {
      case "small":
        baseStyle.fontSize = 14;
        break;
      case "large":
        baseStyle.fontSize = 18;
        break;
      default:
        baseStyle.fontSize = 16;
    }

    switch (variant) {
      case "primary":
      case "danger":
        baseStyle.color = "#fff";
        break;
      case "secondary":
        baseStyle.color = Colors.light.text;
        break;
      case "outline":
        baseStyle.color = Colors.light.tint;
        break;
    }

    return baseStyle;
  };

  return (
    <TouchableOpacity
      style={[getButtonStyle(), style]}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={
            variant === "outline" || variant === "secondary"
              ? Colors.light.tint
              : "#fff"
          }
        />
      ) : (
        <>
          {icon}
          <Text style={[getTextStyle(), textStyle]}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}
