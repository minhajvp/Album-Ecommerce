import apiClient from '@/lib/apiClient';
import { Order, AdminAnalyticsData } from '@/types/order';

export const orderService = {
  /**
   * Admin: Get all orders with optional searching, filtering, and pagination.
   */
  async getAdminOrders(params?: { search?: string; status?: string; page?: number; start_date?: string; end_date?: string }): Promise<{ count: number; results: Order[] }> {
    const response = await apiClient.get('/orders/admin/', { params });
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
   * Admin: Get details of a single order.
   */
  async getAdminOrderById(id: string): Promise<Order> {
    const response = await apiClient.get(`/orders/admin/${id}/`);
    return response.data.data;
  },

  /**
   * Admin: Transition order status using the state machine.
   */
  async updateOrderStatus(id: string, status: string): Promise<Order> {
    const response = await apiClient.patch(`/orders/admin/${id}/status/`, { status });
    return response.data.data;
  },

  /**
   * Admin: Send manual payment pending reminder email notification to the customer.
   */
  async sendPaymentReminder(id: string): Promise<any> {
    const response = await apiClient.post(`/orders/admin/${id}/send-reminder/`);
    return response.data.data;
  },

  /**
   * Admin: Fetch KPI totals, queues, recent orders and alerts logs.
   */
  async getDashboardAnalytics(): Promise<AdminAnalyticsData> {
    const response = await apiClient.get('/orders/admin/analytics/');
    return response.data.data;
  },

  /**
   * Admin: Downloads original-quality high-res assets as a Zip archive.
   */
  async downloadPackage(id: string): Promise<Blob> {
    const response = await apiClient.get(`/orders/admin/${id}/download-package/`, {
      responseType: 'blob',
    });
    // Return raw blob directly bypassing .data.data as it's a direct file response
    return response.data;
  },

  /**
   * Customer: Retrieve the authenticated client's personal order history.
   */
  async getCustomerOrders(): Promise<Order[]> {
    const response = await apiClient.get('/orders/customer/');
    return response.data.data;
  },

  /**
   * Customer: Fetch a single personal order to track progression chronologically.
   */
  async getCustomerOrderById(id: string): Promise<Order> {
    const response = await apiClient.get(`/orders/customer/${id}/`);
    return response.data.data;
  },

  /**
   * Admin: Fetch time-series sales reports analytics for charts.
   */
  async getReportsAnalytics(params: { interval: string; start_date?: string; end_date?: string }): Promise<any> {
    const response = await apiClient.get('/orders/admin/reports/', { params });
    return response.data.data;
  },

  /**
   * Admin: Download orders report CSV file blob.
   */
  async exportOrdersCsv(params?: { search?: string; status?: string; start_date?: string; end_date?: string }): Promise<Blob> {
    const response = await apiClient.get('/orders/admin/export-csv/', {
      params,
      responseType: 'blob',
    });
    return response.data;
  },
};

export default orderService;
