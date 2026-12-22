import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../shared/components/toast/toast-notification.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { extractApiErrorMessage } from '../../../core/utils/api-error.util';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, IconComponent],
  template: `
    <div class="min-h-screen bg-slate-950 bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 flex items-center justify-center p-4">
      <div class="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200/80 p-8 space-y-6">
        <div class="text-center space-y-2">
          <div class="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
            <app-icon name="key" [size]="28"></app-icon>
          </div>
          <h2 class="text-2xl font-black text-slate-900 tracking-tight">Reset Password</h2>
          <p class="text-xs sm:text-sm text-slate-500 font-medium">
            {{ step() === 1 ? 'Enter your email address to receive a reset token' : 'Enter the reset token from your email and choose a new password' }}
          </p>
        </div>

        <div
          *ngIf="errorMessage()"
          class="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold"
        >
          {{ errorMessage() }}
        </div>

        <form *ngIf="step() === 1" (ngSubmit)="sendResetToken()" class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              [(ngModel)]="email"
              name="email"
              required
              placeholder="Enter your registered email"
              class="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
            />
          </div>

          <button
            type="submit"
            [disabled]="loading() || !email.trim()"
            class="w-full py-3.5 px-4 rounded-xl bg-green-600 hover:bg-green-700 text-white font-extrabold text-sm shadow-md transition-all active:scale-[0.98] disabled:opacity-50"
          >
            {{ loading() ? 'Sending Request...' : 'Send Reset Token' }}
          </button>

          <button
            type="button"
            (click)="step.set(2)"
            class="w-full py-2 text-xs font-bold text-slate-500 hover:text-green-600"
          >
            Already have a reset token? Enter it here
          </button>
        </form>

        <form *ngIf="step() === 2" (ngSubmit)="resetPassword()" class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Email Address</label>
            <input
              type="email"
              [(ngModel)]="email"
              name="email"
              required
              placeholder="Registered email"
              class="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
            />
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Reset Token</label>
            <input
              type="text"
              [(ngModel)]="token"
              name="token"
              required
              placeholder="Paste reset token"
              class="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-mono"
            />
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">New Password</label>
            <input
              type="password"
              [(ngModel)]="newPassword"
              name="newPassword"
              required
              placeholder="Enter new password"
              class="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
            />
          </div>

          <button
            type="submit"
            [disabled]="loading() || !email.trim() || !token.trim() || !newPassword"
            class="w-full py-3.5 px-4 rounded-xl bg-green-600 hover:bg-green-700 text-white font-extrabold text-sm shadow-md transition-all active:scale-[0.98] disabled:opacity-50"
          >
            {{ loading() ? 'Resetting Password...' : 'Confirm & Reset Password' }}
          </button>
        </form>

        <p class="text-center text-xs text-slate-500 font-medium pt-2 border-t border-slate-100">
          Remember your password?
          <a routerLink="/login" class="font-bold text-green-600 hover:text-green-700 ml-1">
            Back to login
          </a>
        </p>
      </div>
    </div>
  `,
})
export class ForgotPasswordComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly step = signal<1 | 2>(1);
  readonly loading = signal(false);
  readonly errorMessage = signal('');

  email = '';
  token = '';
  newPassword = '';

  sendResetToken(): void {
    if (!this.email.trim()) return;
    this.loading.set(true);
    this.errorMessage.set('');
    this.authService.forgotPassword(this.email.trim()).subscribe({
      next: (msg) => {
        this.loading.set(false);
        this.toast.show(msg || 'Password reset token sent to your email.', 'info');
        this.step.set(2);
      },
      error: (err) => {
        this.loading.set(false);
        const msg = extractApiErrorMessage(err, 'Failed to request password reset.');
        this.errorMessage.set(msg);
      },
    });
  }

  resetPassword(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.authService.resetPassword(this.email.trim(), this.token.trim(), this.newPassword).subscribe({
      next: (msg) => {
        this.loading.set(false);
        this.toast.show(msg || 'Password reset successfully! Please sign in.', 'success');
        this.router.navigate(['/login']);
      },
      error: (err) => {
        this.loading.set(false);
        const msg = extractApiErrorMessage(err, 'Failed to reset password.');
        this.errorMessage.set(msg);
      },
    });
  }
}
