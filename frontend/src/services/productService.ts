import apiClient from '@/lib/apiClient';
import { Product, Category, MainCategory, PaginatedResponse, ApiResponse } from '@/types/product';

export const productService = {
  /**
   * Fetches products with optional filter query parameters.
   */
  async getProducts(params?: {
    search?: string;
    material?: string;
    size?: string;
    ordering?: string;
    page?: number;
  }): Promise<PaginatedResponse<Product>> {
    const response = await apiClient.get('/products/', { params });
    // DRF returns paginated results inside the 'data' field of our success envelope
    return response.data.data;
  },

  /**
   * Fetches featured luxury albums.
   */
  async getFeaturedProducts(): Promise<Product[]> {
    const response = await apiClient.get('/products/featured/');
    // Custom featured action returns custom envelope { success: true, data: [...] }
    return response.data.data;
  },

  /**
   * Fetches a specific album details by its slug (or fallback to UUID).
   */
  async getProductBySlug(slug: string): Promise<Product> {
    const response = await apiClient.get(`/products/${slug}/`);
    // Retrieve action returns envelope { success: true, data: {...} }
    return response.data.data;
  },

  /**
   * Admin: Creates a new premium album product.
   */
  async createProduct(productData: any): Promise<Product> {
    const response = await apiClient.post('/products/', productData);
    return response.data.data || response.data;
  },

  /**
   * Admin: Updates an existing product's metadata and specifications.
   * Can use slug or ID for lookup.
   */
  async updateProduct(slug: string, productData: any): Promise<Product> {
    const response = await apiClient.put(`/products/${slug}/`, productData);
    return response.data.data || response.data;
  },

  /**
   * Admin: Deletes a product.
   */
  async deleteProduct(slug: string): Promise<void> {
    await apiClient.delete(`/products/${slug}/`);
  },

  /**
   * Fetches active categories from the database.
   */
  async getCategories(): Promise<Category[]> {
    const response = await apiClient.get('/products/categories/');
    return response.data.data || response.data;
  },

  /**
   * Admin: Creates a new category.
   */
  async createCategory(categoryData: any): Promise<Category> {
    const headers = categoryData instanceof FormData 
      ? { 'Content-Type': 'multipart/form-data' }
      : { 'Content-Type': 'application/json' };
      
    const response = await apiClient.post('/products/categories/', categoryData, { headers });
    return response.data.data || response.data;
  },

  /**
   * Admin: Updates an existing category.
   */
  async updateCategory(slug: string, categoryData: any): Promise<Category> {
    const headers = categoryData instanceof FormData 
      ? { 'Content-Type': 'multipart/form-data' }
      : { 'Content-Type': 'application/json' };

    const response = await apiClient.patch(`/products/categories/${slug}/`, categoryData, { headers });
    return response.data.data || response.data;
  },

  /**
   * Admin: Deletes a category.
   */
  async deleteCategory(slug: string): Promise<void> {
    await apiClient.delete(`/products/categories/${slug}/`);
  },

  // ─── Main Categories ───────────────────────────────────────────────────────

  /**
   * Fetches all top-level (main) categories, including their subcategories.
   */
  async getMainCategories(): Promise<MainCategory[]> {
    const response = await apiClient.get('/products/main-categories/');
    return response.data.data || response.data;
  },

  /**
   * Admin: Creates a new main category.
   */
  async createMainCategory(data: { name: string }): Promise<MainCategory> {
    const response = await apiClient.post('/products/main-categories/', data);
    return response.data.data || response.data;
  },

  /**
   * Admin: Updates an existing main category.
   */
  async updateMainCategory(slug: string, data: { name: string }): Promise<MainCategory> {
    const response = await apiClient.put(`/products/main-categories/${slug}/`, data);
    return response.data.data || response.data;
  },

  /**
   * Admin: Deletes a main category.
   */
  async deleteMainCategory(slug: string): Promise<void> {
    await apiClient.delete(`/products/main-categories/${slug}/`);
  },

  // ─── Upload Signatures ─────────────────────────────────────────────────────

  /**
   * Admin: Fetches a secure cryptographic signed payload for client-side direct catalog uploads.
   */
  async getCloudinarySignature(): Promise<any> {
    const response = await apiClient.post('/products/upload-signature/');
    return response.data.data;
  },
};


export default productService;
