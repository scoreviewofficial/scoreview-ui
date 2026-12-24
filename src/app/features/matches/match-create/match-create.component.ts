import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatchService } from '../../../core/services/match.service';
import { TeamService } from '../../../core/services/team.service';
import { TournamentService } from '../../../core/services/tournament.service';
import { PlayerService } from '../../../core/services/player.service';
import { Match, MatchFormat, TossDecision } from '../../../core/models/match.model';
import { Team } from '../../../core/models/team.model';
import { Tournament, BallType, PitchType } from '../../../core/models/tournament.model';
import { Player } from '../../../core/models/player.model';
import { ToastService } from '../../../shared/components/toast/toast-notification.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';

@Component({
  selector: 'app-match-create',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, IconComponent],
  template: `
    <div class="max-w-4xl mx-auto space-y-6 pb-12">
      <!-- Breadcrumb & Header -->
      <div>
        <nav class="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-2">
          <a routerLink="/matches" class="hover:text-green-600">Matches</a>
          <span>/</span>
          <span class="text-slate-700">Create Match</span>
        </nav>
        <h1 class="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Schedule Cricket Match</h1>
        <p class="text-xs sm:text-sm text-slate-500 font-medium">Select teams, playing XI, toss details and match conditions</p>
      </div>

      <form (ngSubmit)="onSubmit(false)" class="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6">
        <!-- Required Fields Only (Simple & Fast) -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Team A (Host) *</label>
            <select
              [(ngModel)]="teamAId"
              (ngModelChange)="onTeamAChange()"
              name="teamAId"
              required
              class="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium text-slate-900 cursor-pointer"
            >
              <option value="">Select Team A...</option>
              <option *ngFor="let t of availableTeams" [value]="t.id" [disabled]="t.id === teamBId">
                {{ t.name }} ({{ t.shortName }})
              </option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Team B (Visitor) *</label>
            <select
              [(ngModel)]="teamBId"
              (ngModelChange)="onTeamBChange()"
              name="teamBId"
              required
              class="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium text-slate-900 cursor-pointer"
            >
              <option value="">Select Team B...</option>
              <option *ngFor="let t of availableTeams" [value]="t.id" [disabled]="t.id === teamAId">
                {{ t.name }} ({{ t.shortName }})
              </option>
            </select>
          </div>

          <div class="sm:col-span-2">
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Venue / Ground *</label>
            <input
              type="text"
              [(ngModel)]="venue"
              name="venue"
              required
              placeholder="e.g. City Cricket Ground"
              class="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium text-slate-900"
            />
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
          <!-- Tournament & Title -->
          <div>
            <h3 class="text-sm font-extrabold uppercase tracking-wider text-slate-400 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
              <app-icon name="activity" [size]="16" class="text-green-600"></app-icon> Tournament & Title
            </h3>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Tournament / Series</label>
                <select
                  [(ngModel)]="tournamentId"
                  (ngModelChange)="onTournamentChange($event)"
                  name="tournamentId"
                  class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium cursor-pointer"
                >
                  <option value="">Friendly / Bilateral Series (No Tournament)</option>
                  <option *ngFor="let tour of tournaments" [value]="tour.id">
                    {{ tour.name }} ({{ tour.format }})
                  </option>
                </select>
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Match Title</label>
                <input
                  type="text"
                  [(ngModel)]="title"
                  name="title"
                  placeholder="Auto-generated e.g. Team A vs Team B"
                  class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
                />
              </div>
            </div>
          </div>

          <!-- Date & Time -->
          <div>
            <h3 class="text-sm font-extrabold uppercase tracking-wider text-slate-400 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
              <app-icon name="calendar" [size]="16" class="text-green-600"></app-icon> Date & Time
            </h3>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Date</label>
                <input
                  type="date"
                  [(ngModel)]="scheduledDate"
                  name="scheduledDate"
                  class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
                />
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Time</label>
                <input
                  type="time"
                  [(ngModel)]="scheduledTime"
                  name="scheduledTime"
                  class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium"
                />
              </div>
            </div>
          </div>

          <!-- Match Format & Rules -->
          <div>
            <h3 class="text-sm font-extrabold uppercase tracking-wider text-slate-400 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
              <app-icon name="settings" [size]="16" class="text-green-600"></app-icon> Format & Rules
            </h3>

            <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Format</label>
                <select
                  [(ngModel)]="format"
                  (ngModelChange)="onFormatChange($event)"
                  name="format"
                  class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium cursor-pointer"
                >
                  <option value="T10">T10</option>
                  <option value="T20">T20</option>
                  <option value="T30">T30</option>
                  <option value="T40">T40</option>
                  <option value="T50">T50</option>
                  <option value="Custom">Custom</option>
                </select>
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Total Overs</label>
                <input
                  type="number"
                  [(ngModel)]="totalOvers"
                  (ngModelChange)="maxOversPerBowler = Math.ceil($event / 5)"
                  name="totalOvers"
                  min="1"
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
                </select>
              </div>
            </div>
          </div>

          <!-- Toss -->
          <div>
            <h3 class="text-sm font-extrabold uppercase tracking-wider text-slate-400 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
              <app-icon name="cricketBall" [size]="16" class="text-amber-500"></app-icon> Toss Conduct
            </h3>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Toss Winner</label>
                <select
                  [(ngModel)]="tossWinnerId"
                  name="tossWinnerId"
                  class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium cursor-pointer"
                >
                  <option value="">Conduct toss later...</option>
                  <option *ngIf="teamAId" [value]="teamAId">Team A: {{ getTeamName(teamAId) }}</option>
                  <option *ngIf="teamBId" [value]="teamBId">Team B: {{ getTeamName(teamBId) }}</option>
                </select>
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Elected To</label>
                <select
                  [(ngModel)]="tossDecision"
                  name="tossDecision"
                  class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 font-medium cursor-pointer"
                >
                  <option value="bat">Bat First</option>
                  <option value="bowl">Bowl First</option>
                </select>
              </div>
            </div>
          </div>

          <!-- Playing XI Squad Selection -->
          <div *ngIf="teamAId && teamBId" class="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
            <!-- Team A Playing XI -->
            <div class="bg-slate-50/70 p-4 rounded-2xl border border-slate-200 space-y-2">
              <h4 class="font-extrabold text-xs text-slate-900 uppercase tracking-wider">
                {{ getTeamName(teamAId) }} Squad ({{ teamAPlayers.length }} Selected)
              </h4>
              <div class="max-h-48 overflow-y-auto space-y-1">
                <label *ngFor="let p of getSquad(teamAId)" class="flex items-center gap-2 p-1.5 hover:bg-white rounded-lg text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    [checked]="teamAPlayers.includes(p.id)"
                    (change)="togglePlayer(teamAPlayers, p.id)"
                    class="w-3.5 h-3.5 text-green-600 rounded"
                  />
                  <span class="font-semibold text-slate-800">{{ p.fullName }}</span>
                  <span class="text-[10px] text-slate-400">({{ p.role }})</span>
                </label>
              </div>
            </div>

            <!-- Team B Playing XI -->
            <div class="bg-slate-50/70 p-4 rounded-2xl border border-slate-200 space-y-2">
              <h4 class="font-extrabold text-xs text-slate-900 uppercase tracking-wider">
                {{ getTeamName(teamBId) }} Squad ({{ teamBPlayers.length }} Selected)
              </h4>
              <div class="max-h-48 overflow-y-auto space-y-1">
                <label *ngFor="let p of getSquad(teamBId)" class="flex items-center gap-2 p-1.5 hover:bg-white rounded-lg text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    [checked]="teamBPlayers.includes(p.id)"
                    (change)="togglePlayer(teamBPlayers, p.id)"
                    class="w-3.5 h-3.5 text-green-600 rounded"
                  />
                  <span class="font-semibold text-slate-800">{{ p.fullName }}</span>
                  <span class="text-[10px] text-slate-400">({{ p.role }})</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        <!-- Buttons -->
        <div class="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-end gap-3">
          <a
            routerLink="/matches"
            class="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs sm:text-sm hover:bg-slate-50 transition-colors"
          >
            Cancel
          </a>
          <button
            type="submit"
            [disabled]="loading() || !teamAId || !teamBId || !venue.trim()"
            class="px-5 py-2.5 rounded-xl border border-green-600 text-green-700 font-extrabold text-xs sm:text-sm hover:bg-green-50 transition-colors disabled:opacity-50"
          >
            Schedule Match
          </button>
          <button
            type="button"
            (click)="onSubmit(true)"
            [disabled]="loading() || !teamAId || !teamBId || !venue.trim()"
            class="px-6 py-2.5 rounded-xl bg-green-600 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white font-extrabold text-xs sm:text-sm shadow-md shadow-green-600/25 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            <app-icon name="cricketBat" [size]="16"></app-icon> Start Live Scoring
          </button>
        </div>
      </form>
    </div>
  `
})
export class MatchCreateComponent implements OnInit {
  protected readonly Math = Math;

