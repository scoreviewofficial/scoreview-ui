import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TournamentService } from '../../../core/services/tournament.service';
import { TeamService } from '../../../core/services/team.service';
import {
  Tournament,
  TournamentFormat,
  TournamentStatus,
  BallType,
  PitchType
} from '../../../core/models/tournament.model';
import { Team } from '../../../core/models/team.model';
import { ToastService } from '../../../shared/components/toast/toast-notification.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { CricketMastersService } from '../../../core/services/cricket-masters.service';

@Component({
  selector: 'app-tournament-create',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, IconComponent],
  template: `
    <div class="max-w-4xl mx-auto space-y-6 pb-12">
      <!-- Breadcrumb & Header -->
      <div>
        <nav class="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-2">
          <a routerLink="/tournaments" class="hover:text-green-600">Tournaments</a>
          <span>/</span>
          <span class="text-slate-700">{{ isEditMode() ? 'Edit Tournament' : 'Create Tournament' }}</span>
        </nav>
        <h1 class="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          {{ isEditMode() ? 'Edit Tournament' : 'Create Cricket Tournament' }}
        </h1>
        <p class="text-xs sm:text-sm text-slate-500 font-medium">Configure format, match rules, venues and participating teams</p>
      </div>

      <form (ngSubmit)="onSubmit()" class="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6">
        <!-- Required Fields Only (Simple & Fast) -->
        <div class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Tournament Name *</label>
            <input
              type="text"
              [(ngModel)]="name"
              name="name"
              required
              placeholder="e.g. Premier Super T20 Championship 2026"
              class="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium text-slate-900"
            />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Ground / Venue *
              </label>
              <select
                [(ngModel)]="groundId"
                (ngModelChange)="onGroundChange($event)"
                name="groundId"
                required
                class="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium text-slate-900 cursor-pointer"
              >
                <option value="">Select Ground</option>
                <option *ngFor="let ground of availableGrounds" [value]="ground.id">
                  {{ ground.name }}
                </option>
              </select>
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                City *
              </label>
              <input
                type="text"
                [(ngModel)]="city"
                name="city"
                required
                placeholder="e.g. Chennai"
                class="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium text-slate-900"
              />
            </div>
          </div>
        </div>

        <!-- Optional Details Toggle -->
        <div>
          <button
            type="button"
            (click)="showMoreDetails.set(!showMoreDetails())"
            class="inline-flex items-center gap-2 text-xs font-extrabold text-green-700 hover:text-green-800 bg-green-50 hover:bg-green-100 border border-green-200 px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
          >
            <span>{{ showMoreDetails() ? '− Hide optional details' : '+ More details (optional)' }}</span>
          </button>
        </div>

        <!-- Collapsible Optional Sections -->
        <div *ngIf="showMoreDetails()" class="space-y-6 pt-2 border-t border-slate-100">
          <!-- Dates, Format & Organizer -->
          <div>
            <h3 class="text-sm font-extrabold uppercase tracking-wider text-slate-400 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
              <app-icon name="trophy" [size]="16" class="text-green-600"></app-icon> Schedule & Organizer
            </h3>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Format</label>
                <select
                  [(ngModel)]="format"
                  name="format"
                  class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium cursor-pointer"
                >
                  <option value="League">League</option>
                  <option value="Knockout">Knockout</option>
                  <option value="League + Knockout">League + Knockout</option>
                  <option value="Round Robin">Round Robin</option>
                </select>
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Status</label>
                <select
                  [(ngModel)]="status"
                  name="status"
                  class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium cursor-pointer"
                >
                  <option value="Upcoming">Upcoming</option>
                  <option value="Registration Open">Registration Open</option>
                  <option value="Ongoing">Ongoing</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Start Date</label>
                <input
                  type="date"
                  [(ngModel)]="startDate"
                  name="startDate"
                  class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
                />
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">End Date</label>
                <input
                  type="date"
                  [(ngModel)]="endDate"
                  name="endDate"
                  class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
                />
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Organizer Name</label>
                <input
                  type="text"
                  [(ngModel)]="organizerName"
                  name="organizerName"
                  placeholder="e.g. State Cricket Association"
                  class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
                />
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Organizer Contact</label>
                <input
                  type="text"
                  [(ngModel)]="organizerContact"
                  name="organizerContact"
                  placeholder="+91 22 2289 0000"
                  class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
                />
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Entry Fee (₹)</label>
                <input
                  type="number"
                  [(ngModel)]="entryFee"
                  name="entryFee"
                  min="0"
                  placeholder="0"
                  class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
                />
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Banner Image URL</label>
                <input
                  type="url"
                  [(ngModel)]="bannerUrl"
                  name="bannerUrl"
                  placeholder="https://... cover image"
                  class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
                />
              </div>
            </div>
          </div>

          <!-- Match Rules Configuration -->
          <div>
            <h3 class="text-sm font-extrabold uppercase tracking-wider text-slate-400 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
              <app-icon name="settings" [size]="16" class="text-green-600"></app-icon> Match Configuration & Rules
            </h3>

            <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Overs / Innings</label>
                <input
                  type="number"
                  [(ngModel)]="oversPerInnings"
                  (ngModelChange)="onOversChange($event)"
                  name="oversPerInnings"
                  min="1"
                  max="50"
                  class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-bold"
                />
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Max Overs / Bowler</label>
                <input
                  type="number"
                  [(ngModel)]="maxOversPerBowler"
                  name="maxOversPerBowler"
                  min="1"
                  class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-bold"
                />
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Ball Type</label>
                <select
                  [(ngModel)]="ballType"
                  name="ballType"
                  class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium cursor-pointer"
                >
                  <option value="Leather">Leather</option>
                  <option value="Tennis">Tennis</option>
                  <option value="Synthetic">Synthetic</option>
                  <option value="Tape Ball">Tape Ball</option>
                </select>
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Pitch Type</label>
                <select
                  [(ngModel)]="pitchType"
                  name="pitchType"
                  class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium cursor-pointer"
                >
                  <option value="Turf">Turf</option>
                  <option value="Matting">Matting</option>
                  <option value="Astro Turf">Astro Turf</option>
                  <option value="Cement">Cement</option>
                  <option value="Clay">Clay</option>
                </select>
              </div>
            </div>
          </div>

          <!-- Participating Teams Selection -->
          <div>
            <h3 class="text-sm font-extrabold uppercase tracking-wider text-slate-400 mb-2 pb-2 border-b border-slate-100 flex items-center gap-2">
              <app-icon name="shield" [size]="16" class="text-green-600"></app-icon> Select Participating Teams
            </h3>
            <p class="text-xs text-slate-500 mb-3">Choose the teams that will participate and compete in the points table.</p>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto">
              <label
                *ngFor="let t of availableTeams"
                class="p-3 rounded-2xl border flex items-center justify-between cursor-pointer transition-colors"
                [ngClass]="{
                  'bg-green-50/60 border-green-500/60 text-green-900': isTeamSelected(t.id),
                  'border-slate-200 hover:bg-slate-50 text-slate-700': !isTeamSelected(t.id)
                }"
              >
                <div class="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    [checked]="isTeamSelected(t.id)"
                    (change)="toggleTeam(t.id)"
                    class="w-4 h-4 text-green-600 rounded"
                  />
                  <div>
                    <p class="font-extrabold text-xs">{{ t.name }}</p>
                    <span class="text-[10px] text-slate-400">{{ t.shortName }} &bull; {{ t.city }}</span>
                  </div>
                </div>
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">{{ t.category }}</span>
              </label>
            </div>
          </div>
        </div>

        <!-- Buttons -->
        <div class="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
          <a
            routerLink="/tournaments"
            class="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs sm:text-sm hover:bg-slate-50 transition-colors"
          >
            Cancel
          </a>
          <button
            type="submit"
            [disabled]="loading() || !name.trim() || !groundId || !city.trim()"
            class="px-6 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-extrabold text-xs sm:text-sm shadow-md shadow-green-600/25 transition-all disabled:opacity-50"
          >
            {{ loading() ? 'Saving...' : (isEditMode() ? 'Update Tournament' : 'Create Tournament') }}
          </button>
        </div>
      </form>
    </div>
  `
})

