import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../shared/components/toast/toast-notification.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, IconComponent],
  template: `
    <div class="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div class="w-full max-w-lg bg-white rounded-3xl shadow-xl border border-slate-200/80 p-8 sm:p-10 space-y-6">
        <!-- Logo & Header -->
        <div class="text-center space-y-2">
          <div class="w-14 h-14 rounded-2xl bg-gradient-to-tr from-green-600 to-emerald-400 flex items-center justify-center text-white shadow-lg shadow-green-600/30 mx-auto">
            <app-icon name="cricketBat" [size]="28"></app-icon>
          </div>
          <h2 class="text-2xl font-black text-slate-900 tracking-tight">
            Score<span class="text-green-600">View</span>
          </h2>
          <p class="text-xs sm:text-sm text-slate-500 font-medium">
            Select your account type to access ScoreView
          </p>
        </div>

        <!-- 1-Click Role Selection Cards -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <!-- Super Admin Card -->
          <button
            type="button"
            (click)="quickLoginAdmin()"
            [disabled]="loading()"
            class="flex flex-col text-left p-3.5 rounded-2xl border-2 border-purple-200 bg-purple-50/50 hover:bg-purple-100/70 hover:border-purple-400 transition-all group"
          >
            <div class="flex items-center justify-between w-full mb-1.5">
              <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-purple-600 text-white">
                Super Admin
              </span>
              <app-icon name="shield" [size]="16" class="text-purple-600"></app-icon>
            </div>
            <span class="text-xs font-bold text-slate-900">Manage & Score</span>
            <span class="text-[11px] text-slate-500 mt-0.5">Live scoring, update scores, create teams & players</span>
          </button>

          <!-- Viewer Card -->
          <button
            type="button"
            (click)="quickLoginViewer()"
            [disabled]="loading()"
            class="flex flex-col text-left p-3.5 rounded-2xl border-2 border-green-200 bg-green-50/50 hover:bg-green-100/70 hover:border-green-400 transition-all group"
          >
            <div class="flex items-center justify-between w-full mb-1.5">
              <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-green-600 text-white">
                Fan / Viewer
              </span>
              <app-icon name="eye" [size]="16" class="text-green-600"></app-icon>
            </div>
            <span class="text-xs font-bold text-slate-900">View Matches</span>
            <span class="text-[11px] text-slate-500 mt-0.5">Live scores, match stats, points table & commentary</span>
          </button>
        </div>

        <div class="relative flex py-1 items-center">
          <div class="flex-grow border-t border-slate-200"></div>
          <span class="flex-shrink mx-3 text-xs text-slate-400 font-semibold uppercase">Or sign in with email</span>
          <div class="flex-grow border-t border-slate-200"></div>
        </div>

        <!-- Form -->
        <form (ngSubmit)="onSubmit()" class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Email or Mobile
            </label>
            <input
              type="text"
              [(ngModel)]="identifier"
              name="identifier"
              required
              placeholder="e.g. admin@scoreview.io or fan@scoreview.io"
              class="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition-all font-medium"
            />
          </div>

          <div>
            <div class="flex items-center justify-between mb-1.5">
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Password
              </label>
              <a routerLink="/forgot-password" class="text-xs font-bold text-green-600 hover:text-green-700">
                Forgot password?
              </a>
            </div>
            <div class="relative">
              <input
                [type]="showPassword() ? 'text' : 'password'"
                [(ngModel)]="password"
                name="password"
                required
                placeholder="Enter your password"
                class="w-full px-4 py-3 pr-10 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition-all font-medium"
              />
              <button
                type="button"
                (click)="showPassword.set(!showPassword())"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
              >
                <app-icon [name]="showPassword() ? 'eye' : 'circle'" [size]="16"></app-icon>
              </button>
            </div>
          </div>

          <div class="flex items-center">
            <input
              id="remember-me"
              type="checkbox"
              [(ngModel)]="rememberMe"
              name="rememberMe"
              class="w-4 h-4 text-green-600 border-slate-300 rounded focus:ring-green-500"
            />
            <label for="remember-me" class="ml-2 block text-xs font-medium text-slate-600">
              Remember me for 30 days
            </label>
          </div>

          <button
            type="submit"
            [disabled]="loading() || !identifier || !password"
            class="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white font-extrabold text-sm shadow-lg shadow-green-600/30 transition-all active:scale-[0.98] disabled:opacity-50"
          >
            {{ loading() ? 'Signing In...' : 'Sign In' }}
          </button>
        </form>

        <!-- Register Link -->
        <p class="text-center text-xs text-slate-500 font-medium">
          Don't have an account?
          <a routerLink="/register" class="font-bold text-green-600 hover:text-green-700 ml-1">
            Create account
          </a>
        </p>
      </div>
    </div>
  `
})
export class LoginComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  identifier = 'admin@scoreview.io';
  password = 'password123';
  rememberMe = true;
  readonly showPassword = signal(false);
  readonly loading = signal(false);

  onSubmit(): void {
    if (!this.identifier || !this.password) return;
    this.loading.set(true);
    this.authService
      .login({ identifier: this.identifier, password: this.password, rememberMe: this.rememberMe })
      .subscribe({
        next: (user) => {
          this.loading.set(false);
          const roleLabel = user.role === 'super_admin' ? 'Super Admin' : 'Fan / Viewer';
          this.toast.show(`Welcome, ${user.fullName}! Signed in as ${roleLabel}.`, 'success');
          this.router.navigate(['/dashboard']);
        },
        error: () => {
          this.loading.set(false);
          this.toast.show('Login failed. Please verify credentials.', 'error');
        }
      });
  }

  quickLoginAdmin(): void {
    this.loading.set(true);
    this.authService.loginAsSuperAdmin().subscribe({
      next: (user) => {
        this.loading.set(false);
        this.toast.show(`Logged in as Super Admin (${user.fullName}). Full control unlocked!`, 'success');
        this.router.navigate(['/dashboard']);
      }
    });
  }

  quickLoginViewer(): void {
    this.loading.set(true);
    this.authService.loginAsViewer().subscribe({
      next: (user) => {
        this.loading.set(false);
        this.toast.show(`Logged in as Viewer (${user.fullName}). Read-only mode active.`, 'info');
        this.router.navigate(['/dashboard']);
      }
    });
  }
}


