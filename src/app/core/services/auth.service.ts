import { Injectable, inject, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { forkJoin, Observable, of, throwError } from 'rxjs';
import { catchError, map, switchMap, tap } from 'rxjs/operators';
import { StorageService } from './storage.service';
import { TokenService } from './token.service';
import {
  AuditLogDto,
  LoginCredentials,
  PersonalProfileDto,
  RegisterPayload,
  User,
  UserRole,
  UserRoleDto,
} from '../models/user.model';
import { API_ENDPOINTS, DEFAULT_TENANT } from '../constants/api-endpoints';
import { PERMISSIONS } from '../constants/permissions';
import { getAvatarDataUrl } from '../../shared/utils/avatar.util';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly storage = inject(StorageService);
  private readonly router = inject(Router);
  private readonly tokenService = inject(TokenService);

  readonly currentUser = this.storage.currentUser;
  readonly permissions = this.storage.permissions;
  readonly userRoles = this.storage.userRoles;

  readonly isAuthenticated = computed(() => {
    const token = this.tokenService.getAccessToken();
    const refreshToken = this.tokenService.getRefreshToken();
    if (!token) return false;
    // Allow staying signed in if access token is expired as long as refresh token exists
    return !this.tokenService.isTokenExpired(token) || !!refreshToken;
  });

  /**
   * Role detection driven by backend roles & real permissions fetched from /api/personal/permissions
   */
  readonly isSuperAdmin = computed(() => {
    const perms = this.permissions();
    const roleNames = this.userRoles().map((r) => r.toLowerCase());
    if (roleNames.some((r) => r === 'admin' || r === 'superadmin' || r === 'super_admin')) {
      return true;
    }
    return (
      perms.includes(PERMISSIONS.ROLES.VIEW) ||
      perms.includes(PERMISSIONS.USERS.VIEW) ||
      perms.includes(PERMISSIONS.DASHBOARD.VIEW)
    );
  });

  readonly isCaptain = computed(() => {
    if (this.isSuperAdmin()) return false;
    const roleNames = this.userRoles().map((r) => r.toLowerCase());
    if (roleNames.some((r) => r.includes('captain'))) return true;
    const perms = this.permissions();
    return (
      perms.includes(PERMISSIONS.MATCH_PLAYING_XI.CREATE) &&
      perms.includes(PERMISSIONS.TEAM_PLAYERS.CREATE) &&
      !perms.includes(PERMISSIONS.LIVE_SCORE.CREATE)
    );
  });

  readonly isScorer = computed(() => {
    if (this.isSuperAdmin()) return false;
    const roleNames = this.userRoles().map((r) => r.toLowerCase());
    if (roleNames.some((r) => r.includes('scorer'))) return true;
    const perms = this.permissions();
    return (
      perms.includes(PERMISSIONS.LIVE_SCORE.CREATE) ||
      perms.includes(PERMISSIONS.BALL_BY_BALL.CREATE)
    );
  });

  readonly isViewer = computed(
    () => !this.isSuperAdmin() && !this.isCaptain() && !this.isScorer()
  );

  readonly currentRole = computed<UserRole>(() => {
    if (this.isSuperAdmin()) return 'admin';
    if (this.isScorer()) return 'scorer';
    if (this.isCaptain()) return 'captain';
    const roleNames = this.userRoles().map((r) => r.toLowerCase());
    if (roleNames.some((r) => r.includes('player'))) return 'player';
    return 'viewer';
  });

  readonly currentRoleLabel = computed<string>(() => {
    const backendRoles = this.userRoles();
    if (backendRoles.length > 0) {
      return backendRoles[0];
    }
    switch (this.currentRole()) {
      case 'admin':
      case 'super_admin':
        return 'Admin';
      case 'captain':
        return 'Captain';
      case 'scorer':
        return 'Scorer';
      case 'player':
        return 'Player';
      default:
        return 'Basic / Viewer';
    }
  });

  readonly canScoreMatches = computed(
    () =>
      this.isSuperAdmin() ||
      this.hasAnyPermission([
        PERMISSIONS.LIVE_SCORE.CREATE,
        PERMISSIONS.LIVE_SCORE.UPDATE,
        PERMISSIONS.BALL_BY_BALL.CREATE,
      ])
  );

  readonly canManageTeams = computed(
    () =>
      this.isSuperAdmin() ||
      this.hasAnyPermission([PERMISSIONS.TEAMS.CREATE, PERMISSIONS.TEAMS.UPDATE])
  );

  readonly canManagePlayers = computed(
    () =>
      this.isSuperAdmin() ||
      this.hasAnyPermission([PERMISSIONS.PLAYERS.CREATE, PERMISSIONS.PLAYERS.UPDATE])
  );

  readonly canManageTournaments = computed(
    () =>
      this.isSuperAdmin() ||
      this.hasAnyPermission([
        PERMISSIONS.TOURNAMENTS.CREATE,
        PERMISSIONS.TOURNAMENTS.UPDATE,
      ])
  );

  readonly canManageMatches = computed(
    () =>
      this.isSuperAdmin() ||
      this.hasAnyPermission([PERMISSIONS.MATCHES.CREATE, PERMISSIONS.MATCHES.UPDATE])
  );

  readonly canManagePlayingXI = computed(
    () =>
      this.isSuperAdmin() ||
      this.hasAnyPermission([
        PERMISSIONS.MATCH_PLAYING_XI.CREATE,
        PERMISSIONS.MATCH_PLAYING_XI.UPDATE,
      ])
  );

  readonly canManageAdmin = computed(
    () =>
      this.isSuperAdmin() ||
      this.hasAnyPermission([
        PERMISSIONS.USERS.VIEW,
        PERMISSIONS.ROLES.VIEW,
        PERMISSIONS.GROUNDS.CREATE,
      ])
  );

  hasPermission(permission: string): boolean {
    if (!permission) return true;
    return this.permissions().includes(permission);
  }

  hasAnyPermission(required: string[]): boolean {
    if (!required || required.length === 0) return true;
    const perms = this.permissions();
    return required.some((p) => perms.includes(p));
  }

  hasAllPermissions(required: string[]): boolean {
    if (!required || required.length === 0) return true;
    const perms = this.permissions();
    return required.every((p) => perms.includes(p));
  }

  /**
   * Real login against POST /api/tokens (tenant always 'root').
   * Immediately loads personal profile and permissions from backend.
   */
  login(credentials: LoginCredentials): Observable<User> {
    const email = credentials.identifier.trim();
    const password = credentials.password;

    return this.tokenService.getToken({ email, password }, DEFAULT_TENANT).pipe(
      switchMap((tokenRes) => this.loadUserSession(tokenRes.token, email))
    );
  }

  /**
   * Request a 6-digit WhatsApp OTP for passwordless mobile login
   * Endpoint: POST /api/tokens/send-otp
   */
  sendOtp(phoneNumber: string, fullName?: string): Observable<{ message?: string; devOtp?: string; isNewUser?: boolean }> {
    return this.http.post<{ message?: string; devOtp?: string; isNewUser?: boolean }>(
      API_ENDPOINTS.AUTH.SEND_OTP,
      {
        phoneNumber: phoneNumber.replace(/\D/g, '').slice(-10),
        fullName: fullName?.trim() || undefined,
      }
    );
  }

  /**
   * Verify a 6-digit WhatsApp OTP and sign in (auto-registers new viewer users)
   * Endpoint: POST /api/tokens/verify-otp
   */
  verifyOtp(phoneNumber: string, otp: string, fullName?: string): Observable<User> {
    const normalizedPhone = phoneNumber.replace(/\D/g, '').slice(-10);
    return this.http
      .post<{ token: string; refreshToken: string; refreshTokenExpiryTime: string }>(
        API_ENDPOINTS.AUTH.VERIFY_OTP,
        {
          phoneNumber: normalizedPhone,
          otp: otp.trim(),
          fullName: fullName?.trim() || undefined,
        }
      )
      .pipe(
        tap((tokenRes) => {
          this.tokenService.saveTokens(tokenRes, DEFAULT_TENANT);
        }),
        switchMap((tokenRes) => this.loadUserSession(tokenRes.token, `${normalizedPhone}@scoreview.local`))
      );
  }

  /**
   * Refresh personal profile, permissions, and roles for an active session
   */
  refreshSession(): Observable<User | null> {
    const token = this.tokenService.getAccessToken();
    if (!token) return of(null);
    const email = this.currentUser()?.email || '';
    return this.loadUserSession(token, email).pipe(catchError(() => of(this.currentUser())));
  }

  private loadUserSession(token: string, fallbackEmail: string): Observable<User> {
    const claims = this.tokenService.decodeToken(token);

    return forkJoin({
      profile: this.http.get<PersonalProfileDto>(API_ENDPOINTS.PERSONAL.PROFILE).pipe(
        catchError(() => of(null))
      ),
      permissions: this.http.get<string[]>(API_ENDPOINTS.PERSONAL.PERMISSIONS).pipe(
        catchError(() => of([] as string[]))
      ),
    }).pipe(
      switchMap(({ profile, permissions }) => {
        const userId = profile?.id || claims?.sub || claims?.nameidentifier || '';
        const canFetchRoles = permissions.includes(PERMISSIONS.USER_ROLES.VIEW) && !!userId;

        const roles$ = canFetchRoles
          ? this.http.get<UserRoleDto[]>(API_ENDPOINTS.USERS.ROLES(userId)).pipe(
              map((list) => list.filter((r) => r.enabled && r.roleName).map((r) => r.roleName!)),
              catchError(() => of(this.extractRolesFromClaims(claims)))
            )
          : of(this.extractRolesFromClaims(claims));

        return roles$.pipe(
          map((roleNames) => {
            const derivedRole = this.resolveRoleEnum(roleNames, permissions);
            const fullName =
              [profile?.firstName, profile?.lastName].filter(Boolean).join(' ').trim() ||
              claims?.fullName ||
              profile?.userName ||
              fallbackEmail.split('@')[0] ||
              'User';

            const user: User = {
              id: userId,
              userName: profile?.userName || claims?.name,
              firstName: profile?.firstName || claims?.name,
              lastName: profile?.lastName || claims?.surname,
              fullName,
              email: profile?.email || claims?.email || fallbackEmail,
              mobile: profile?.phoneNumber || claims?.mobile || '',
              city: 'Chennai',
              role: derivedRole,
              roleNames,
              permissions,
              isActive: profile?.isActive ?? true,
              emailConfirmed: profile?.emailConfirmed ?? true,
              avatarUrl:
                profile?.imageUrl ||
                claims?.imageUrl ||
                getAvatarDataUrl(fullName, '#16a34a'),
              createdAt: new Date().toISOString(),
            };

            this.storage.savePermissions(permissions);
            this.storage.saveUserRoles(roleNames);
            this.storage.saveUser(user);
            return user;
          })
        );
      })
    );
  }

  private extractRolesFromClaims(claims: Record<string, unknown> | null): string[] {
    if (!claims) return [];
    const raw =
      claims['roles'] ||
      claims['role'] ||
      claims['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'];
    if (Array.isArray(raw)) return raw.map(String);
    if (typeof raw === 'string' && raw.trim()) return [raw.trim()];
    return [];
  }

  private resolveRoleEnum(roleNames: string[], permissions: string[]): UserRole {
    const lower = roleNames.map((r) => r.toLowerCase());
    if (
      lower.some((r) => r === 'admin' || r === 'superadmin' || r === 'super_admin') ||
      permissions.includes(PERMISSIONS.ROLES.VIEW) ||
      permissions.includes(PERMISSIONS.USERS.VIEW)
    ) {
      return 'admin';
    }
    if (
      lower.some((r) => r.includes('scorer')) ||
      permissions.includes(PERMISSIONS.LIVE_SCORE.CREATE) ||
      permissions.includes(PERMISSIONS.BALL_BY_BALL.CREATE)
    ) {
      return 'scorer';
    }
    if (
      lower.some((r) => r.includes('captain')) ||
      (permissions.includes(PERMISSIONS.MATCH_PLAYING_XI.CREATE) &&
        permissions.includes(PERMISSIONS.TEAM_PLAYERS.CREATE))
    ) {
      return 'captain';
    }
    if (lower.some((r) => r.includes('player'))) {
      return 'player';
    }
    return 'viewer';
  }

  /**
   * Self-register a new account via POST /api/users/self-register (tenant: root)
   */
  register(payload: RegisterPayload): Observable<string> {
    const parts = (payload.fullName || '').trim().split(/\s+/);
    const firstName = payload.firstName || parts[0] || 'User';
    const lastName = payload.lastName || parts.slice(1).join(' ') || 'Player';
    const userName =
      payload.userName ||
      payload.email.split('@')[0].replace(/[^a-zA-Z0-9._-]/g, '') ||
      firstName.toLowerCase();

    return this.http.post(
      API_ENDPOINTS.USERS.SELF_REGISTER,
      {
        firstName,
        lastName,
        email: payload.email.trim(),
        userName,
        password: payload.password,
        confirmPassword: payload.confirmPassword || payload.password,
        phoneNumber: payload.mobile || undefined,
      },
      { responseType: 'text' }
    );
  }

  forgotPassword(email: string): Observable<string> {
    return this.http.post(
      API_ENDPOINTS.USERS.FORGOT_PASSWORD,
      { email: email.trim() },
      { responseType: 'text' }
    );
  }

  resetPassword(email: string, token: string, password: string): Observable<string> {
    return this.http.post(
      API_ENDPOINTS.USERS.RESET_PASSWORD,
      { email: email.trim(), token: token.trim(), password },
      { responseType: 'text' }
    );
  }

  fetchProfile(): Observable<PersonalProfileDto> {
    return this.http.get<PersonalProfileDto>(API_ENDPOINTS.PERSONAL.PROFILE);
  }

  updateProfileApi(payload: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber?: string;
    deleteCurrentImage?: boolean;
  }): Observable<void> {
    return this.http
      .put<void>(API_ENDPOINTS.PERSONAL.PROFILE, {
        ...payload,
        deleteCurrentImage: !!payload.deleteCurrentImage,
      })
      .pipe(
        tap(() => {
          const current = this.currentUser();
          if (current) {
            const fullName = `${payload.firstName} ${payload.lastName}`.trim();
            this.storage.saveUser({
              ...current,
              firstName: payload.firstName,
              lastName: payload.lastName,
              fullName,
              email: payload.email,
              mobile: payload.phoneNumber || '',
            });
          }
        })
      );
  }

  changePassword(
    password: string,
    newPassword: string,
    confirmNewPassword: string
  ): Observable<void> {
    return this.http.put<void>(API_ENDPOINTS.PERSONAL.CHANGE_PASSWORD, {
      password,
      newPassword,
      confirmNewPassword,
    });
  }

  getPersonalLogs(): Observable<AuditLogDto[]> {
    return this.http.get<AuditLogDto[]>(API_ENDPOINTS.PERSONAL.LOGS);
  }

  logout(): void {
    this.tokenService.clearTokens();
    this.storage.clearCachedData();
    this.storage.saveUser(null);
    this.router.navigate(['/login']);
  }

  updateProfile(updates: Partial<User>): void {
    const current = this.currentUser();
    if (current) {
      this.storage.saveUser({ ...current, ...updates });
    }
  }
}
