import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PlayerService } from '../../../core/services/player.service';
import { TeamService } from '../../../core/services/team.service';
import { Player, PlayerRole, BattingStyle, BowlingStyle } from '../../../core/models/player.model';
import { Team } from '../../../core/models/team.model';
import { ToastService } from '../../../shared/components/toast/toast-notification.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { getAvatarDataUrl, applyAvatarFallback } from '../../../shared/utils/avatar.util';

@Component({
  selector: 'app-player-create',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, IconComponent],
  template: `
    <div class="max-w-4xl mx-auto space-y-6 pb-12">
      <!-- Breadcrumb & Title -->
      <div>
        <nav class="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-2">
          <a routerLink="/players" class="hover:text-green-600">Players</a>
          <span>/</span>
          <span class="text-slate-700">{{ isEditMode() ? 'Edit Player' : 'Create Player' }}</span>
        </nav>
        <h1 class="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          {{ isEditMode() ? 'Edit Cricket Player' : 'Register New Player' }}
        </h1>
        <p class="text-xs sm:text-sm text-slate-500 font-medium">Record personal info, playing specialty and club registration</p>
      </div>

      <form (ngSubmit)="onSubmit()" class="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6">
        <!-- Personal Information Section -->
        <div>
          <h3 class="text-sm font-extrabold uppercase tracking-wider text-slate-400 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
            <app-icon name="user" [size]="16" class="text-green-600"></app-icon> Personal Information
          </h3>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Full Name *</label>
              <input
                type="text"
                [(ngModel)]="fullName"
                name="fullName"
                required
                placeholder="e.g. Shubman Gill"
                class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
              />
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Date of Birth</label>
              <input
                type="date"
                [(ngModel)]="dateOfBirth"
                name="dateOfBirth"
                class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
              />
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Gender</label>
              <select
                [(ngModel)]="gender"
                name="gender"
                class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium cursor-pointer"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">City *</label>
              <input
                type="text"
                [(ngModel)]="city"
                name="city"
                required
                placeholder="e.g. Mumbai"
                class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
              />
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Mobile Number</label>
              <input
                type="tel"
                [(ngModel)]="mobile"
                name="mobile"
                placeholder="+91 98765 43210"
                class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
              />
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Email Address</label>
              <input
                type="email"
                [(ngModel)]="email"
                name="email"
                placeholder="player@scoreview.io"
                class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
              />
            </div>

            <div class="sm:col-span-2">
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Profile Photo URL</label>
              <div class="flex items-center gap-3">
                <input
                  type="url"
                  [(ngModel)]="photoUrl"
                  name="photoUrl"
                  placeholder="https://... headshot URL"
                  class="flex-1 px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
                />
                <img
                  [src]="photoUrl || avatar(fullName || 'Player', '#0f172a')"
                  (error)="onImgError($event, fullName || 'Player', '#0f172a')"
                  alt="Preview"
                  class="w-10 h-10 rounded-xl object-cover ring-2 ring-slate-200 shrink-0"
                />
              </div>
            </div>
          </div>
        </div>

        <!-- Cricket Specialty Information -->
        <div>
          <h3 class="text-sm font-extrabold uppercase tracking-wider text-slate-400 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
            <app-icon name="cricketBat" [size]="16" class="text-green-600"></app-icon> Cricket Attributes
          </h3>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Primary Role *</label>
              <select
                [(ngModel)]="role"
                name="role"
                required
                class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium cursor-pointer"
              >
                <option value="Batter">Batter</option>
                <option value="Bowler">Bowler</option>
                <option value="All-rounder">All-rounder</option>
                <option value="Wicketkeeper">Wicketkeeper</option>
              </select>
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Batting Style</label>
              <select
                [(ngModel)]="battingStyle"
                name="battingStyle"
                class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium cursor-pointer"
              >
                <option value="Right-handed">Right-handed (RHB)</option>
                <option value="Left-handed">Left-handed (LHB)</option>
              </select>
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Bowling Style</label>
              <select
                [(ngModel)]="bowlingStyle"
                name="bowlingStyle"
                class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium cursor-pointer"
              >
                <option value="Right-arm fast">Right-arm fast</option>
                <option value="Right-arm medium">Right-arm medium</option>
                <option value="Right-arm spin">Right-arm spin</option>
                <option value="Left-arm fast">Left-arm fast</option>
                <option value="Left-arm medium">Left-arm medium</option>
                <option value="Left-arm spin">Left-arm spin</option>
                <option value="None">None (Pure Batter)</option>
              </select>
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Jersey Number</label>
              <input
                type="number"
                [(ngModel)]="jerseyNumber"
                name="jerseyNumber"
                min="1"
                max="99"
                placeholder="e.g. 18, 45, 7"
                class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-bold"
              />
            </div>
          </div>
        </div>

        <!-- Team & Leadership Assignments -->
        <div>
          <h3 class="text-sm font-extrabold uppercase tracking-wider text-slate-400 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
            <app-icon name="shield" [size]="16" class="text-green-600"></app-icon> Team Assignment
          </h3>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Assigned Team</label>
              <select
                [(ngModel)]="teamId"
                name="teamId"
                class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium cursor-pointer"
              >
                <option value="">Independent / Free Agent</option>
                <option *ngFor="let t of teams" [value]="t.id">
                  {{ t.name }} ({{ t.city }})
                </option>
              </select>
            </div>

            <div class="flex items-center gap-4 pt-6">
              <label class="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                <input type="checkbox" [(ngModel)]="isCaptain" name="isCaptain" class="w-4 h-4 text-green-600 rounded" />
                Captain
              </label>
              <label class="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                <input type="checkbox" [(ngModel)]="isViceCaptain" name="isViceCaptain" class="w-4 h-4 text-blue-600 rounded" />
                Vice-Captain
              </label>
              <label class="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                <input type="checkbox" [(ngModel)]="isWicketKeeper" name="isWicketKeeper" class="w-4 h-4 text-purple-600 rounded" />
                Keeper
              </label>
            </div>
          </div>
        </div>

        <!-- Buttons -->
        <div class="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
          <a
            routerLink="/players"
            class="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs sm:text-sm hover:bg-slate-50 transition-colors"
          >
            Cancel
          </a>
          <button
            type="submit"
            [disabled]="loading() || !fullName || !city"
            class="px-6 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-extrabold text-xs sm:text-sm shadow-md shadow-green-600/25 transition-all disabled:opacity-50"
          >
            {{ loading() ? 'Saving...' : (isEditMode() ? 'Update Player' : 'Save Player') }}
          </button>
        </div>
      </form>
    </div>
  `
})
export class PlayerCreateComponent implements OnInit {
  private readonly playerService = inject(PlayerService);
  private readonly teamService = inject(TeamService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  readonly avatar = getAvatarDataUrl;
  readonly onImgError = applyAvatarFallback;

  readonly isEditMode = signal(false);
  readonly loading = signal(false);
  playerId: string | null = null;

  fullName = '';
  photoUrl = '';
  dateOfBirth = '';
  gender: 'Male' | 'Female' | 'Other' = 'Male';
  city = '';
  mobile = '';
  email = '';
  role: PlayerRole = 'Batter';
  battingStyle: BattingStyle = 'Right-handed';
  bowlingStyle: BowlingStyle = 'Right-arm medium';
  jerseyNumber?: number;
  teamId = '';
  isCaptain = false;
  isViceCaptain = false;
  isWicketKeeper = false;

  teams: Team[] = [];

  ngOnInit(): void {
    this.teams = this.teamService.teams();
    this.playerId = this.route.snapshot.paramMap.get('id');

    // Pre-fill query params if coming from team screen
    const paramTeamId = this.route.snapshot.queryParamMap.get('teamId');
    if (paramTeamId) {
      this.teamId = paramTeamId;
    }

    if (this.playerId) {
      this.isEditMode.set(true);
      this.playerService.getPlayerById(this.playerId).subscribe((p) => {
        if (p) {
          this.fullName = p.fullName;
          this.photoUrl = p.photoUrl || '';
          this.dateOfBirth = p.dateOfBirth || '';
          this.gender = p.gender || 'Male';
          this.city = p.city;
          this.mobile = p.mobile || '';
          this.email = p.email || '';
          this.role = p.role;
          this.battingStyle = p.battingStyle;
          this.bowlingStyle = p.bowlingStyle;
          this.jerseyNumber = p.jerseyNumber;
          this.teamId = p.teamId || '';
          this.isCaptain = !!p.isCaptain;
          this.isViceCaptain = !!p.isViceCaptain;
          this.isWicketKeeper = !!p.isWicketKeeper;
        }
      });
    }
  }

  onSubmit(): void {
    if (!this.fullName || !this.city) return;

    this.loading.set(true);
    const selectedTeamObj = this.teams.find((t) => t.id === this.teamId);

    const payload: Partial<Player> = {
      fullName: this.fullName,
      photoUrl: this.photoUrl,
      dateOfBirth: this.dateOfBirth,
      gender: this.gender,
      city: this.city,
      mobile: this.mobile,
      email: this.email,
      role: this.role,
      battingStyle: this.battingStyle,
      bowlingStyle: this.bowlingStyle,
      jerseyNumber: this.jerseyNumber,
      teamId: this.teamId || undefined,
      teamName: selectedTeamObj?.name,
      isCaptain: this.isCaptain,
      isViceCaptain: this.isViceCaptain,
      isWicketKeeper: this.isWicketKeeper
    };

    if (this.isEditMode() && this.playerId) {
      this.playerService.updatePlayer(this.playerId, payload).subscribe({
        next: (p) => {
          this.loading.set(false);
          this.toast.show(`Player "${p.fullName}" updated successfully!`, 'success');
          this.router.navigate(['/players', p.id]);
        },
        error: () => {
          this.loading.set(false);
          this.toast.show('Failed to update player.', 'error');
        }
      });
    } else {
      this.playerService.createPlayer(payload).subscribe({
        next: (p) => {
          this.loading.set(false);
          this.toast.show(`Player "${p.fullName}" created successfully!`, 'success');
          this.router.navigate(['/players', p.id]);
        },
        error: () => {
          this.loading.set(false);
          this.toast.show('Failed to create player.', 'error');
        }
      });
    }
  }
}