  private readonly matchService = inject(MatchService);
  private readonly teamService = inject(TeamService);
  private readonly tournamentService = inject(TournamentService);
  private readonly playerService = inject(PlayerService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly loading = signal(false);
  readonly showMoreDetails = signal(false);

  title = '';
  tournamentId = '';
  teamAId = '';
  teamBId = '';
  scheduledDate = new Date().toISOString().split('T')[0];
  scheduledTime = '19:30';
  venue = 'City Cricket Ground';
  format: MatchFormat = 'T20';
  totalOvers = 20;
  maxOversPerBowler = 4;
  ballType: BallType = 'Leather';
  pitchType: PitchType = 'Turf';
  tossWinnerId = '';
  tossDecision: TossDecision = 'bat';

  teamAPlayers: string[] = [];
  teamBPlayers: string[] = [];

  tournaments: Tournament[] = [];
  availableTeams: Team[] = [];

  ngOnInit(): void {
    this.tournaments = this.tournamentService.tournaments();
    this.availableTeams = this.teamService.teams();

    const paramTour = this.route.snapshot.queryParamMap.get('tournamentId');
    if (paramTour) {
      this.tournamentId = paramTour;
      this.onTournamentChange(paramTour);
    }

    const paramTeamA = this.route.snapshot.queryParamMap.get('teamAId');
    if (paramTeamA) {
      this.teamAId = paramTeamA;
      this.onTeamAChange();
    }
  }

  onTournamentChange(tourId: string): void {
    const tour = this.tournaments.find((t) => t.id === tourId);
    if (tour) {
      this.venue = tour.venue;
      this.totalOvers = tour.rules.oversPerInnings;
      this.maxOversPerBowler = tour.rules.maxOversPerBowler;
      this.ballType = tour.ballType;
      this.pitchType = tour.pitchType;
    }
  }

  onTeamAChange(): void {
    const teamA = this.availableTeams.find((t) => t.id === this.teamAId);
    if (teamA) {
      this.teamAPlayers = [...teamA.playerIds];
      this.updateTitle();
    }
  }

  onTeamBChange(): void {
    const teamB = this.availableTeams.find((t) => t.id === this.teamBId);
    if (teamB) {
      this.teamBPlayers = [...teamB.playerIds];
      this.updateTitle();
    }
  }

  onFormatChange(f: MatchFormat): void {
    if (f === 'T10') {
      this.totalOvers = 10;
      this.maxOversPerBowler = 2;
    } else if (f === 'T20') {
      this.totalOvers = 20;
      this.maxOversPerBowler = 4;
    } else if (f === 'T50') {
      this.totalOvers = 50;
      this.maxOversPerBowler = 10;
    }
  }

  updateTitle(): void {
    const a = this.getTeamName(this.teamAId);
    const b = this.getTeamName(this.teamBId);
    if (a && b) {
      this.title = `${a} vs ${b}`;
    }
  }

  getTeamName(id: string): string {
    return this.availableTeams.find((t) => t.id === id)?.name || '';
  }

  getSquad(teamId: string): Player[] {
    return this.playerService.players().filter((p) => p.teamId === teamId);
  }

  togglePlayer(list: string[], playerId: string): void {
    const idx = list.indexOf(playerId);
    if (idx > -1) {
      list.splice(idx, 1);
    } else {
      list.push(playerId);
    }
  }

  onSubmit(startNow: boolean): void {
    if (!this.teamAId || !this.teamBId || !this.venue) return;

    this.loading.set(true);
    const tour = this.tournaments.find((t) => t.id === this.tournamentId);
    const teamA = this.availableTeams.find((t) => t.id === this.teamAId);
    const teamB = this.availableTeams.find((t) => t.id === this.teamBId);

    const payload: Partial<Match> = {
      title: this.title || `${teamA?.name} vs ${teamB?.name}`,
      tournamentId: this.tournamentId || undefined,
      tournamentName: tour?.name,
      teamAId: this.teamAId,
      teamAName: teamA?.name,
      teamAShortName: teamA?.shortName,
      teamALogoUrl: teamA?.logoUrl,
      teamBId: this.teamBId,
      teamBName: teamB?.name,
      teamBShortName: teamB?.shortName,
      teamBLogoUrl: teamB?.logoUrl,
      status: startNow ? 'Live' : 'Upcoming',
      scheduledDate: this.scheduledDate,
      scheduledTime: this.scheduledTime,
      venue: this.venue,
      format: this.format,
      totalOvers: Number(this.totalOvers),
      maxOversPerBowler: Number(this.maxOversPerBowler),
      ballType: this.ballType,
      pitchType: this.pitchType,
      toss: this.tossWinnerId
        ? {
            winnerId: this.tossWinnerId,
            winnerName: this.getTeamName(this.tossWinnerId),
            decision: this.tossDecision
          }
        : undefined,
      playingXI: {
        teamA: this.teamAPlayers,
        teamB: this.teamBPlayers,
        teamACaptainId: teamA?.captainId,
        teamBCaptainId: teamB?.captainId
      }
    };

    this.matchService.createMatch(payload).subscribe({
      next: (m) => {
        this.loading.set(false);
        this.toast.show(`Match "${m.title}" created successfully!`, 'success');
        if (startNow) {
          this.router.navigate(['/matches', m.id, 'live-scoring']);
        } else {
          this.router.navigate(['/matches', m.id]);
        }
      },
      error: () => {
        this.loading.set(false);
        this.toast.show('Failed to create match.', 'error');
      }
    });
  }
}

