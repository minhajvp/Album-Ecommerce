import apiClient from '@/lib/apiClient';
import { UploadSession, UploadedImage, CloudinarySignature } from '@/types/upload';

export const uploadService = {
  /**
   * Initializes a new physical wedding album upload session in draft mode.
   */
  async createUploadSession(productId: string): Promise<UploadSession> {
    const response = await apiClient.post('/uploads/sessions/', { product: productId });
    // Custom renderer will wrap in { success: true, data: {...} }
    return response.data.data;
  },

  /**
   * Retrieves detail specifications and current draft image sets for a session.
   */
  async getUploadSession(sessionId: string): Promise<UploadSession> {
    const response = await apiClient.get(`/uploads/sessions/${sessionId}/`);
    return response.data.data;
  },

  /**
   * Fetches a secure cryptographic signed payload for client-side direct uploads.
   */
  async getCloudinarySignature(sessionId: string): Promise<CloudinarySignature> {
    const response = await apiClient.post(`/uploads/sessions/${sessionId}/signature/`);
    return response.data.data;
  },

  /**
   * Registers a successfully completed direct client-to-Cloudinary image upload on the backend.
   */
  async registerUploadedImage(
    sessionId: string,
    data: {
      original_image_url: string;
      preview_image_url: string;
      cloudinary_public_id: string;
    }
  ): Promise<UploadedImage> {
    const response = await apiClient.post(`/uploads/sessions/${sessionId}/register-image/`, data);
    return response.data.data;
  },

  /**
   * Removes a draft image from a session.
   */
  async removeUploadedImage(sessionId: string, imageId: string): Promise<void> {
    await apiClient.post(`/uploads/sessions/${sessionId}/delete-image/`, { image_id: imageId });
  },

  /**
   * Reorders the current draft images sequence sequence.
   */
  async reorderImages(sessionId: string, imageIds: string[]): Promise<UploadSession> {
    const response = await apiClient.post(`/uploads/sessions/${sessionId}/reorder/`, { image_ids: imageIds });
    return response.data.data;
  },

  /**
   * Permanently confirms and locks the upload session.
   */
  async confirmUploadSession(sessionId: string): Promise<UploadSession> {
    const response = await apiClient.post(`/uploads/sessions/${sessionId}/confirm/`);
    return response.data.data;
  },
};

export default uploadService;
