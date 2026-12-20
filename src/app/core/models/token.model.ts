/**
 * Token Models and DTOs
 */

export interface TokenRequest {
  email: string;
  password: string;
}

export interface RefreshTokenRequest {
  token: string;
  refreshToken: string;
}

export interface TokenResponse {
  token: string;
  refreshToken: string;
  refreshTokenExpiryTime: string;
}

export interface DecodedJwtClaims {
  sub?: string;
  nameidentifier?: string;
  email?: string;
  name?: string;
  surname?: string;
  fullName?: string;
  tenant?: string;
  ipAddress?: string;
  imageUrl?: string;
  mobile?: string;
  roles?: string[] | string;
  exp?: number;
  [key: string]: unknown;
}
