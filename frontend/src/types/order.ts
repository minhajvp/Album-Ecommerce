import { Product } from './product';
import { UploadSession } from './upload';

export interface OrderItem {
  id: string;
  product: Product;
  upload_session: UploadSession | null;
  price: string;
  quantity: number;
  color?: string;
  images_count: number;
}

export type OrderStatus =
  | 'pending'
  | 'paid'
  | 'uploaded'
  | 'in_production'
  | 'printed'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface Order {
  id: string;
  user: number;
  user_email: string;
  user_name: string;
  total_amount: string;
  status: OrderStatus;
  status_display: string;
  shipping_name: string;
  shipping_phone: string;
  shipping_email: string;
  shipping_address: string;
  shipping_city: string;
  shipping_country: string;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
}

export interface AdminAnalyticsData {
  total_revenue: number;
  total_orders: number;
  pending_count: number;
  production_count: number;
  print_ready_count: number;
  queues: {
    [key in OrderStatus]: {
      count: number;
      name: string;
    };
  };
  recent_orders: Order[];
  recent_alerts: {
    id: string;
    title: string;
    message: string;
    created_at: string;
  }[];
}
