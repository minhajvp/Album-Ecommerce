import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CartItem {
  productId: string;
  productTitle: string;
  productSlug: string;
  coverImage: string;
  basePrice: number; // in KD
  uploadSessionId?: string; // UUID of confirmed upload session
  imageCount?: number;
  quantity: number;
  size?: string;
  pages?: string;
  color?: string; // e.g. "Champagne Gold"
}

interface CartState {
  items: CartItem[];
  buyNowItem: CartItem | null;
  addItem: (item: Omit<CartItem, 'quantity'> & { quantity?: number }) => void;
  removeItem: (productId: string, uploadSessionId?: string, size?: string, pages?: string, color?: string) => void;
  updateQuantity: (productId: string, quantity: number, uploadSessionId?: string, size?: string, pages?: string, color?: string) => void;
  clearCart: () => void;
  getCartTotal: () => number;
  getItemCount: () => number;
  setBuyNowItem: (item: CartItem | null) => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      buyNowItem: null,
      setBuyNowItem: (item) => set({ buyNowItem: item }),

      addItem: (newItem) => {
        set((state) => {
          const quantity = newItem.quantity ?? 1;
          const existingItemIndex = state.items.findIndex(
            (item) =>
              item.productId === newItem.productId &&
              item.uploadSessionId === newItem.uploadSessionId &&
              item.size === newItem.size &&
              item.pages === newItem.pages &&
              item.color === newItem.color
          );

          if (existingItemIndex > -1) {
            // Item exists, increment quantity safely
            const updatedItems = [...state.items];
            updatedItems[existingItemIndex].quantity += quantity;
            return { items: updatedItems };
          } else {
            // Add as new item
            return {
              items: [...state.items, { ...newItem, quantity }],
            };
          }
        });
      },

      removeItem: (productId, uploadSessionId, size, pages, color) => {
        set((state) => ({
          items: state.items.filter(
            (item) =>
              !(
                item.productId === productId &&
                item.uploadSessionId === uploadSessionId &&
                item.size === size &&
                item.pages === pages &&
                item.color === color
              )
          ),
        }));
      },

      updateQuantity: (productId, quantity, uploadSessionId, size, pages, color) => {
        if (quantity < 1) return;
        set((state) => ({
          items: state.items.map((item) =>
            item.productId === productId &&
            item.uploadSessionId === uploadSessionId &&
            item.size === size &&
            item.pages === pages &&
            item.color === color
              ? { ...item, quantity }
              : item
          ),
        }));
      },

      clearCart: () => set({ items: [] }),

      getCartTotal: () => {
        return get().items.reduce(
          (total, item) => total + item.basePrice * item.quantity,
          0
        );
      },

      getItemCount: () => {
        return get().items.reduce((count, item) => count + item.quantity, 0);
      },
    }),
    {
      name: 'aurum-cart-store', // LocalStorage item key
    }
  )
);
