import apiClient from '@/lib/apiClient';

export interface Customer {
  id: string;
  email: string;
  full_name: string;
  phone_number: string;
  is_staff: boolean;
  is_active: boolean;
}

export const customerService = {
  /**
   * Admin: List all registered/guest customers with optional searching and pagination.
   */
  async getCustomers(params?: { search?: string; page?: number }): Promise<{ count: number; results: Customer[] }> {
    const response = await apiClient.get('/auth/admin/customers/', { params });
    const payload = response.data.data;
    
    // Safely parse potentially paginated response envelopes
    if (payload && Array.isArray(payload)) {
      return { count: payload.length, results: payload };
    }
    if (payload && typeof payload === 'object' && Array.isArray(payload.results)) {
      return {
        count: typeof payload.count === 'number' ? payload.count : payload.results.length,
        results: payload.results,
      };
    }
    return { count: 0, results: [] };
  },

  /**
   * Admin: Toggle a customer's active/blocked status.
   */
  async toggleCustomerActive(id: string): Promise<Customer> {
    const response = await apiClient.post(`/auth/admin/customers/${id}/toggle-active/`);
    return response.data.data.user;
  },

  /**
   * Admin: Export all customer directory details as a CSV sheet.
   */
  async exportCustomersCsv(params?: { search?: string }): Promise<Blob> {
    const response = await apiClient.get('/auth/admin/customers/export-csv/', {
      params,
      responseType: 'blob',
    });
    return response.data;
  },
};

export default customerService;
