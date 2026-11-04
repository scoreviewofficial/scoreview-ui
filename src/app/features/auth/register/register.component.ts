import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../shared/components/toast/toast-notification.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, IconComponent],
  template: `
    <div class="min-h-screen bg-slate-50 flex items-center justify-center p-4 py-8">
      <div class="w-full max-w-lg bg-white rounded-3xl shadow-xl border border-slate-200/80 p-8 space-y-6">
        <!-- Logo & Header -->
        <div class="text-center space-y-2">
          <div class="w-14 h-14 rounded-2xl bg-gradient-to-tr from-green-600 to-emerald-400 flex items-center justify-center text-white shadow-lg shadow-green-600/30 mx-auto">
            <app-icon name="cricketBat" [size]="28"></app-icon>
          </div>
          <h2 class="text-2xl font-black text-slate-900 tracking-tight">
            Create Scorer Account
          </h2>
          <p class="text-xs sm:text-sm text-slate-500 font-medium">
            Join ScoreView to score live matches and manage cricket tournaments
          </p>
        </div>

        <form (ngSubmit)="onSubmit()" class="space-y-4">
          <!-- Full Name -->
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Full Name *
            </label>
            <input
              type="text"
              [(ngModel)]="fullName"
              name="fullName"
              required
              placeholder="e.g. Rahul Sharma"
              class="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 font-medium"
            />
          </div>

          <!-- Email & Mobile -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Email Address *
              </label>
              <input
                type="email"
                [(ngModel)]="email"
                name="email"
                required
                placeholder="scorer@domain.com"
                class="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 font-medium"
              />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Mobile Number *
              </label>
              <input
                type="tel"
                [(ngModel)]="mobile"
                name="mobile"
                required
                placeholder="+91 98765 43210"
                class="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 font-medium"
              />
            </div>
          </div>

          <!-- City & Photo URL -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                City *
              </label>
              <input
                type="text"
                [(ngModel)]="city"
                name="city"
                required
                placeholder="e.g. Mumbai"
                class="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 font-medium"
              />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Avatar Photo URL
              </label>
              <input
                type="url"
                [(ngModel)]="avatarUrl"
                name="avatarUrl"
                placeholder="https://... (optional)"
                class="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 font-medium"
              />
            </div>
          </div>

          <!-- Password & Confirm Password -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Password *
              </label>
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
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Confirm Password *
              </label>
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
            [disabled]="loading() || !fullName || !email || !mobile || !password || password !== confirmPassword"
            class="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white font-extrabold text-sm shadow-lg shadow-green-600/30 transition-all active:scale-[0.98] disabled:opacity-50 mt-2"
          >
            {{ loading() ? 'Creating Account...' : 'Create Account' }}
          </button>
        </form>

        <p class="text-center text-xs text-slate-500 font-medium">
          Already have an account?
          <a routerLink="/login" class="font-bold text-green-600 hover:text-green-700 ml-1">
            Sign in
          </a>
        </p>
      </div>
    </div>
  `
})
export class RegisterComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  fullName = '';
  email = '';
  mobile = '';
  city = '';
  avatarUrl = '';
  password = '';
  confirmPassword = '';
  readonly loading = signal(false);

  onSubmit(): void {
    if (this.password !== this.confirmPassword) {
      this.toast.show('Passwords do not match!', 'error');
      return;
    }

    this.loading.set(true);
    this.authService
      .register({
        fullName: this.fullName,
        email: this.email,
        mobile: this.mobile,
        city: this.city,
        avatarUrl: this.avatarUrl,
        password: this.password
      })
      .subscribe({
        next: (user) => {
          this.loading.set(false);
          this.toast.show(`Account created! Welcome ${user.fullName}`, 'success');
          this.router.navigate(['/dashboard']);
        },
        error: () => {
          this.loading.set(false);
          this.toast.show('Failed to register. Please try again.', 'error');
        }
      });
  }
}

