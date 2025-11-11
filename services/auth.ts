import AsyncStorage from "@react-native-async-storage/async-storage";
import api from "./api";
import { User } from "@/types";
import { Platform } from "react-native";

export interface RegisterData {
  email: string;
  password: string;
  displayName: string;
  phoneNumber?: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  token: string;
  user: {
    id: string;
    email: string;
    displayName: string;
    phoneNumber: string;
    createdAt: string;
    avatarUrl?: string;
    preferredCurrency?: string;
    notificationSettings?: {
      pushEnabled: boolean;
      emailEnabled: boolean;
    };
    privacySettings?: {
      profileVisible: boolean;
    };
    resetPasswordToken?: string;
    resetPasswordExpires?: string;
  };
}

class AuthService {
  async register(data: RegisterData): Promise<User> {
    try {
      // Call backend register API
      const response: AuthResponse = await api.post("/auth/register", data);

      // Store token
      await AsyncStorage.setItem("token", response.token);
      await AsyncStorage.setItem("userId", response.user.id);

      // Map to User type
      const user: User = {
        id: response.user.id,
        name: response.user.displayName || "",
        email: response.user.email,
        phone: response.user.phoneNumber || undefined,
        avatar: response.user.avatarUrl || undefined,
        preferredCurrency: response.user.preferredCurrency || "VND",
        notificationSettings: response.user.notificationSettings || {
          pushEnabled: true,
          emailEnabled: true,
        },
        privacySettings: response.user.privacySettings || {
          profileVisible: true,
        },
      };

      // Store user data
      await AsyncStorage.setItem("user", JSON.stringify(user));

      return user;
    } catch (error: any) {
      console.error("Register error:", error);
      throw new Error(
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Registration failed. Please try again."
      );
    }
  }

  async login(data: LoginData): Promise<User> {
    try {
      if (__DEV__) {
        console.log("Starting login process...");
      }

      // Call backend login API
      const response: AuthResponse = await api.post("/auth/login", data);

      // Store token
      await AsyncStorage.setItem("token", response.token);
      await AsyncStorage.setItem("userId", response.user.id);

      // Map to User type
      const user: User = {
        id: response.user.id,
        name: response.user.displayName || response.user.email.split("@")[0],
        email: response.user.email,
        phone: response.user.phoneNumber || undefined,
        avatar: response.user.avatarUrl || undefined,
        preferredCurrency: response.user.preferredCurrency || "VND",
        notificationSettings: response.user.notificationSettings || {
          pushEnabled: true,
          emailEnabled: true,
        },
        privacySettings: response.user.privacySettings || {
          profileVisible: true,
        },
      };

      // Store user data
      await AsyncStorage.setItem("user", JSON.stringify(user));

      if (__DEV__) {
        console.log("Login successful");
      }

      return user;
    } catch (error: any) {
      if (__DEV__) {
        console.error("Login error details:", {
          message: error.message,
          response: error.response?.data,
          status: error.response?.status,
        });
      }

      // Provide more specific error messages
      if (error.response) {
        // Backend API errors
        const status = error.response.status;
        const errorMessage =
          error.response.data?.error || error.response.data?.message;

        if (status === 401) {
          throw new Error(errorMessage || "Invalid email or password.");
        } else if (status === 404) {
          throw new Error(
            "Backend server not found. Please check your network settings."
          );
        } else if (status >= 500) {
          throw new Error("Server error. Please try again later.");
        }
        throw new Error(errorMessage || "Login failed. Please try again.");
      } else if (error.request) {
        // Network errors (no response received)
        throw new Error(
          "Cannot connect to server. Please check:\n1. Backend server is running\n2. Network connection\n3. API URL is correct"
        );
      }

      throw new Error(
        error.message || "Login failed. Please check your credentials."
      );
    }
  }

  async logout(): Promise<void> {
    try {
      await AsyncStorage.multiRemove(["token", "userId", "user"]);
      if (
        Platform.OS === "web" &&
        typeof window !== "undefined" &&
        typeof CustomEvent !== "undefined"
      ) {
        window.dispatchEvent(new CustomEvent("auth-expired"));
        console.log("Auth expired event dispatched");
      }
    } catch (error) {
      console.error("Logout error:", error);
      throw error;
    }
  }

