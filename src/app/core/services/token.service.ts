import { Injectable, inject, PLATFORM_ID, signal, computed } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { API_ENDPOINTS, DEFAULT_TENANT } from '../constants/api-endpoints';
import {
  TokenRequest,
  RefreshTokenRequest,
  TokenResponse,
  DecodedJwtClaims
} from '../models/token.model';

const STORAGE_KEYS = {
  ACCESS_TOKEN: 'cricket_jwt_token',
  REFRESH_TOKEN: 'cricket_refresh_token',
  REFRESH_TOKEN_EXPIRY: 'cricket_refresh_token_expiry',
  TENANT: 'cricket_tenant'
};

@Injectable({
  providedIn: 'root'
})
export class TokenService {
  private readonly http = inject(HttpClient);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  // Reactive signals for token and auth state
  readonly accessToken = signal<string | null>(null);
  readonly refreshTokenValue = signal<string | null>(null);
  readonly refreshTokenExpiry = signal<string | null>(null);
  readonly tenant = signal<string>(DEFAULT_TENANT);
  readonly claims = signal<DecodedJwtClaims | null>(null);

  readonly isAuthenticated = computed(() => {
    const token = this.accessToken();
    return !!token && !this.isTokenExpired(token);
  });

  constructor() {
    this.loadFromStorage();
  }

  /**
   * Request access token using email & password credentials
   * Endpoint: POST /api/tokens
   */
  getToken(request: TokenRequest, tenant: string = DEFAULT_TENANT): Observable<TokenResponse> {
    const headers = this.buildHeaders(tenant);
    return this.http
      .post<TokenResponse>(API_ENDPOINTS.AUTH.TOKEN, request, { headers })
      .pipe(
        tap((response) => {
          this.saveTokens(response, tenant);
        })
      );
  }

  /**
   * Request new access token using existing token & refresh token
   * Endpoint: POST /api/tokens/refresh
   */
  refreshToken(
    customPayload?: RefreshTokenRequest,
    tenant?: string
  ): Observable<TokenResponse> {
    const activeTenant = tenant || this.tenant() || DEFAULT_TENANT;
    const currentToken = customPayload?.token || this.accessToken();
    const currentRefreshToken = customPayload?.refreshToken || this.refreshTokenValue();

    if (!currentToken || !currentRefreshToken) {
      return throwError(() => new Error('No access token or refresh token available to refresh.'));
    }

    const payload: RefreshTokenRequest = {
      token: currentToken,
      refreshToken: currentRefreshToken
    };

    const headers = this.buildHeaders(activeTenant);
    return this.http
      .post<TokenResponse>(API_ENDPOINTS.AUTH.REFRESH, payload, { headers })
      .pipe(
        tap((response) => {
          this.saveTokens(response, activeTenant);
        }),
        catchError((error) => {
          // If refresh fails (e.g., token expired or revoked), clear state
          this.clearTokens();
          return throwError(() => error);
        })
      );
  }

