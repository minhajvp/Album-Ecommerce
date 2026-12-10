import apiClient from '@/lib/apiClient';
import { LoginPayload, RegisterPayload, AuthResponse, UserProfile } from '@/types/auth';

export const authService = {
  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const response = await apiClient.post('/auth/register/', payload);
    return response.data.data;
  },

  async login(payload: LoginPayload): Promise<AuthResponse> {
    const response = await apiClient.post('/auth/login/', payload);
    return response.data.data;
  },

  async guestRegister(payload: { email: string; full_name: string; phone_number: string }): Promise<AuthResponse> {
    const response = await apiClient.post('/auth/guest/', payload);
    return response.data.data;
  },

  async logout(refreshToken: string): Promise<void> {
    await apiClient.post('/auth/logout/', { refresh: refreshToken });
  },

  async refresh(refreshToken: string): Promise<{ access: string }> {
    const response = await apiClient.post('/auth/refresh/', { refresh: refreshToken });
    return response.data.data;
  },

  async getProfile(): Promise<UserProfile> {
    const response = await apiClient.get('/auth/me/');
    return response.data.data;
  },
};

export default authService;