export class TournamentCreateComponent implements OnInit {
  private readonly tournamentService = inject(TournamentService);
  private readonly teamService = inject(TeamService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly masters = inject(CricketMastersService);

  readonly isEditMode = signal(false);
  readonly loading = signal(false);
  readonly showMoreDetails = signal(false);

  tourId: string | null = null;

  // Tournament Details
  name = '';
  format: TournamentFormat = 'League + Knockout';
  status: TournamentStatus = 'Upcoming';

  startDate = new Date().toISOString().split('T')[0];
  endDate = new Date(Date.now() + 30 * 86400000)
    .toISOString()
    .split('T')[0];

  organizerName = '';
  organizerContact = '';
  bannerUrl = '';

  // Venue & City
  groundId = '';
  venue = '';

  city = '';
  entryFee = 0;

  // Tournament Rules
  oversPerInnings = 20;
  maxOversPerBowler = 4;

  // Existing frontend values
  ballType: BallType = 'Leather';
  pitchType: PitchType = 'Turf';

  participatingTeamIds: string[] = [];

  // Ground Master Dropdown
  availableGrounds: {
    id: string;
    name: string;
    city?: string;
  }[] = [];

  // Team List
  availableTeams: Team[] = [];

  ngOnInit(): void {
    this.availableTeams = this.teamService.teams();

    this.tourId = this.route.snapshot.paramMap.get('id');

    // Load Cricket Master data
    this.masters.loadAll().subscribe({
      next: () => {
        // Populate Ground dropdown
        this.availableGrounds = this.masters
          .grounds()
          .filter((ground) => ground.isActive)
          .map((ground) => ({
            id: ground.id,
            name: ground.name,
            city: ground.city,
          }));

        console.log('Available Grounds:', this.availableGrounds);

        // Edit Tournament
        if (this.tourId) {
          this.isEditMode.set(true);

          this.tournamentService
            .getTournamentById(this.tourId)
            .subscribe({
              next: (t) => {
                if (t) {
                  this.name = t.name;
                  this.format = t.format;
                  this.status = t.status;

                  this.startDate = t.startDate;
                  this.endDate = t.endDate;

                  this.organizerName = t.organizerName;
                  this.organizerContact = t.organizerContact || '';

                  this.bannerUrl = t.bannerUrl || '';

                  this.venue = t.venue;
                  this.city = t.city;
                  this.entryFee = t.entryFee || 0;

                  this.oversPerInnings = t.rules.oversPerInnings;
                  this.maxOversPerBowler = t.rules.maxOversPerBowler;

                  this.ballType = t.ballType;
                  this.pitchType = t.pitchType;

                  this.participatingTeamIds = [
                    ...t.participatingTeamIds,
                  ];

                  // Select existing Ground
                  const selectedGround = this.availableGrounds.find(
                    (ground) => ground.name === t.venue
                  );

                  this.groundId = selectedGround?.id || '';
                }
              },
              error: (error) => {
                console.error('Failed to load tournament:', error);
              },
            });
        } else {
          // Auto select first 4 teams for convenience
          this.participatingTeamIds = this.availableTeams
            .slice(0, 4)
            .map((t) => t.id);
        }
      },
      error: (error) => {
        console.error('Failed to load cricket masters:', error);
      },
    });
  }

  onOversChange(overs: number): void {
    this.maxOversPerBowler = Math.ceil(overs / 5);
  }

  onGroundChange(groundId: string): void {
    const selected = this.availableGrounds.find((g) => g.id === groundId);
    if (selected) {
      this.venue = selected.name;
      if (!this.city.trim() && selected.city) {
        this.city = selected.city;
      }
    }
  }

  isTeamSelected(teamId: string): boolean {
    return this.participatingTeamIds.includes(teamId);
  }

  toggleTeam(teamId: string): void {
    if (this.participatingTeamIds.includes(teamId)) {
      this.participatingTeamIds =
        this.participatingTeamIds.filter((id) => id !== teamId);
    } else {
      this.participatingTeamIds.push(teamId);
    }
  }

  onSubmit(): void {
    if (!this.name || !this.groundId || !this.city) {
      this.toast.show(
        'Please enter tournament name, select ground, and enter city.',
        'error'
      );
      return;
    }

    this.loading.set(true);

    const payload: Partial<Tournament> & {
      groundId?: string;
    } = {
      name: this.name,
      format: this.format,
      status: this.status,
      startDate: this.startDate,
      endDate: this.endDate,

      organizerName: this.organizerName.trim() || 'Organizer',
      organizerContact: this.organizerContact,

      bannerUrl: this.bannerUrl,

      // Selected Ground Master ID
      groundId: this.groundId,

      venue: this.venue,
      city: this.city,
      entryFee: this.entryFee,

      ballType: this.ballType,
      pitchType: this.pitchType,

      rules: {
        oversPerInnings: Number(this.oversPerInnings),
        maxOversPerBowler: Number(this.maxOversPerBowler),
        playersPerTeam: 11,
        minimumPlayers: 8,
        pointsForWin: 2,
        pointsForTie: 1,
        pointsForNoResult: 1,
        pointsForLoss: 0,
        powerplayOvers: Math.round(
          Number(this.oversPerInnings) * 0.3
        )
      },

      participatingTeamIds: this.participatingTeamIds
    };

    if (this.isEditMode() && this.tourId) {
      this.tournamentService
        .updateTournament(this.tourId, payload)
        .subscribe({
          next: (t) => {
            this.loading.set(false);

            this.toast.show(
              `Tournament "${t.name}" updated!`,
              'success'
            );

            this.router.navigate(['/tournaments', t.id]);
          },
          error: () => {
            this.loading.set(false);

            this.toast.show(
              'Failed to update tournament.',
              'error'
            );
          }
        });
    } else {
      this.tournamentService
        .createTournament(payload)
        .subscribe({
          next: (t) => {
            this.loading.set(false);

            this.toast.show(
              `Tournament "${t.name}" created!`,
              'success'
            );

            this.router.navigate(['/tournaments', t.id]);
          },
          error: (error) => {
            this.loading.set(false);

            this.toast.show(
              error?.error?.message ||
              error?.message ||
              'Failed to create tournament.',
              'error'
            );
          }
        });
    }
  }
}

