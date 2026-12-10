export interface AlbumSpecification {
  material_type?: string;
  paper_quality?: string;
  binding_type?: string;
  album_size?: string;
  number_of_pages?: number;
  finish_type?: string;
}

export interface ProductGalleryImage {
  id: string;
  image: string;
  display_order: number;
}

export interface MainCategory {
  id: string;
  name: string;
  slug: string;
  subcategories?: Category[];
  created_at: string;
}

export interface Category {
  id: string;
  main_category?: MainCategory | null;
  name: string;
  slug: string;
  image?: string | null;
  created_at: string;
}

export interface ProductColor {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  category?: Category | null;
  category_id?: string;
  title: string;
  slug: string;
  short_description: string;
  full_description: string;
  base_price: string; // Django Decimal is serialized as a string in JSON payloads
  cover_image: string;
  is_featured: boolean;
  show_in_hero?: boolean;
  is_active: boolean;
  min_pages?: number;
  max_pages?: number;
  size?: string;
  min_photo_count?: number;
  max_photo_count?: number;
  colors?: ProductColor[];
  is_logo_engraving_supported?: boolean;
  specification: AlbumSpecification | null;
  gallery_images: ProductGalleryImage[];
  created_at: string;
  updated_at: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: string;
}
