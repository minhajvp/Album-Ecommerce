export interface UserProfile {
  id: number;
  email: string;
  full_name: string;
  phone_number: string;
  is_staff: boolean;
  is_active: boolean;
  is_guest?: boolean;
}

export interface AuthResponse {
  access: string;
  refresh: string;
  user: UserProfile;
}

export type LoginPayload = Pick<UserProfile, 'email'> & { password: string };

export type RegisterPayload = Pick<UserProfile, 'email' | 'full_name' | 'phone_number'> & { password: string };
