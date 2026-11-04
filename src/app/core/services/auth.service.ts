import { Injectable, inject, computed } from '@angular/core';
import { Router } from '@angular/router';
import { StorageService } from './storage.service';
import { User, UserRole, LoginCredentials, RegisterPayload } from '../models/user.model';
import { SEED_USER, SEED_VIEWER } from '../mock/seed-data';
import { Observable, of, throwError } from 'rxjs';
import { delay, tap } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly storage = inject(StorageService);
  private readonly router = inject(Router);

  readonly currentUser = this.storage.currentUser;
  readonly isAuthenticated = computed(() => !!this.currentUser());
  readonly isSuperAdmin = computed(() => {
    const role = this.currentUser()?.role;
    return role === 'super_admin' || role === 'admin';
  });
  readonly isViewer = computed(() => !this.isSuperAdmin());
  readonly currentRole = computed<UserRole>(() => this.currentUser()?.role || 'viewer');

  login(credentials: LoginCredentials): Observable<User> {
    const identifier = credentials.identifier.toLowerCase().trim();
    const isAdmin =
      identifier.includes('admin') ||
      identifier === 'superadmin' ||
      credentials.password.toLowerCase().includes('admin');

    const user: User = isAdmin
      ? { ...SEED_USER }
      : {
          id: 'usr_' + Date.now(),
          fullName: credentials.identifier.includes('@')
            ? credentials.identifier.split('@')[0]
            : 'Cricket Fan',
          email: credentials.identifier.includes('@') ? credentials.identifier : 'fan@scoreview.io',
          mobile: !credentials.identifier.includes('@') ? credentials.identifier : '+91 98765 00000',
          city: 'Mumbai',
          role: 'viewer',
          avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=250',
          createdAt: new Date().toISOString()
        };

    return of(user).pipe(
      delay(300),
      tap((u) => {
        this.storage.saveUser(u);
      })
    );
  }

  loginAsSuperAdmin(): Observable<User> {
    return of(SEED_USER).pipe(
      delay(200),
      tap((u) => {
        this.storage.saveUser(u);
      })
    );
  }

  loginAsViewer(): Observable<User> {
    return of(SEED_VIEWER).pipe(
      delay(200),
      tap((u) => {
        this.storage.saveUser(u);
      })
    );
  }

  switchRole(targetRole: UserRole): boolean {
    const current = this.currentUser();
    if (targetRole === 'super_admin' || targetRole === 'admin') {
      // Viewers are strictly NOT allowed to switch to super_admin
      if (current?.role !== 'super_admin' && current?.role !== 'admin') {
        return false;
      }
      this.storage.saveUser({
        ...(current || SEED_USER),
        role: 'super_admin'
      });
      return true;
    }

    this.storage.saveUser({
      ...(current || SEED_VIEWER),
      role: 'viewer'
    });
    return true;
  }

  register(payload: RegisterPayload): Observable<User> {
    const newUser: User = {
      id: 'usr_' + Date.now(),
      fullName: payload.fullName,
      email: payload.email,
      mobile: payload.mobile,
      city: payload.city,
      role: 'viewer', // New registered users default to viewer
      avatarUrl: payload.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=250',
      createdAt: new Date().toISOString()
    };

    return of(newUser).pipe(
      delay(500),
      tap((u) => {
        this.storage.saveUser(u);
      })
    );
  }

  forgotPassword(identifier: string): Observable<{ success: boolean; message: string }> {
    return of({
      success: true,
      message: `Verification code sent successfully to ${identifier}. Use demo OTP: 123456`
    }).pipe(delay(400));
  }

  resetPassword(otp: string, newPass: string): Observable<{ success: boolean; message: string }> {
    if (otp !== '123456' && otp.length !== 6) {
      return throwError(() => new Error('Invalid OTP. Please check the code.'));
    }
    return of({
      success: true,
      message: 'Password has been reset successfully. You can now login.'
    }).pipe(delay(400));
  }

  logout(): void {
    this.storage.saveUser(null);
    this.router.navigate(['/login']);
  }

  updateProfile(updates: Partial<User>): void {
    const current = this.currentUser();
    if (current) {
      const updated = { ...current, ...updates };
      this.storage.saveUser(updated);
    }
  }
}