  /**
   * Store token response into memory and localStorage
   */
  saveTokens(response: TokenResponse, tenant: string = DEFAULT_TENANT): void {
    this.accessToken.set(response.token);
    this.refreshTokenValue.set(response.refreshToken);
    this.refreshTokenExpiry.set(response.refreshTokenExpiryTime);
    this.tenant.set(tenant);
    this.claims.set(this.decodeToken(response.token));

    if (this.isBrowser) {
      try {
        localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, response.token);
        localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, response.refreshToken);
        localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN_EXPIRY, response.refreshTokenExpiryTime);
        localStorage.setItem(STORAGE_KEYS.TENANT, tenant);
      } catch (err) {
        console.warn('Failed to persist tokens in localStorage:', err);
      }
    }
  }

  /**
   * Clear all stored tokens and claims
   */
  clearTokens(): void {
    this.accessToken.set(null);
    this.refreshTokenValue.set(null);
    this.refreshTokenExpiry.set(null);
    this.claims.set(null);

    if (this.isBrowser) {
      try {
        localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
        localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
        localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN_EXPIRY);
      } catch (err) {
        console.warn('Failed to clear tokens from localStorage:', err);
      }
    }
  }

  /**
   * Accessor methods
   */
  getAccessToken(): string | null {
    const inMem = this.accessToken();
    if (inMem) return inMem;
    if (this.isBrowser) {
      try {
        const stored = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
        if (stored) {
          this.accessToken.set(stored);
          this.claims.set(this.decodeToken(stored));
          return stored;
        }
      } catch {
        // ignore storage errors
      }
    }
    return null;
  }

  getRefreshToken(): string | null {
    const inMem = this.refreshTokenValue();
    if (inMem) return inMem;
    if (this.isBrowser) {
      try {
        const stored = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
        if (stored) {
          this.refreshTokenValue.set(stored);
          return stored;
        }
      } catch {
        // ignore storage errors
      }
    }
    return null;
  }

  getRefreshTokenExpiry(): string | null {
    return this.refreshTokenExpiry();
  }

  getTenant(): string {
    return this.tenant() || DEFAULT_TENANT;
  }

  getClaims(): DecodedJwtClaims | null {
    return this.claims();
  }

  /**
   * Check if a given JWT or current stored token is expired
   */
  isTokenExpired(tokenStr?: string | null): boolean {
    const token = tokenStr ?? this.accessToken();
    if (!token) return true;

    try {
      const claims = this.decodeToken(token);
      if (!claims || !claims.exp) return false;
      const expiryDateInMs = claims.exp * 1000;
      return Date.now() >= expiryDateInMs;
    } catch {
      return true;
    }
  }

  /**
   * Safely decode JWT payload without external libraries
   */
  decodeToken(token?: string | null): DecodedJwtClaims | null {
    const targetToken = token ?? this.accessToken();
    if (!targetToken) return null;

    try {
      const parts = targetToken.split('.');
      if (parts.length < 2) return null;

      const payloadBase64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const decodedJson = this.base64DecodeUnicode(payloadBase64);
      const rawClaims = JSON.parse(decodedJson);

      return {
        ...rawClaims,
        sub:
          rawClaims['sub'] ||
          rawClaims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'],
        nameidentifier:
          rawClaims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'],
        email:
          rawClaims['email'] ||
          rawClaims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'],
        name:
          rawClaims['name'] ||
          rawClaims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'],
        surname:
          rawClaims['surname'] ||
          rawClaims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/surname'],
        fullName:
          rawClaims['fullName'] ||
          `${rawClaims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] || ''} ${rawClaims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/surname'] || ''}`.trim(),
        mobile:
          rawClaims['mobile'] ||
          rawClaims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/mobilephone'],
        tenant: rawClaims['tenant'] || DEFAULT_TENANT,
        roles:
          rawClaims['roles'] ||
          rawClaims['role'] ||
          rawClaims['http://schemas.microsoft.com/ws/2008/06/identity/claims/role']
      };
    } catch (e) {
      console.warn('Unable to decode JWT token:', e);
      return null;
    }
  }

  private buildHeaders(tenant: string): HttpHeaders {
    return new HttpHeaders({
      accept: 'application/json',
      tenant: tenant || DEFAULT_TENANT,
      'Content-Type': 'application/json'
    });
  }

  private loadFromStorage(): void {
    if (!this.isBrowser) return;

    try {
      const token = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
      const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
      const expiry = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN_EXPIRY);
      const storedTenant = localStorage.getItem(STORAGE_KEYS.TENANT);

      if (token) {
        this.accessToken.set(token);
        this.claims.set(this.decodeToken(token));
      }
      if (refreshToken) {
        this.refreshTokenValue.set(refreshToken);
      }
      if (expiry) {
        this.refreshTokenExpiry.set(expiry);
      }
      if (storedTenant) {
        this.tenant.set(storedTenant);
      }
    } catch (err) {
      console.warn('Error reading tokens from localStorage:', err);
    }
  }

  private base64DecodeUnicode(str: string): string {
    if (typeof globalThis !== 'undefined' && 'Buffer' in globalThis) {
      const bufferObj = (globalThis as unknown as { Buffer: { from: (data: string, encoding: string) => { toString: (enc: string) => string } } }).Buffer;
      return bufferObj.from(str, 'base64').toString('utf8');
    }
    if (typeof atob === 'function') {
      const binary = atob(str);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return new TextDecoder().decode(bytes);
    }
    return '';
  }
}
