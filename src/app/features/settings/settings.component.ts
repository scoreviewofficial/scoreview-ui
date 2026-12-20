import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StorageService } from '../../core/services/storage.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../shared/components/toast/toast-notification.component';
import { IconComponent } from '../../shared/components/icon/icon.component';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  template: `
    <div class="max-w-3xl mx-auto space-y-6 pb-12">
      <div>
        <h1 class="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Application Settings</h1>
        <p class="text-xs sm:text-sm text-slate-500 font-medium">Scoring rules, sample database management and system controls</p>
      </div>

      <!-- Sample Database & Storage Controls -->
      <div class="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 space-y-4">
        <h3 class="font-extrabold text-base text-slate-900 flex items-center gap-2">
          <app-icon name="refresh" [size]="18" class="text-green-600"></app-icon> Database & Sample Data
        </h3>
        <p class="text-xs text-slate-500">
          Reset all teams, matches, tournaments, and ball events to the realistic CricHeroes seed state.
        </p>

        <div class="flex flex-wrap items-center gap-3 pt-2">
          <button
            (click)="onResetSeedData()"
            class="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-xs shadow-sm flex items-center gap-2 transition-all active:scale-95"
          >
            <app-icon name="refresh" [size]="16"></app-icon> Reset to Sample CricHeroes Data
          </button>
          <button
            (click)="onExportData()"
            class="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-2 transition-colors"
          >
            <app-icon name="download" [size]="16"></app-icon> Export JSON Data
          </button>
        </div>
      </div>

      <!-- Cricket Scoring Rules Preferences -->
      <div class="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 space-y-4">
        <h3 class="font-extrabold text-base text-slate-900 flex items-center gap-2">
          <app-icon name="settings" [size]="18" class="text-green-600"></app-icon> Standard Cricket Rules
        </h3>

        <div class="space-y-3 text-xs text-slate-700 divide-y divide-slate-100">
          <div class="py-2.5 flex items-center justify-between">
            <div>
              <p class="font-bold text-slate-900">Wide Ball Penalty</p>
              <span class="text-slate-400">Add 1 run to batting total, ball does not count toward legal over</span>
            </div>
            <span class="font-black text-green-700 text-sm">+1 Run</span>
          </div>

          <div class="py-2.5 flex items-center justify-between">
            <div>
              <p class="font-bold text-slate-900">No Ball Penalty</p>
              <span class="text-slate-400">Add 1 run + Free Hit on subsequent legal delivery</span>
            </div>
            <span class="font-black text-green-700 text-sm">+1 Run & Free Hit</span>
          </div>

          <div class="py-2.5 flex items-center justify-between">
            <div>
              <p class="font-bold text-slate-900">Points Table Rules</p>
              <span class="text-slate-400">Win: 2 Points &bull; Tie / No Result: 1 Point &bull; Loss: 0 Points</span>
            </div>
            <span class="font-black text-slate-900 text-sm">2 / 1 / 0</span>
          </div>

          <div class="py-2.5 flex items-center justify-between">
            <div>
              <p class="font-bold text-slate-900">Net Run Rate (NRR) Formula</p>
              <span class="text-slate-400">(Runs Scored / Overs Faced) - (Runs Conceded / Overs Bowled)</span>
            </div>
            <span class="font-black text-slate-900 text-xs font-mono">Standard ICC</span>
          </div>
        </div>
      </div>

      <!-- Account Security -->
      <div class="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 space-y-4">
        <h3 class="font-extrabold text-base text-slate-900 flex items-center gap-2">
          <app-icon name="shield" [size]="18" class="text-green-600"></app-icon> Change Password
        </h3>

        <form (ngSubmit)="onChangePassword()" class="space-y-3">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Current Password</label>
              <input
                type="password"
                [(ngModel)]="oldPass"
                name="oldPass"
                placeholder="Current password"
                class="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">New Password</label>
              <input
                type="password"
                [(ngModel)]="newPass"
                name="newPass"
                placeholder="New secure password"
                class="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>
          <button
            type="submit"
            [disabled]="!oldPass || !newPass"
            class="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 disabled:opacity-40"
          >
            Update Password
          </button>
        </form>
      </div>

      <!-- Logout Button -->
      <div class="p-6 bg-red-50/50 rounded-3xl border border-red-200/60 flex items-center justify-between">
        <div>
          <h4 class="font-extrabold text-sm text-red-900">Sign Out of Session</h4>
          <p class="text-xs text-red-600">You will need to sign in again to access scoring controls.</p>
        </div>
        <button
          (click)="onLogout()"
          class="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs shadow-sm flex items-center gap-1.5 transition-colors"
        >
          <app-icon name="logout" [size]="16"></app-icon> Logout
        </button>
      </div>
    </div>
  `
})
export class SettingsComponent {
  private readonly storage = inject(StorageService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  oldPass = '';
  newPass = '';

  onResetSeedData(): void {
    if (confirm('Reset database to initial sample data with international clubs and active live match?')) {
      this.storage.resetAllToSeed();
      this.toast.show('Database successfully reset to initial seed state!', 'success');
    }
  }

  onExportData(): void {
    const data = {
      teams: this.storage.teams(),
      players: this.storage.players(),
      tournaments: this.storage.tournaments(),
      matches: this.storage.matches(),
      exportedAt: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scoreview-cricket-data-${Date.now()}.json`;
    a.click();
    this.toast.show('Data exported to JSON file.', 'success');
  }

  onChangePassword(): void {
    if (!this.oldPass || !this.newPass) return;
    this.auth.changePassword(this.oldPass, this.newPass, this.newPass).subscribe({
      next: () => {
        this.oldPass = '';
        this.newPass = '';
        this.toast.show('Password changed successfully!', 'success');
      },
      error: (err) => {
        this.toast.show(err?.error?.messages?.[0] || 'Failed to change password.', 'error');
      },
    });
  }

  onLogout(): void {
    this.auth.logout();
  }
}

