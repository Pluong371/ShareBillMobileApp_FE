import api from "./api";
import type {
  BillDTO,
  CreateBillDTO,
  UpdateBillDTO,
  BillsListResponse,
  BillDetailResponse,
  CreateBillResponse,
  UpdateBillResponse,
  DeleteBillResponse,
  MarkBillPaidResponse,
  CancelBillResponse,
} from "@/types/api";

// Re-export for backward compatibility
export type CreateBillData = CreateBillDTO;
export type UpdateBillData = UpdateBillDTO;
export type BillResponse = BillDTO;
export type { BillDTO } from "@/types/api";

class BillsService {
  async uploadBillImage(imageUri: string): Promise<string> {
    try {
      const formData = new FormData();
      
      const filename = imageUri.split('/').pop() || 'bill-image.jpg';
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : 'image/jpeg';

      formData.append('image', {
        uri: imageUri,
        name: filename,
        type: type,
      } as any);

      const response = await api.post<{ success: boolean; imageUrl: string }>(
        '/bills/upload-image',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );

      return response.imageUrl;
    } catch (error: any) {
      console.error('Upload image error:', error);
      throw new Error(
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          'Failed to upload image'
      );
    }
  }

  async createBill(data: CreateBillData): Promise<BillDTO> {
    try {
      const response = await api.post<CreateBillResponse>("/bills", data);

      return response.bill;
    } catch (error: any) {
      console.error("Create bill error:", error);
      throw new Error(
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Failed to create bill"
      );
    }
  }

  async getBills(
    status?: "active" | "settled" | "cancelled"
  ): Promise<BillDTO[]> {
    try {
      const params = status ? { status } : {};
      console.log("Getting bills with params:", params);
      const response = await api.get<BillsListResponse>("/bills", { params });
      console.log("Bills response:", response);

      return response.bills;
    } catch (error: any) {
      console.error("Get bills error:", error);
      throw new Error(
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Failed to fetch bills"
      );
    }
  }

  async getBillById(billId: string): Promise<BillDTO> {
    try {
      const response = await api.get<BillDetailResponse>(`/bills/${billId}`);

      return response.bill;
    } catch (error: any) {
      console.error("Get bill error:", error);
      throw new Error(
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Failed to fetch bill"
      );
    }
  }

  async markAsPaid(billId: string): Promise<BillDTO> {
    try {
      const response = await api.post<MarkBillPaidResponse>(`/bills/${billId}/pay`);

      return response.bill;
    } catch (error: any) {
      console.error("Mark paid error:", error);
      throw new Error(
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Failed to mark as paid"
      );
    }
  }

  async updateBill(billId: string, data: UpdateBillData): Promise<BillDTO> {
    try {
      const response = await api.put<UpdateBillResponse>(`/bills/${billId}`, data);

      return response.bill;
    } catch (error: any) {
      console.error("Update bill error:", error);
      throw new Error(
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Failed to update bill"
      );
    }
  }

  async deleteBill(billId: string): Promise<void> {
    try {
      await api.delete<DeleteBillResponse>(`/bills/${billId}`);
    } catch (error: any) {
      console.error("Delete bill error:", error);
      throw new Error(
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Failed to delete bill"
      );
    }
  }

  async cancelBill(billId: string): Promise<BillDTO> {
    try {
      const response = await api.patch<CancelBillResponse>(`/bills/${billId}/cancel`);

      return response.bill;
    } catch (error: any) {
      console.error("Cancel bill error:", error);
      throw new Error(
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Failed to cancel bill"
      );
    }
  }

  calculateUserBalance(
    bills: BillDTO[],
    userId: string
  ): {
    totalOwed: number;
    totalLent: number;
    netBalance: number;
  } {
    let totalOwed = 0;
    let totalLent = 0;

    bills.forEach((bill) => {
      const isPayer = bill.paidBy === userId;
      const participant = bill.participants.find((p) => p.userId === userId);

      if (participant && !participant.paid) {
        totalOwed += participant.amount;
      }

      if (isPayer) {
        const unpaidAmount = bill.participants
          .filter((p) => !p.paid && p.userId !== userId)
          .reduce((sum, p) => sum + p.amount, 0);
        totalLent += unpaidAmount;
      }
    });

    return {
      totalOwed,
      totalLent,
      netBalance: totalLent - totalOwed,
    };
  }
}

export default new BillsService();