  async getCurrentUser(): Promise<User | null> {
    try {
      const userJson = await AsyncStorage.getItem("user");
      if (userJson) {
        return JSON.parse(userJson);
      }
      return null;
    } catch (error) {
      console.error("Get current user error:", error);
      return null;
    }
  }

  /**
   * Fetch current user profile from backend and update local storage
   * Use this to refresh user data after profile updates
   */
  async fetchCurrentUser(): Promise<User | null> {
    try {
      const response = await api.get<{
        success: boolean;
        user: {
          id: string;
          email: string;
          displayName: string;
          phoneNumber: string;
          avatarUrl?: string;
          preferredCurrency?: string;
          notificationSettings?: {
            pushEnabled: boolean;
            emailEnabled: boolean;
          };
          privacySettings?: {
            profileVisible: boolean;
          };
        };
        message: string;
      }>("/auth/profile");

      // Map to User type
      const user: User = {
        id: response.user.id,
        name: response.user.displayName || response.user.email.split("@")[0],
        email: response.user.email,
        phone: response.user.phoneNumber || undefined,
        avatar: response.user.avatarUrl || undefined,
        preferredCurrency: response.user.preferredCurrency || "VND",
        notificationSettings: response.user.notificationSettings || {
          pushEnabled: true,
          emailEnabled: true,
        },
        privacySettings: response.user.privacySettings || {
          profileVisible: true,
        },
      };

      // Update AsyncStorage with fresh data
      await AsyncStorage.setItem("user", JSON.stringify(user));

      return user;
    } catch (error) {
      console.error("Fetch current user error:", error);
      return null;
    }
  }

  async getToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem("token");
    } catch (error) {
      console.error("Get token error:", error);
      return null;
    }
  }

  async isAuthenticated(): Promise<boolean> {
    try {
      const token = await this.getToken();
      return !!token;
    } catch (error) {
      return false;
    }
  }

  /**
   * Request password reset via email
   */
  async forgotPassword(email: string): Promise<void> {
    try {
      const response = await api.post("/auth/forgot-password", { email });

      if (__DEV__) {
        console.log("Forgot password request sent:", response);
      }
    } catch (error: any) {
      if (__DEV__) {
        console.error("Forgot password error:", error);
      }

      throw new Error(
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Failed to send password reset email"
      );
    }
  }

  /**
   * Reset password with token
   */
  async resetPassword(token: string, newPassword: string): Promise<User> {
    try {
      if (__DEV__) {
        console.log("Starting password reset...");
      }

      const response: AuthResponse = await api.post("/auth/reset-password", {
        token,
        newPassword,
      });

      // Store token
      await AsyncStorage.setItem("token", response.token);
      await AsyncStorage.setItem("userId", response.user.id);

      // Map to User type
      const user: User = {
        id: response.user.id,
        name: response.user.displayName || response.user.email.split("@")[0],
        email: response.user.email,
        phone: response.user.phoneNumber || undefined,
        avatar: response.user.avatarUrl || undefined,
        preferredCurrency: response.user.preferredCurrency || "VND",
        notificationSettings: response.user.notificationSettings || {
          pushEnabled: true,
          emailEnabled: true,
        },
        privacySettings: response.user.privacySettings || {
          profileVisible: true,
        },
      };

      // Store user data
      await AsyncStorage.setItem("user", JSON.stringify(user));

      if (__DEV__) {
        console.log("Password reset successful");
      }

      return user;
    } catch (error: any) {
      if (__DEV__) {
        console.error("Reset password error details:", {
          message: error.message,
          response: error.response?.data,
          status: error.response?.status,
        });
      }

      // Provide more specific error messages
      if (error.response) {
        const status = error.response.status;
        const errorMessage =
          error.response.data?.error || error.response.data?.message;

        if (status === 400) {
          throw new Error(
            errorMessage ||
              "Password reset token is invalid or has expired. Please request a new one."
          );
        } else if (status >= 500) {
          throw new Error("Server error. Please try again later.");
        }
        throw new Error(
          errorMessage || "Password reset failed. Please try again."
        );
      } else if (error.request) {
        throw new Error(
          "Cannot connect to server. Please check:\n1. Backend server is running\n2. Network connection\n3. API URL is correct"
        );
      }

      throw new Error(error.message || "Password reset failed.");
    }
  }
}

export default new AuthService();
