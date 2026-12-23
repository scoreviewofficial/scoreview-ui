import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../shared/components/toast/toast-notification.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { extractApiErrorMessage } from '../../../core/utils/api-error.util';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, IconComponent],
  template: `
    <div class="min-h-screen bg-slate-950 bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 flex items-center justify-center p-4 sm:p-6">
      <div class="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200/80 p-7 sm:p-10 space-y-7">
        <!-- Brand Header -->
        <div class="text-center space-y-2.5">
          <div class="w-16 h-16 rounded-2xl bg-gradient-to-tr from-green-600 to-emerald-400 flex items-center justify-center text-white shadow-xl shadow-green-600/30 mx-auto">
            <app-icon name="cricketBat" [size]="30"></app-icon>
          </div>
          <h1 class="text-3xl font-black text-slate-900 tracking-tight">
            Score<span class="text-green-600">View</span>
          </h1>
          <p class="text-xs sm:text-sm text-slate-500 font-medium">
            Sign in to access your cricket dashboard
          </p>
        </div>

        <!-- Inline Error Alert -->
        <div
          *ngIf="errorMessage()"
          class="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-start gap-2.5"
        >
          <app-icon name="x" [size]="16" class="text-red-500 shrink-0 mt-0.5"></app-icon>
          <span>{{ errorMessage() }}</span>
        </div>

        <!-- Login Form (tenant is always sent as 'root' automatically in the background) -->
        <form (ngSubmit)="onSubmit()" class="space-y-4">
          <div>
            <label for="login-email" class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              [(ngModel)]="identifier"
              name="identifier"
              required
              autocomplete="email"
              placeholder="Enter your email"
              class="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/25 focus:border-green-600 transition-all font-medium text-slate-900 placeholder:text-slate-400"
            />
          </div>

          <div>
            <div class="flex items-center justify-between mb-1.5">
              <label for="login-password" class="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Password
              </label>
              <a routerLink="/forgot-password" class="text-xs font-bold text-green-600 hover:text-green-700 transition-colors">
                Forgot password?
              </a>
            </div>
            <div class="relative">
              <input
                id="login-password"
                [type]="showPassword() ? 'text' : 'password'"
                [(ngModel)]="password"
                name="password"
                required
                autocomplete="current-password"
                placeholder="Enter your password"
                class="w-full px-4 py-3 pr-12 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/25 focus:border-green-600 transition-all font-medium text-slate-900 placeholder:text-slate-400"
              />
              <button
                type="button"
                (mousedown)="$event.preventDefault()"
                (click)="togglePassword()"
                class="absolute right-2 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors cursor-pointer"
                [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'"
                [attr.title]="showPassword() ? 'Hide password' : 'Show password'"
                [attr.aria-pressed]="showPassword()"
              >
                <app-icon [name]="showPassword() ? 'eye-off' : 'eye'" [size]="18"></app-icon>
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
              Keep me signed in
            </label>
          </div>

          <button
            type="submit"
            [disabled]="loading() || !identifier.trim() || !password"
            class="w-full py-3.5 px-4 rounded-xl bg-green-600 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white font-extrabold text-sm shadow-lg shadow-green-600/30 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <span
              *ngIf="loading()"
              class="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"
            ></span>
            <span>{{ loading() ? 'Signing In...' : 'Sign In' }}</span>
          </button>
        </form>

        <!-- Register Link -->
        <p class="text-center text-xs text-slate-500 font-medium pt-2 border-t border-slate-100">
          Don't have an account?
          <a routerLink="/register" class="font-bold text-green-600 hover:text-green-700 ml-1">
            Create account
          </a>
        </p>
      </div>
    </div>
  `,
})
export class LoginComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  identifier = '';
  password = '';
  rememberMe = true;
  readonly showPassword = signal(false);
  readonly loading = signal(false);
  readonly errorMessage = signal('');

  togglePassword(): void {
    this.showPassword.update((v) => !v);
  }

  onSubmit(): void {
    if (!this.identifier.trim() || !this.password) return;
    this.loading.set(true);
    this.errorMessage.set('');

    this.authService
      .login({
        identifier: this.identifier.trim(),
        password: this.password,
        rememberMe: this.rememberMe,
      })
      .subscribe({
        next: (user) => {
          this.loading.set(false);
          const roleLabel = this.authService.currentRoleLabel();
          this.toast.show(`Welcome, ${user.fullName}! (${roleLabel})`, 'success');
          this.router.navigate(['/matches']);
        },
        error: (err) => {
          this.loading.set(false);
          const msg = extractApiErrorMessage(err, 'Invalid email or password.');
          this.errorMessage.set(msg);
          this.toast.show(msg, 'error');
        },
      });
  }
}
