import axios, { AxiosInstance, AxiosRequestConfig } from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

// Base URL - update this to your backend URL
// For Android emulator use: http://10.0.2.2:3000/api
// For iOS simulator use: http://localhost:3000/api
// For physical device use: http://YOUR_COMPUTER_IP:3000/api
const BASE_URL = __DEV__
  ? process.env.EXPO_PUBLIC_API_URL || "http://10.0.2.2:3000/api" // Development (Android emulator default)
  : "https://your-production-api.com/api"; // Production

// API Base URL without /api for serving uploaded files
export const API_BASE_URL = __DEV__
  ? process.env.EXPO_PUBLIC_API_URL?.replace("/api", "") ||
    "http://10.0.2.2:3000"
  : "https://your-production-api.com";

class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: BASE_URL,
      timeout: 15000,
      headers: {
        "Content-Type": "application/json",
      },
    });

    // Request interceptor to add auth token
    this.api.interceptors.request.use(
      async (config) => {
        const token = await AsyncStorage.getItem("token");
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor for error handling
    this.api.interceptors.response.use(
      (response) => response,
      async (error) => {
        if (error.response?.status === 401) {
          // CRITICAL FIX: Token expired or invalid - clear storage and redirect
          await AsyncStorage.multiRemove(["token", "userId", "user"]);

          // Emit event for auth state change (web only)
          // The AppContext will handle the navigation
          if (
            Platform.OS === "web" &&
            typeof window !== "undefined" &&
            typeof CustomEvent !== "undefined"
          ) {
            window.dispatchEvent(new CustomEvent("auth-expired"));
          }
        }
        return Promise.reject(error);
      }
    );
  }

  async get<T = any>(url: string, config?: AxiosRequestConfig) {
    const response = await this.api.get<T>(url, config);
    return response.data;
  }

  async post<T = any>(url: string, data?: any, config?: AxiosRequestConfig) {
    const response = await this.api.post<T>(url, data, config);
    return response.data;
  }

  async put<T = any>(url: string, data?: any, config?: AxiosRequestConfig) {
    const response = await this.api.put<T>(url, data, config);
    return response.data;
  }

  async delete<T = any>(url: string, config?: AxiosRequestConfig) {
    const response = await this.api.delete<T>(url, config);
    return response.data;
  }
  async patch<T = any>(url: string, data?: any, config?: AxiosRequestConfig) {
    const response = await this.api.patch<T>(url, data, config);
    return response.data;
  }
}

export default new ApiService();
