import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../shared/components/toast/toast-notification.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { extractApiErrorMessage } from '../../../core/utils/api-error.util';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, IconComponent],
  template: `
    <div class="min-h-screen bg-slate-950 bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 flex items-center justify-center p-4 py-8">
      <div class="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200/80 p-7 sm:p-9 space-y-6">
        <div class="text-center space-y-2">
          <div class="w-14 h-14 rounded-2xl bg-gradient-to-tr from-green-600 to-emerald-400 flex items-center justify-center text-white shadow-lg shadow-green-600/30 mx-auto">
            <app-icon name="cricketBat" [size]="28"></app-icon>
          </div>
          <h2 class="text-2xl font-black text-slate-900 tracking-tight">
            Create Account
          </h2>
          <p class="text-xs sm:text-sm text-slate-500 font-medium">
            Join ScoreView to follow live matches, teams & tournaments
          </p>
        </div>

        <div
          *ngIf="errorMessage()"
          class="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold"
        >
          {{ errorMessage() }}
        </div>

        <form (ngSubmit)="onSubmit()" class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">First Name *</label>
              <input
                type="text"
                [(ngModel)]="firstName"
                name="firstName"
                required
                placeholder="e.g. Rahul"
                class="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 font-medium"
              />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Last Name *</label>
              <input
                type="text"
                [(ngModel)]="lastName"
                name="lastName"
                required
                placeholder="e.g. Sharma"
                class="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 font-medium"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Email Address *</label>
              <input
                type="email"
                [(ngModel)]="email"
                name="email"
                required
                placeholder="user@domain.com"
                class="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 font-medium"
              />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Username *</label>
              <input
                type="text"
                [(ngModel)]="userName"
                name="userName"
                required
                placeholder="e.g. rahul.sharma"
                class="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 font-medium"
              />
            </div>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Mobile Number</label>
            <input
              type="tel"
              [(ngModel)]="mobile"
              name="mobile"
              placeholder="+91 98765 43210"
              class="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 font-medium"
            />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Password *</label>
              <input
                type="password"
                [(ngModel)]="password"
                name="password"
                required
                placeholder="Min 6 characters"
                class="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 font-medium"
              />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Confirm Password *</label>
              <input
                type="password"
                [(ngModel)]="confirmPassword"
                name="confirmPassword"
                required
                placeholder="Re-type password"
                class="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 font-medium"
              />
            </div>
          </div>

          <button
            type="submit"
            [disabled]="loading() || !firstName || !lastName || !email || !userName || !password || password !== confirmPassword"
            class="w-full py-3.5 px-4 rounded-xl bg-green-600 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white font-extrabold text-sm shadow-lg shadow-green-600/30 transition-all active:scale-[0.98] disabled:opacity-50 mt-2"
          >
            {{ loading() ? 'Creating Account...' : 'Create Account' }}
          </button>
        </form>

        <p class="text-center text-xs text-slate-500 font-medium pt-2 border-t border-slate-100">
          Already have an account?
          <a routerLink="/login" class="font-bold text-green-600 hover:text-green-700 ml-1">
            Sign in
          </a>
        </p>
      </div>
    </div>
  `,
})
export class RegisterComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  firstName = '';
  lastName = '';
  email = '';
  userName = '';
  mobile = '';
  password = '';
  confirmPassword = '';
  readonly loading = signal(false);
  readonly errorMessage = signal('');

  onSubmit(): void {
    if (this.password !== this.confirmPassword) {
      this.errorMessage.set('Passwords do not match.');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');
    this.authService
      .register({
        firstName: this.firstName.trim(),
        lastName: this.lastName.trim(),
        fullName: `${this.firstName.trim()} ${this.lastName.trim()}`,
        userName: this.userName.trim(),
        email: this.email.trim(),
        mobile: this.mobile.trim(),
        password: this.password,
        confirmPassword: this.confirmPassword,
      })
      .subscribe({
        next: (resMsg) => {
          this.loading.set(false);
          this.toast.show(resMsg || 'Account created successfully! Please sign in.', 'success');
          this.router.navigate(['/login']);
        },
        error: (err) => {
          this.loading.set(false);
          const msg = extractApiErrorMessage(err, 'Registration failed. Please check your details.');
          this.errorMessage.set(msg);
          this.toast.show(msg, 'error');
        },
      });
  }
}
