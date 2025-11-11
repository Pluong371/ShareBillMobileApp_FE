import React, { useState, useCallback, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Lock, Eye, EyeOff, CheckCircle } from "lucide-react-native";
import { TouchableOpacity } from "react-native";
import Colors from "@/constants/colors";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { useErrorHandler } from "@/hooks/useErrorHandler";
import authService from "@/services/auth";
import { useApp } from "@/contexts/AppContext";

export default function ResetPasswordScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams();
  const { handleError } = useErrorHandler({
    title: "Password Reset Failed",
  });
  const { setUser } = useApp();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<{
    newPassword?: string;
    confirmPassword?: string;
    form?: string;
  }>({});

  const token = params.token as string;

  useEffect(() => {
    if (!token) {
      handleError(
        new Error(
          "Invalid reset link. Please request a new password reset."
        )
      );
      setTimeout(() => {
        router.replace("/(auth)/forgot-password");
      }, 2000);
    }
  }, [token, router, handleError]);

  const validateForm = useCallback((): boolean => {
    const newErrors: typeof errors = {};

    if (!newPassword) {
      newErrors.newPassword = "Password is required";
    } else if (newPassword.length < 6) {
      newErrors.newPassword = "Password must be at least 6 characters";
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = "Please confirm your password";
    } else if (confirmPassword !== newPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [newPassword, confirmPassword]);

  const handleResetPassword = useCallback(async () => {
    if (!validateForm() || !token) return;

    setIsLoading(true);
    try {
      const user = await authService.resetPassword(token, newPassword);
      setUser(user);
      setSubmitted(true);

      // Auto-redirect after 2 seconds
      setTimeout(() => {
        router.replace("/(tabs)/(home)");
      }, 2000);
    } catch (error: any) {
      handleError(error);
    } finally {
      setIsLoading(false);
    }
  }, [newPassword, token, validateForm, router, setUser, handleError]);

  const handleBackToLogin = useCallback(() => {
    router.replace("/(auth)/login");
  }, [router]);

  if (submitted) {
    return (
      <View
        style={[
          styles.container,
          {
            paddingTop: insets.top + 20,
            paddingBottom: insets.bottom + 20,
          },
        ]}
      >
        <View style={styles.successContainer}>
          <CheckCircle
            size={80}
            color={Colors.light.tint}
            strokeWidth={1.5}
          />
          <Text style={styles.successTitle}>Password Reset</Text>
          <Text style={styles.successMessage}>
            Your password has been successfully reset.
          </Text>
          <Text style={styles.successDetails}>
            You will be redirected to your dashboard momentarily.
          </Text>
        </View>
      </View>
    );
  }

  if (!token) {
    return null;
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 20,
            paddingBottom: insets.bottom + 20,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <Lock size={48} color={Colors.light.tint} />
          </View>
          <Text style={styles.title}>Create New Password</Text>
          <Text style={styles.subtitle}>
            Enter a strong password to secure your account
          </Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          {/* New Password Input */}
          <Input
            label="New Password"
            placeholder="Enter new password"
            value={newPassword}
            onChangeText={(text) => {
              setNewPassword(text);
              if (errors.newPassword)
                setErrors({ ...errors, newPassword: undefined });
            }}
            secureTextEntry={!showNewPassword}
            autoCapitalize="none"
            editable={!isLoading}
            error={errors.newPassword}
            leftIcon={<Lock size={20} color={Colors.light.textSecondary} />}
            rightIcon={
              <TouchableOpacity
                onPress={() => setShowNewPassword(!showNewPassword)}
                disabled={isLoading}
              >
                {showNewPassword ? (
                  <EyeOff size={20} color={Colors.light.textSecondary} />
                ) : (
                  <Eye size={20} color={Colors.light.textSecondary} />
                )}
              </TouchableOpacity>
            }
          />

          {/* Confirm Password Input */}
          <Input
            label="Confirm Password"
            placeholder="Confirm new password"
            value={confirmPassword}
            onChangeText={(text) => {
              setConfirmPassword(text);
              if (errors.confirmPassword)
                setErrors({ ...errors, confirmPassword: undefined });
            }}
            secureTextEntry={!showConfirmPassword}
            autoCapitalize="none"
            editable={!isLoading}
            error={errors.confirmPassword}
            leftIcon={<Lock size={20} color={Colors.light.textSecondary} />}
            rightIcon={
              <TouchableOpacity
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                disabled={isLoading}
              >
                {showConfirmPassword ? (
                  <EyeOff size={20} color={Colors.light.textSecondary} />
                ) : (
                  <Eye size={20} color={Colors.light.textSecondary} />
                )}
              </TouchableOpacity>
            }
          />

          {errors.form && (
            <Text style={styles.errorText}>{errors.form}</Text>
          )}

          {/* Submit Button */}
          <Button
            title="Reset Password"
            onPress={handleResetPassword}
            disabled={isLoading}
            loading={isLoading}
            fullWidth
            style={styles.submitButton}
          />

          {/* Back to Login */}
          <View style={styles.backToLoginContainer}>
            <Text style={styles.backToLoginText}>Know your password? </Text>
            <TouchableOpacity
              onPress={handleBackToLogin}
              disabled={isLoading}
            >
              <Text style={styles.backToLoginLink}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  header: {
    alignItems: "center",
    marginBottom: 40,
  },
  logoContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.light.tint + "20",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: "700" as const,
    color: Colors.light.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.light.textSecondary,
    textAlign: "center",
  },
  form: {
    flex: 1,
  },
  errorText: {
    color: Colors.light.error,
    fontSize: 14,
    marginTop: 8,
  },
  submitButton: {
    marginTop: 24,
  },
  backToLoginContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 24,
  },
  backToLoginText: {
    fontSize: 14,
    color: Colors.light.textSecondary,
  },
  backToLoginLink: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: Colors.light.tint,
  },
  successContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  successTitle: {
    fontSize: 28,
    fontWeight: "700" as const,
    color: Colors.light.text,
    marginTop: 24,
    marginBottom: 8,
  },
  successMessage: {
    fontSize: 16,
    color: Colors.light.textSecondary,
    textAlign: "center",
    marginBottom: 12,
  },
  successDetails: {
    fontSize: 14,
    color: Colors.light.textSecondary,
    textAlign: "center",
    marginBottom: 32,
    lineHeight: 20,
  },
});
