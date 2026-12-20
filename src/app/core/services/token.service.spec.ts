import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TokenService } from './token.service';
import { API_ENDPOINTS, DEFAULT_TENANT } from '../constants/api-endpoints';
import { TokenResponse } from '../models/token.model';

describe('TokenService', () => {
  let service: TokenService;
  let httpTesting: HttpTestingController;

  const mockTokenResponse: TokenResponse = {
    token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwiZnVsbE5hbWUiOiJyb290IEFkbWluIiwidGVuYW50Ijoicm9vdCIsImV4cCI6OTk5OTk5OTk5OX0.test_signature',
    refreshToken: 'mock_refresh_token_123',
    refreshTokenExpiryTime: '2026-12-31T23:59:59Z'
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        TokenService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    service = TestBed.inject(TokenService);
    httpTesting = TestBed.inject(HttpTestingController);
    service.clearTokens();
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should call /api/tokens on getToken and store tokens', () => {
    const credentials = { email: 'admin@root.com', password: '123Pa$$word!' };

    service.getToken(credentials).subscribe((res) => {
      expect(res.token).toBe(mockTokenResponse.token);
      expect(service.getAccessToken()).toBe(mockTokenResponse.token);
      expect(service.getRefreshToken()).toBe(mockTokenResponse.refreshToken);
      expect(service.isAuthenticated()).toBe(true);
    });

    const req = httpTesting.expectOne(API_ENDPOINTS.AUTH.TOKEN);
    expect(req.request.method).toBe('POST');
    expect(req.request.headers.get('tenant')).toBe(DEFAULT_TENANT);
    expect(req.request.body).toEqual(credentials);

    req.flush(mockTokenResponse);
  });

  it('should call /api/tokens/refresh on refreshToken', () => {
    // First seed tokens
    service.saveTokens(mockTokenResponse);

    const refreshedResponse: TokenResponse = {
      token: 'new_token_456',
      refreshToken: 'new_refresh_token_789',
      refreshTokenExpiryTime: '2027-01-01T00:00:00Z'
    };

    service.refreshToken().subscribe((res) => {
      expect(res.token).toBe('new_token_456');
      expect(service.getAccessToken()).toBe('new_token_456');
    });

    const req = httpTesting.expectOne(API_ENDPOINTS.AUTH.REFRESH);
    expect(req.request.method).toBe('POST');
    expect(req.request.headers.get('tenant')).toBe(DEFAULT_TENANT);
    expect(req.request.body).toEqual({
      token: mockTokenResponse.token,
      refreshToken: mockTokenResponse.refreshToken
    });

    req.flush(refreshedResponse);
  });

  it('should correctly clear tokens', () => {
    service.saveTokens(mockTokenResponse);
    expect(service.getAccessToken()).toBeTruthy();

    service.clearTokens();
    expect(service.getAccessToken()).toBeNull();
    expect(service.getRefreshToken()).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
  });

  it('should decode JWT token claims', () => {
    const claims = service.decodeToken(mockTokenResponse.token);
    expect(claims).toBeTruthy();
    expect(claims?.fullName).toBe('root Admin');
    expect(claims?.tenant).toBe('root');
  });
});
