export type UserRole = 'super_admin' | 'admin' | 'scorer' | 'player' | 'viewer';

export interface User {
  id: string;
  fullName: string;
  email: string;
  mobile: string;
  city: string;
  role: UserRole;
  avatarUrl?: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface LoginCredentials {
  identifier: string; // email or mobile
  password: string;
  rememberMe?: boolean;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  mobile: string;
  password: string;
  city: string;
  avatarUrl?: string;
}

