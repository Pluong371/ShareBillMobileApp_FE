import React, { useState, useCallback } from "react";
import {
  StyleSheet,
  Text,
  View,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Mail, ArrowLeft, CheckCircle } from "lucide-react-native";
import { TouchableOpacity } from "react-native";
import Colors from "@/constants/colors";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { useErrorHandler } from "@/hooks/useErrorHandler";
import authService from "@/services/auth";

export default function ForgotPasswordScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { handleError } = useErrorHandler({
    title: "Password Reset Failed",
  });

  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<{ email?: string }>({});

  const validateForm = useCallback((): boolean => {
    const newErrors: { email?: string } = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email.trim()) {
      newErrors.email = "Email is required";
    } else if (!emailRegex.test(email)) {
      newErrors.email = "Please enter a valid email";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [email]);

  const handleForgotPassword = useCallback(async () => {
    if (!validateForm()) return;

    setIsLoading(true);
    try {
      await authService.forgotPassword(email.trim());
      setSubmitted(true);

      // Auto-redirect after 3 seconds
      setTimeout(() => {
        router.replace("/(auth)/login");
      }, 3000);
    } catch (error: any) {
      handleError(error);
    } finally {
      setIsLoading(false);
    }
  }, [email, validateForm, router, handleError]);

  const handleBackToLogin = useCallback(() => {
    router.back();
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
          <Text style={styles.successTitle}>Check Your Email</Text>
          <Text style={styles.successMessage}>
            We've sent a password reset link to:
          </Text>
          <Text style={styles.emailDisplay}>{email}</Text>
          <Text style={styles.successDetails}>
            The link will expire in 1 hour. If you don't see the email, check
            your spam folder.
          </Text>
          <Button
            title="Back to Login"
            onPress={handleBackToLogin}
            fullWidth
            style={styles.button}
          />
        </View>
      </View>
    );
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
          <TouchableOpacity
            onPress={handleBackToLogin}
            style={styles.backButton}
            disabled={isLoading}
          >
            <ArrowLeft size={24} color={Colors.light.tint} />
          </TouchableOpacity>

          <View style={styles.logoContainer}>
            <Mail size={48} color={Colors.light.tint} />
          </View>

          <Text style={styles.title}>Reset Password</Text>
          <Text style={styles.subtitle}>
            Enter your email and we'll send you a link to reset your password
          </Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <Input
            label="Email Address"
            placeholder="Enter your email"
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              if (errors.email) setErrors({ email: undefined });
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            editable={!isLoading}
            error={errors.email}
            leftIcon={<Mail size={20} color={Colors.light.textSecondary} />}
          />

          <Button
            title="Send Reset Link"
            onPress={handleForgotPassword}
            disabled={isLoading}
            loading={isLoading}
            fullWidth
            style={styles.submitButton}
          />

          <View style={styles.backToLoginContainer}>
            <Text style={styles.backToLoginText}>Remember your password? </Text>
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
  backButton: {
    alignSelf: "flex-start",
    padding: 8,
    marginBottom: 16,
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
    fontSize: 14,
    color: Colors.light.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  form: {
    flex: 1,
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
  emailDisplay: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: Colors.light.tint,
    marginBottom: 24,
  },
  successDetails: {
    fontSize: 14,
    color: Colors.light.textSecondary,
    textAlign: "center",
    marginBottom: 32,
    lineHeight: 20,
  },
  button: {
    marginTop: 8,
  },
});
