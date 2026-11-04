import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../shared/components/toast/toast-notification.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, IconComponent],
  template: `
    <div class="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div class="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-200/80 p-8 space-y-6">
        <!-- Logo & Header -->
        <div class="text-center space-y-2">
          <div class="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
            <app-icon name="undo" [size]="28"></app-icon>
          </div>
          <h2 class="text-2xl font-black text-slate-900 tracking-tight">Reset Password</h2>
          <p class="text-xs sm:text-sm text-slate-500 font-medium">
            {{ step() === 1 ? 'Enter your email or mobile to receive OTP' : 'Enter verification OTP code and your new password' }}
          </p>
        </div>

        <!-- Step 1: Send OTP -->
        <form *ngIf="step() === 1" (ngSubmit)="sendOtp()" class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Email or Mobile Number
            </label>
            <input
              type="text"
              [(ngModel)]="identifier"
              name="identifier"
              required
              placeholder="e.g. scorer@scoreview.io"
              class="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
            />
          </div>

          <button
            type="submit"
            [disabled]="loading() || !identifier"
            class="w-full py-3.5 px-4 rounded-xl bg-green-600 hover:bg-green-700 text-white font-extrabold text-sm shadow-md transition-all active:scale-[0.98] disabled:opacity-50"
          >
            {{ loading() ? 'Sending Code...' : 'Send Verification OTP' }}
          </button>
        </form>

        <!-- Step 2: Verify OTP and Reset -->
        <form *ngIf="step() === 2" (ngSubmit)="resetPassword()" class="space-y-4">
          <div class="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-semibold">
            Demo OTP code is: <span class="font-extrabold text-blue-900">123456</span>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              6-Digit OTP Code
            </label>
            <input
              type="text"
              [(ngModel)]="otp"
              name="otp"
              maxlength="6"
              required
              placeholder="123456"
              class="w-full px-4 py-3 text-center text-lg tracking-widest font-black bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20"
            />
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              New Password
            </label>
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
            [disabled]="loading() || otp.length !== 6 || !newPassword"
            class="w-full py-3.5 px-4 rounded-xl bg-green-600 hover:bg-green-700 text-white font-extrabold text-sm shadow-md transition-all active:scale-[0.98] disabled:opacity-50"
          >
            {{ loading() ? 'Resetting Password...' : 'Confirm & Reset Password' }}
          </button>
        </form>

        <p class="text-center text-xs text-slate-500 font-medium">
          Remember your password?
          <a routerLink="/login" class="font-bold text-green-600 hover:text-green-700 ml-1">
            Back to login
          </a>
        </p>
      </div>
    </div>
  `
})
export class ForgotPasswordComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly step = signal<1 | 2>(1);
  readonly loading = signal(false);

  identifier = 'scorer@scoreview.io';
  otp = '123456';
  newPassword = '';

  sendOtp(): void {
    if (!this.identifier) return;
    this.loading.set(true);
    this.authService.forgotPassword(this.identifier).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.toast.show(res.message, 'info');
        this.step.set(2);
      },
      error: () => {
        this.loading.set(false);
        this.toast.show('Failed to send OTP. Please try again.', 'error');
      }
    });
  }

  resetPassword(): void {
    this.loading.set(true);
    this.authService.resetPassword(this.otp, this.newPassword).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.toast.show(res.message, 'success');
        this.router.navigate(['/login']);
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.show(err.message || 'Reset failed', 'error');
      }
    });
  }
}

