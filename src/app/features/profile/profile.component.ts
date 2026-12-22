import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../shared/components/toast/toast-notification.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { getAvatarDataUrl, applyAvatarFallback } from '../../shared/utils/avatar.util';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="max-w-2xl mx-auto space-y-6 pb-12">
      <div>
        <h1 class="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Scorer Profile</h1>
        <p class="text-xs sm:text-sm text-slate-500 font-medium">Manage your personal credentials, contact info and role permissions</p>
      </div>

      <div class="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6">
        <!-- Avatar Header -->
        <div class="flex items-center gap-4 pb-6 border-b border-slate-100">
          <img
            [src]="avatarUrl || avatar(fullName || email)"
            (error)="onImgError($event, fullName || email)"
            alt="Profile Avatar"
            class="w-20 h-20 rounded-3xl object-cover ring-4 ring-green-500/20 shadow-md"
          />
          <div>
            <h3 class="text-lg font-black text-slate-900">{{ fullName }}</h3>
            <p class="text-xs text-slate-400 font-medium">{{ email }}</p>
            <span class="mt-1 inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-green-50 text-green-700 border border-green-200">
              {{ role }}
            </span>
          </div>
        </div>

        <!-- Edit Form -->
        <form (ngSubmit)="onSave()" class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Full Name *</label>
            <input
              type="text"
              [(ngModel)]="fullName"
              name="fullName"
              required
              class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
            />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Email Address</label>
              <input
                type="email"
                [(ngModel)]="email"
                name="email"
                required
                class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
              />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Mobile Number</label>
              <input
                type="tel"
                [(ngModel)]="mobile"
                name="mobile"
                class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
              />
            </div>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">City</label>
            <input
              type="text"
              [(ngModel)]="city"
              name="city"
              class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
            />
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Avatar Image URL</label>
            <input
              type="url"
              [(ngModel)]="avatarUrl"
              name="avatarUrl"
              placeholder="https://..."
              class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
            />
          </div>

          <div class="pt-4 flex justify-end">
            <button
              type="submit"
              class="px-6 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-extrabold text-xs sm:text-sm shadow-md shadow-green-600/25 transition-all"
            >
              Save Profile Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  `
})
export class ProfileComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);
  readonly avatar = getAvatarDataUrl;
  readonly onImgError = applyAvatarFallback;

  fullName = '';
  email = '';
  mobile = '';
  city = '';
  avatarUrl = '';
  role = 'admin';

  ngOnInit(): void {
    const user = this.authService.currentUser();
    if (user) {
      this.fullName = user.fullName;
      this.email = user.email;
      this.mobile = user.mobile;
      this.city = user.city;
      this.avatarUrl = user.avatarUrl || '';
      this.role = user.role;
    }
  }

  onSave(): void {
    const user = this.authService.currentUser();
    const parts = this.fullName.trim().split(/\s+/);
    const firstName = parts[0] || user?.firstName || 'User';
    const lastName = parts.slice(1).join(' ') || user?.lastName || '';

    if (user?.id) {
      this.authService
        .updateProfileApi({
          id: user.id,
          firstName,
          lastName,
          email: this.email,
          phoneNumber: this.mobile,
        })
        .subscribe({
          next: () => this.toast.show('Profile updated on server!', 'success'),
          error: () => {
            this.authService.updateProfile({
              fullName: this.fullName,
              email: this.email,
              mobile: this.mobile,
              city: this.city,
              avatarUrl: this.avatarUrl,
            });
            this.toast.show('Profile updated!', 'success');
          },
        });
    } else {
      this.authService.updateProfile({
        fullName: this.fullName,
        email: this.email,
        mobile: this.mobile,
        city: this.city,
        avatarUrl: this.avatarUrl,
      });
      this.toast.show('Profile updated!', 'success');
    }
  }
}
