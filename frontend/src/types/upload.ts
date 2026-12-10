import { Product } from './product';

export interface UploadedImage {
  id: string;
  upload_session: string;
  original_image_url: string;
  preview_image_url: string;
  cloudinary_public_id: string;
  display_order: number;
  uploaded_at: string;
}

export interface UploadSession {
  id: string;
  user: number;
  user_email: string;
  product: string;
  product_details: Product;
  status: 'draft' | 'uploading' | 'confirmed';
  is_confirmed: boolean;
  confirmed_at: string | null;
  logo_image_url?: string | null;
  logo_preview_url?: string | null;
  logo_cloudinary_public_id?: string | null;
  created_at: string;
  updated_at: string;
  images: UploadedImage[];
}

export interface CloudinarySignature {
  signature: string;
  timestamp: number;
  folder: string;
  upload_preset?: string | null;
  api_key: string;
  cloud_name: string;
}
