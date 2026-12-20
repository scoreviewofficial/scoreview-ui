export type UserRole = 'super_admin' | 'admin' | 'captain' | 'scorer' | 'player' | 'viewer';

export interface User {
  id: string;
  userName?: string;
  firstName?: string;
  lastName?: string;
  fullName: string;
  email: string;
  mobile: string;
  city: string;
  role: UserRole;
  roleNames?: string[];
  permissions?: string[];
  isActive?: boolean;
  emailConfirmed?: boolean;
  avatarUrl?: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  refreshToken?: string;
  refreshTokenExpiryTime?: string;
  user: User;
}

export interface LoginCredentials {
  identifier: string; // email
  password: string;
  rememberMe?: boolean;
}

export interface RegisterPayload {
  firstName?: string;
  lastName?: string;
  userName?: string;
  fullName: string;
  email: string;
  mobile: string;
  password: string;
  confirmPassword?: string;
  city?: string;
  avatarUrl?: string;
}

export interface PersonalProfileDto {
  id: string;
  userName?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  isActive: boolean;
  emailConfirmed: boolean;
  phoneNumber?: string | null;
  imageUrl?: string | null;
}

export interface AuditLogDto {
  id?: string;
  userId?: string;
  type?: string;
  tableName?: string;
  dateTime?: string;
  oldValues?: string;
  newValues?: string;
  affectedColumns?: string;
  primaryKey?: string;
}

export interface RoleDto {
  id: string;
  name: string;
  description?: string | null;
  permissions?: string[] | null;
}

export interface UserRoleDto {
  roleId?: string;
  roleName?: string;
  description?: string;
  enabled: boolean;
}

export interface CreateUserRequest {
  firstName: string;
  lastName: string;
  email: string;
  userName: string;
  password: string;
  confirmPassword: string;
  phoneNumber?: string;
}
