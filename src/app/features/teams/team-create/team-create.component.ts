import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TeamService } from '../../../core/services/team.service';
import { PlayerService } from '../../../core/services/player.service';
import { Team, TeamCategory } from '../../../core/models/team.model';
import { Player } from '../../../core/models/player.model';
import { ToastService } from '../../../shared/components/toast/toast-notification.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { getAvatarDataUrl, applyAvatarFallback } from '../../../shared/utils/avatar.util';

@Component({
  selector: 'app-team-create',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, IconComponent],
  template: `
    <div class="max-w-4xl mx-auto space-y-6 pb-12">
      <!-- Breadcrumb & Header -->
      <div>
        <nav class="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-2">
          <a routerLink="/teams" class="hover:text-green-600">Teams</a>
          <span>/</span>
          <span class="text-slate-700">{{ isEditMode() ? 'Edit Team' : 'Create Team' }}</span>
        </nav>
        <h1 class="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          {{ isEditMode() ? 'Edit Cricket Team' : 'Create New Cricket Team' }}
        </h1>
        <p class="text-xs sm:text-sm text-slate-500 font-medium">Configure franchise identity, home venue and initial squad</p>
      </div>

      <form (ngSubmit)="onSubmit()" class="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6">
        <!-- Team Identity Section -->
        <div>
          <h3 class="text-sm font-extrabold uppercase tracking-wider text-slate-400 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
            <app-icon name="shield" [size]="16" class="text-green-600"></app-icon> Team Identity
          </h3>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Team Name *</label>
              <input
                type="text"
                [(ngModel)]="name"
                name="name"
                required
                placeholder="e.g. Royal Strikers"
                class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
              />
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Short Name (Code) *</label>
              <input
                type="text"
                [(ngModel)]="shortName"
                name="shortName"
                required
                maxlength="5"
                placeholder="e.g. RS"
                class="w-full px-4 py-2.5 text-sm uppercase bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-bold"
              />
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Category</label>
              <select
                [(ngModel)]="category"
                name="category"
                class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium cursor-pointer"
              >
                <option value="Club">Club</option>
                <option value="Corporate">Corporate</option>
                <option value="Academy">Academy</option>
                <option value="College">College</option>
                <option value="School">School</option>
                <option value="Open">Open</option>
              </select>
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Team Jersey Color</label>
              <div class="flex items-center gap-3">
                <input
                  type="color"
                  [(ngModel)]="teamColor"
                  name="teamColor"
                  class="w-10 h-10 rounded-xl cursor-pointer border border-slate-200 p-1"
                />
                <span class="text-xs font-mono font-bold text-slate-600">{{ teamColor }}</span>
              </div>
            </div>

            <div class="sm:col-span-2">
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Logo URL</label>
              <div class="flex items-center gap-3">
                <input
                  type="url"
                  [(ngModel)]="logoUrl"
                  name="logoUrl"
                  placeholder="https://... logo image URL"
                  class="flex-1 px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
                />
                <img
                  [src]="logoUrl || avatar(shortName || name || 'Team', teamColor)"
                  (error)="onImgError($event, shortName || name || 'Team', teamColor)"
                  alt="Preview"
                  class="w-10 h-10 rounded-xl object-cover ring-2 ring-slate-200 shrink-0"
                />
              </div>
            </div>

            <div class="sm:col-span-2">
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Description</label>
              <textarea
                [(ngModel)]="description"
                name="description"
                rows="2"
                placeholder="Brief history or motto of the team..."
                class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
              ></textarea>
            </div>
          </div>
        </div>

        <!-- Location & Home Ground -->
        <div>
          <h3 class="text-sm font-extrabold uppercase tracking-wider text-slate-400 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
            <app-icon name="mapPin" [size]="16" class="text-green-600"></app-icon> Location & Ground
          </h3>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">State</label>
              <input
                type="text"
                [(ngModel)]="state"
                name="state"
                placeholder="e.g. Maharashtra"
                class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
              />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Country</label>
              <input
                type="text"
                [(ngModel)]="country"
                name="country"
                placeholder="India"
                class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
              />
            </div>
            <div class="sm:col-span-3">
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Home Ground</label>
              <input
                type="text"
                [(ngModel)]="homeGround"
                name="homeGround"
                placeholder="e.g. Wankhede Cricket Stadium"
                class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
              />
            </div>
          </div>
        </div>

        <!-- Management & Leadership -->
        <div>
          <h3 class="text-sm font-extrabold uppercase tracking-wider text-slate-400 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
            <app-icon name="user" [size]="16" class="text-green-600"></app-icon> Leadership & Officials
          </h3>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Captain</label>
              <select
                [(ngModel)]="captainId"
                name="captainId"
                class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium cursor-pointer"
              >
                <option value="">Select Captain...</option>
                <option *ngFor="let p of availablePlayers" [value]="p.id">
                  {{ p.fullName }} ({{ p.role }})
                </option>
              </select>
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Vice-Captain</label>
              <select
                [(ngModel)]="viceCaptainId"
                name="viceCaptainId"
                class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium cursor-pointer"
              >
                <option value="">Select Vice-Captain...</option>
                <option *ngFor="let p of availablePlayers" [value]="p.id">
                  {{ p.fullName }} ({{ p.role }})
                </option>
              </select>
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Head Coach</label>
              <input
                type="text"
                [(ngModel)]="coachName"
                name="coachName"
                placeholder="e.g. Rahul Dravid"
                class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
              />
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Contact Number</label>
              <input
                type="tel"
                [(ngModel)]="contactNumber"
                name="contactNumber"
                placeholder="+91 98765 00000"
                class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
              />
            </div>
          </div>
        </div>

        <!-- Submit & Cancel Buttons -->
        <div class="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
          <a
            routerLink="/teams"
            class="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs sm:text-sm hover:bg-slate-50 transition-colors"
          >
            Cancel
          </a>
          <button
            type="submit"
            [disabled]="loading() || !name || !shortName"
            class="px-6 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-extrabold text-xs sm:text-sm shadow-md shadow-green-600/25 transition-all disabled:opacity-50"
          >
            {{ loading() ? 'Saving...' : (isEditMode() ? 'Update Team' : 'Save Team') }}
          </button>
        </div>
      </form>
    </div>
  `
})
export class TeamCreateComponent implements OnInit {
  private readonly teamService = inject(TeamService);
  private readonly playerService = inject(PlayerService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  readonly avatar = getAvatarDataUrl;
  readonly onImgError = applyAvatarFallback;

  readonly isEditMode = signal(false);
  readonly loading = signal(false);
  teamId: string | null = null;

  name = '';
  shortName = '';
  logoUrl = '';
  city = '';
  state = '';
  country = 'India';
  category: TeamCategory = 'Club';
  description = '';
  teamColor = '#16a34a';
  homeGround = '';
  captainId = '';
  viceCaptainId = '';
  coachName = '';
  contactNumber = '';

  availablePlayers: Player[] = [];

  ngOnInit(): void {
    this.availablePlayers = this.playerService.players();
    this.teamId = this.route.snapshot.paramMap.get('id');

    if (this.teamId) {
      this.isEditMode.set(true);
      this.teamService.getTeamById(this.teamId).subscribe((team) => {
        if (team) {
          this.name = team.name;
          this.shortName = team.shortName;
          this.logoUrl =
            team.logoUrl && !team.logoUrl.startsWith('data:image/svg+xml')
              ? team.logoUrl
              : '';
          this.city = team.city;
          this.state = team.state || '';
          this.country = team.country || 'India';
          this.category = team.category;
          this.description = team.description || '';
          this.teamColor = team.teamColor || '#16a34a';
          this.homeGround = team.homeGround || '';
          this.captainId = team.captainId || '';
          this.viceCaptainId = team.viceCaptainId || '';
          this.coachName = team.coachName || '';
          this.contactNumber = team.contactNumber || '';
        }
      });
    }
  }

  onSubmit(): void {
    if (!this.name || !this.shortName) return;

    this.loading.set(true);
    const captainObj = this.availablePlayers.find((p) => p.id === this.captainId);
    const viceCaptainObj = this.availablePlayers.find((p) => p.id === this.viceCaptainId);

    const payload: Partial<Team> = {
      name: this.name,
      shortName: this.shortName.toUpperCase(),
      logoUrl: this.logoUrl,
      city: this.city,
      state: this.state,
      country: this.country,
      category: this.category,
      description: this.description,
      teamColor: this.teamColor,
      homeGround: this.homeGround,
      captainId: this.captainId || undefined,
      captainName: captainObj?.fullName,
      viceCaptainId: this.viceCaptainId || undefined,
      viceCaptainName: viceCaptainObj?.fullName,
      coachName: this.coachName,
      contactNumber: this.contactNumber
    };

    if (this.isEditMode() && this.teamId) {
      this.teamService.updateTeam(this.teamId, payload).subscribe({
        next: (team) => {
          this.loading.set(false);
          this.toast.show(`Team "${team.name}" updated successfully!`, 'success');
          this.router.navigate(['/teams', team.id]);
        },
        error: () => {
          this.loading.set(false);
          this.toast.show('Failed to update team.', 'error');
        }
      });
    } else {
      this.teamService.createTeam(payload).subscribe({
        next: (team) => {
          this.loading.set(false);
          this.toast.show(`Team "${team.name}" created successfully!`, 'success');
          this.router.navigate(['/teams', team.id]);
        },
        error: () => {
          this.loading.set(false);
          this.toast.show('Failed to create team.', 'error');
        }
      });
    }
  }
}

