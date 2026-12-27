import { Component, inject, signal, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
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
      <div class="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200/80 p-6 sm:p-9 space-y-6">
        <!-- Brand Header -->
        <div class="text-center space-y-2">
          <img
            src="/images/scoreview-logo.png"
            alt="ScoreView"
            class="w-16 h-16 rounded-2xl object-cover shadow-xl shadow-green-600/30 mx-auto"
          />
          <h1 class="text-3xl font-black text-slate-900 tracking-tight">
            Score<span class="text-green-600">View</span>
          </h1>
          <p class="text-xs sm:text-sm text-slate-500 font-medium">
            {{ mode() === 'otp' ? 'Enter your mobile number to watch & score cricket live' : 'Staff Sign In' }}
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

        <!-- DEV / TEST MODE OTP Hint -->
        <div
          *ngIf="devOtp()"
          class="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold flex items-center justify-between gap-2"
        >
          <span>Test Mode OTP:</span>
          <span class="text-base font-black tracking-[0.25em] text-amber-700">{{ devOtp() }}</span>
        </div>

        <!-- MODE 1: MOBILE NUMBER + WHATSAPP OTP -->
        <div *ngIf="mode() === 'otp'" class="space-y-4">
          <!-- Step 1: Enter Name & Mobile -->
          <form *ngIf="otpStep() === 'phone'" (ngSubmit)="onSendOtp()" class="space-y-4">
            <div>
              <label for="otp-name" class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Your Name <span class="text-slate-400 font-semibold normal-case">(for new users)</span>
              </label>
              <input
                id="otp-name"
                type="text"
                [(ngModel)]="fullName"
                name="fullName"
                autocomplete="name"
                placeholder="e.g. Rahul Kumar"
                class="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/25 focus:border-green-600 transition-all font-medium text-slate-900 placeholder:text-slate-400"
              />
            </div>

            <div>
              <label for="otp-phone" class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                WhatsApp Mobile Number *
              </label>
              <div class="flex items-center gap-2">
                <span class="px-3.5 py-3 text-sm font-bold text-slate-700 bg-slate-100 border border-slate-200 rounded-xl shrink-0">
                  +91
                </span>
                <input
                  id="otp-phone"
                  type="tel"
                  inputmode="numeric"
                  maxlength="10"
                  [(ngModel)]="phoneNumber"
                  name="phoneNumber"
                  required
                  autocomplete="tel-national"
                  placeholder="9876543210"
                  class="w-full px-4 py-3 text-base tracking-wider bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/25 focus:border-green-600 transition-all font-bold text-slate-900 placeholder:text-slate-400 placeholder:font-medium placeholder:tracking-normal"
                />
              </div>
              <p class="text-[11px] text-slate-500 font-medium mt-1.5">
                We'll send a 6-digit login code to your WhatsApp. No password needed.
              </p>
            </div>

            <button
              type="submit"
              [disabled]="loading() || cleanPhone().length < 10"
              class="w-full py-3.5 px-4 rounded-xl bg-green-600 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white font-extrabold text-sm shadow-lg shadow-green-600/30 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
            >
              <span *ngIf="loading()" class="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></span>
              <span>{{ loading() ? 'Sending OTP...' : 'Send OTP on WhatsApp →' }}</span>
            </button>
          </form>

          <!-- Step 2: Enter 6-Digit OTP -->
          <form *ngIf="otpStep() === 'verify'" (ngSubmit)="onVerifyOtp()" class="space-y-4">
            <div class="p-3 rounded-2xl bg-green-50 border border-green-200 flex items-center justify-between gap-2 text-xs">
              <div>
                <p class="font-bold text-green-800">OTP sent to WhatsApp</p>
                <p class="text-green-700 font-semibold">+91 {{ cleanPhone() }}</p>
              </div>
              <button
                type="button"
                (click)="changePhone()"
                class="text-xs font-extrabold text-green-700 hover:text-green-900 underline cursor-pointer"
              >
                Change
              </button>
            </div>

            <div>
              <label for="otp-code" class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 text-center">
                Enter 6-Digit OTP
              </label>
              <input
                id="otp-code"
                type="text"
                inputmode="numeric"
                maxlength="6"
                [(ngModel)]="otpCode"
                name="otpCode"
                required
                autocomplete="one-time-code"
                placeholder="• • • • • •"
                class="w-full px-4 py-3.5 text-center text-2xl tracking-[0.5em] bg-slate-50 border-2 border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-green-500/25 focus:border-green-600 transition-all font-black text-slate-900 placeholder:text-slate-300"
              />
            </div>

            <button
              type="submit"
              [disabled]="loading() || otpCode.trim().length < 6"
              class="w-full py-3.5 px-4 rounded-xl bg-green-600 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white font-extrabold text-sm shadow-lg shadow-green-600/30 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
            >
              <span *ngIf="loading()" class="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></span>
              <span>{{ loading() ? 'Verifying...' : 'Verify & Start Watching' }}</span>
            </button>

            <div class="text-center text-xs font-medium text-slate-500">
              <span *ngIf="resendSeconds() > 0">Resend OTP in {{ resendSeconds() }}s</span>
              <button
                *ngIf="resendSeconds() === 0"
                type="button"
                (click)="onSendOtp()"
                class="font-extrabold text-green-600 hover:text-green-700 cursor-pointer"
              >
                Resend OTP on WhatsApp
              </button>
            </div>
          </form>
        </div>

        <!-- MODE 2: ADMIN EMAIL & PASSWORD -->
        <form *ngIf="mode() === 'admin'" (ngSubmit)="onAdminSubmit()" class="space-y-4">
          <div>
            <label for="login-email" class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Admin Email or Mobile
            </label>
            <input
              id="login-email"
              type="text"
              [(ngModel)]="identifier"
              name="identifier"
              required
              autocomplete="username"
              placeholder="admin@root.com"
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
            class="w-full py-3.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-sm shadow-lg transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
          >
            <span
              *ngIf="loading()"
              class="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"
            ></span>
            <span>{{ loading() ? 'Signing In...' : 'Admin Sign In' }}</span>
          </button>
        </form>
      </div>
    </div>
  `,
})
export class LoginComponent implements OnInit, OnDestroy {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);

  readonly mode = signal<'otp' | 'admin'>('otp');
  readonly otpStep = signal<'phone' | 'verify'>('phone');
  readonly showPassword = signal(false);
  readonly loading = signal(false);
  readonly errorMessage = signal('');
  readonly devOtp = signal('');
  readonly resendSeconds = signal(0);

  private resendTimer: ReturnType<typeof setInterval> | null = null;

  // OTP fields
  fullName = '';
  phoneNumber = '';
  otpCode = '';

  // Admin fields
  identifier = '';
  password = '';
  rememberMe = true;

  ngOnInit(): void {
    // Password login is hidden from users; accessible only via /login?admin=1 for staff
    if (this.route.snapshot.queryParamMap.get('admin') === '1') {
      this.mode.set('admin');
    }
  }

  ngOnDestroy(): void {
    if (this.resendTimer) {
      clearInterval(this.resendTimer);
      this.resendTimer = null;
    }
  }

  cleanPhone(): string {
    return (this.phoneNumber || '').replace(/\D/g, '').slice(-10);
  }

  switchMode(next: 'otp' | 'admin'): void {
    this.mode.set(next);
    this.errorMessage.set('');
  }

  togglePassword(): void {
    this.showPassword.update((v) => !v);
  }

  changePhone(): void {
    this.otpStep.set('phone');
    this.otpCode = '';
    this.devOtp.set('');
    this.errorMessage.set('');
  }

  private startResendTimer(): void {
    if (this.resendTimer) clearInterval(this.resendTimer);
    this.resendSeconds.set(30);
    this.resendTimer = setInterval(() => {
      const s = this.resendSeconds();
      if (s <= 1) {
        this.resendSeconds.set(0);
        if (this.resendTimer) {
          clearInterval(this.resendTimer);
          this.resendTimer = null;
        }
      } else {
        this.resendSeconds.set(s - 1);
      }
    }, 1000);
  }

  onSendOtp(): void {
    const phone = this.cleanPhone();
    if (phone.length < 10) {
      this.errorMessage.set('Please enter a valid 10-digit mobile number.');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    this.authService.sendOtp(phone, this.fullName).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.otpStep.set('verify');
        this.devOtp.set(res?.devOtp || '');
        this.startResendTimer();
        this.toast.show(
          res?.devOtp ? `Test OTP: ${res.devOtp}` : 'OTP sent to your WhatsApp!',
          'success'
        );
      },
      error: (err) => {
        this.loading.set(false);
        const msg = extractApiErrorMessage(err, 'Could not send OTP. Please make sure the backend OTP API is ready.');
        this.errorMessage.set(msg);
        this.toast.show(msg, 'error');
      },
    });
  }

  onVerifyOtp(): void {
    const phone = this.cleanPhone();
    if (!phone || this.otpCode.trim().length < 6) return;

    this.loading.set(true);
    this.errorMessage.set('');

    this.authService.verifyOtp(phone, this.otpCode, this.fullName).subscribe({
      next: (user) => {
        this.loading.set(false);
        this.devOtp.set('');
        this.toast.show(`Welcome, ${user.fullName}!`, 'success');
        this.router.navigate(['/matches']);
      },
      error: (err) => {
        this.loading.set(false);
        const msg = extractApiErrorMessage(err, 'Invalid or expired OTP. Please try again.');
        this.errorMessage.set(msg);
        this.toast.show(msg, 'error');
      },
    });
  }

  onAdminSubmit(): void {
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
