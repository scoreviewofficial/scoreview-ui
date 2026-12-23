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
    <div class="max-w-xl mx-auto space-y-4 pb-12">
      <!-- Simple Header -->
      <div class="flex items-center justify-between gap-2">
        <a routerLink="/players" class="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-600 hover:text-green-600">
          <app-icon name="arrow-left" [size]="16"></app-icon> Players
        </a>
      </div>

      <form (ngSubmit)="onSubmit()" class="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-7 space-y-5">
        <div>
          <h1 class="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {{ isEditMode() ? 'Edit Player' : 'Add Player' }}
          </h1>
          <p class="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
            Only Player Name is required. Everything else is optional.
          </p>
        </div>

        <!-- 1. Player Name (Only Required Field) -->
        <div>
          <label class="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1.5">
            Player Name <span class="text-red-500">*</span>
          </label>
          <input
            type="text"
            [(ngModel)]="fullName"
            name="fullName"
            required
            placeholder="e.g. Virat Kohli"
            class="w-full px-4 py-3 text-base bg-slate-50 border-2 border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 font-bold"
          />
        </div>

        <!-- 2. Role (4 Simple Tap Buttons) -->
        <div>
          <label class="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1.5">
            Role
          </label>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              *ngFor="let r of roleOptions"
              type="button"
              (click)="role = r.value"
              class="py-3 px-2 rounded-2xl border-2 text-xs font-black transition-all active:scale-95"
              [ngClass]="role === r.value
                ? 'border-green-600 bg-green-50 text-green-800'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-green-400'"
            >
              {{ r.label }}
            </button>
          </div>
        </div>

        <!-- 3. Team (Optional) -->
        <div>
          <label class="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1.5">
            Team <span class="text-slate-400 font-semibold normal-case">(Optional)</span>
          </label>
          <select
            [(ngModel)]="teamId"
            name="teamId"
            class="w-full px-4 py-3 text-sm bg-slate-50 border-2 border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-bold cursor-pointer"
          >
            <option value="">No Team (Free Agent)</option>
            <option *ngFor="let t of teams" [value]="t.id">
              {{ t.name }}
            </option>
          </select>
        </div>

        <!-- Toggle Optional Extra Fields -->
        <button
          type="button"
          (click)="showMore.set(!showMore())"
          class="w-full py-2.5 px-4 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-600 flex items-center justify-center gap-1.5 transition-colors"
        >
          <span>{{ showMore() ? 'Hide optional details' : '+ More details (optional)' }}</span>
        </button>

        <!-- Optional Details (Hidden by default) -->
        <div *ngIf="showMore()" class="space-y-4 pt-2 border-t border-slate-100">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-600 mb-1">City</label>
              <input
                type="text"
                [(ngModel)]="city"
                name="city"
                placeholder="e.g. Chennai"
                class="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl font-medium"
              />
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-600 mb-1">Jersey Number</label>
              <input
                type="number"
                [(ngModel)]="jerseyNumber"
                name="jerseyNumber"
                min="1"
                max="99"
                placeholder="e.g. 18"
                class="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl font-bold"
              />
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-600 mb-1">Mobile</label>
              <input
                type="tel"
                [(ngModel)]="mobile"
                name="mobile"
                placeholder="+91 98765 43210"
                class="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl font-medium"
              />
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-600 mb-1">Gender</label>
              <select
                [(ngModel)]="gender"
                name="gender"
                class="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl font-medium"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-600 mb-1">Batting Style</label>
              <select
                [(ngModel)]="battingStyle"
                name="battingStyle"
                class="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl font-medium"
              >
                <option value="Right-handed">Right-handed</option>
                <option value="Left-handed">Left-handed</option>
              </select>
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-600 mb-1">Bowling Style</label>
              <select
                [(ngModel)]="bowlingStyle"
                name="bowlingStyle"
                class="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl font-medium"
              >
                <option value="Right-arm fast">Right-arm fast</option>
                <option value="Right-arm medium">Right-arm medium</option>
                <option value="Right-arm spin">Right-arm spin</option>
                <option value="Left-arm fast">Left-arm fast</option>
                <option value="Left-arm medium">Left-arm medium</option>
                <option value="Left-arm spin">Left-arm spin</option>
                <option value="None">None</option>
              </select>
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-600 mb-1">Date of Birth</label>
              <input
                type="date"
                [(ngModel)]="dateOfBirth"
                name="dateOfBirth"
                class="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl font-medium"
              />
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-600 mb-1">Email</label>
              <input
                type="email"
                [(ngModel)]="email"
                name="email"
                placeholder="player@scoreview.io"
                class="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl font-medium"
              />
            </div>

            <div class="sm:col-span-2">
              <label class="block text-xs font-bold text-slate-600 mb-1">Photo URL</label>
              <div class="flex items-center gap-3">
                <input
                  type="url"
                  [(ngModel)]="photoUrl"
                  name="photoUrl"
                  placeholder="https://... (optional)"
                  class="flex-1 px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl font-medium"
                />
                <img
                  [src]="photoUrl || avatar(fullName || 'Player', '#0f172a')"
                  (error)="onImgError($event, fullName || 'Player', '#0f172a')"
                  alt="Preview"
                  class="w-9 h-9 rounded-xl object-cover ring-1 ring-slate-200 shrink-0"
                />
              </div>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-4 pt-1">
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

        <!-- Actions -->
        <div class="pt-3 flex items-center gap-3">
          <a
            routerLink="/players"
            class="px-5 py-3 rounded-2xl border border-slate-200 text-slate-600 font-bold text-sm hover:bg-slate-50 transition-colors"
          >
            Cancel
          </a>
          <button
            type="submit"
            [disabled]="loading() || !fullName.trim()"
            class="flex-1 py-3.5 rounded-2xl bg-green-600 hover:bg-green-700 text-white font-black text-sm sm:text-base shadow-md shadow-green-600/25 transition-all disabled:opacity-45"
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
  readonly showMore = signal(false);
  playerId: string | null = null;

  readonly roleOptions: { label: string; value: PlayerRole }[] = [
    { label: 'Batter', value: 'Batter' },
    { label: 'Bowler', value: 'Bowler' },
    { label: 'All-rounder', value: 'All-rounder' },
    { label: 'Keeper', value: 'Wicketkeeper' }
  ];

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
    if (this.teams.length === 0) {
      this.teamService.getTeams().subscribe({
        next: (list) => (this.teams = list),
        error: () => {}
      });
    }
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
    if (!this.fullName.trim()) return;

    this.loading.set(true);
    const selectedTeamObj = this.teams.find((t) => t.id === this.teamId);

    const payload: Partial<Player> = {
      fullName: this.fullName.trim(),
      photoUrl: this.photoUrl,
      dateOfBirth: this.dateOfBirth,
      gender: this.gender,
      city: this.city.trim() || 'Chennai',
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

