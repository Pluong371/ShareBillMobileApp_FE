import api from "./api";
import type {
  UpdateProfileDTO,
  UpdateSettingsDTO,
  ChangePasswordDTO,
  UserStatsResponse,
  UploadAvatarResponse,
  UserDTO,
} from "@/types/api";
import type { User } from "@/types";

/**
 * Maps UserDTO from API to User type used in the app
 */
const mapUserDTOToUser = (userDTO: UserDTO): User => {
  return {
    id: userDTO.id,
    name: userDTO.displayName || userDTO.email.split("@")[0],
    email: userDTO.email,
    phone: userDTO.phoneNumber || undefined,
    avatar: userDTO.avatarUrl || undefined,
    preferredCurrency: userDTO.preferredCurrency || "VND",
    notificationSettings: userDTO.notificationSettings || {
      pushEnabled: true,
      emailEnabled: true,
    },
    privacySettings: userDTO.privacySettings || {
      profileVisible: true,
    },
  };
};

class UsersService {
  /**
   * Upload user avatar
   */
  async uploadAvatar(imageUri: string): Promise<string> {
    try {
      const formData = new FormData();

      const filename = imageUri.split("/").pop() || "avatar.jpg";
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : "image/jpeg";

      formData.append("avatar", {
        uri: imageUri,
        name: filename,
        type: type,
      } as any);

      const response = await api.post<UploadAvatarResponse>(
        "/users/upload-avatar",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      return response.avatarUrl;
    } catch (error: any) {
      console.error("Upload avatar error:", error);
      throw new Error(
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Failed to upload avatar"
      );
    }
  }

  /**
   * Update user profile
   */
  async updateProfile(
    userId: string,
    data: UpdateProfileDTO
  ): Promise<UserDTO> {
    try {
      const response = await api.put<{
        success: boolean;
        user: UserDTO;
        message: string;
      }>(`/users/${userId}/profile`, data);

      return response.user;
    } catch (error: any) {
      console.error("Update profile error:", error);
      throw new Error(
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Failed to update profile"
      );
    }
  }

  /**
   * Update user settings
   */
  async updateSettings(
    userId: string,
    data: UpdateSettingsDTO
  ): Promise<UserDTO> {
    try {
      const response = await api.put<{
        success: boolean;
        user: UserDTO;
        message: string;
      }>(`/users/${userId}/settings`, data);

      return response.user;
    } catch (error: any) {
      console.error("Update settings error:", error);
      throw new Error(
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Failed to update settings"
      );
    }
  }

  /**
   * Change password
   */
  async changePassword(userId: string, data: ChangePasswordDTO): Promise<void> {
    try {
      await api.put<{
        success: boolean;
        message: string;
      }>(`/users/${userId}/password`, data);
    } catch (error: any) {
      console.error("Change password error:", error);
      throw new Error(
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Failed to change password"
      );
    }
  }

  /**
   * Get user statistics
   */
  async getUserStats(userId: string): Promise<UserStatsResponse["stats"]> {
    try {
      const response = await api.get<UserStatsResponse>(
        `/users/${userId}/stats`
      );
      return response.stats;
    } catch (error: any) {
      console.error("Get user stats error:", error);
      throw new Error(
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Failed to fetch user statistics"
      );
    }
  }

  /**
   * Delete user account
   */
  async deleteAccount(userId: string, password: string): Promise<void> {
    try {
      await api.delete<{
        success: boolean;
        message: string;
      }>(`/users/${userId}`, { data: { password } });
    } catch (error: any) {
      console.error("Delete account error:", error);
      throw new Error(
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Failed to delete account"
      );
    }
  }

  /**
   * Search users by email or display name
   */
  async searchUsers(query: string): Promise<User[]> {
    try {
      if (!query || query.trim().length === 0) {
        return [];
      }

      const response = await api.get<{
        success: boolean;
        users: UserDTO[];
        count: number;
      }>(`/users/search/${encodeURIComponent(query.trim())}`);

      // Map UserDTO[] to User[]
      return (response.users || []).map(mapUserDTOToUser);
    } catch (error: any) {
      console.error("Search users error:", error);
      throw new Error(
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Failed to search users"
      );
    }
  }

  /**
   * Get all users
   */
  async getAllUsers(): Promise<User[]> {
    try {
      const response = await api.get<{
        success: boolean;
        users: UserDTO[];
        count: number;
      }>("/users");

      // Map UserDTO[] to User[]
      return (response.users || []).map(mapUserDTOToUser);
    } catch (error: any) {
      console.error("Get all users error:", error);
      throw new Error(
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Failed to fetch users"
      );
    }
  }
}

export default new UsersService();
