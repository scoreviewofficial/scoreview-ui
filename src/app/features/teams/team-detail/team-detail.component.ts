import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TeamService } from '../../../core/services/team.service';
import { PlayerService } from '../../../core/services/player.service';
import { MatchService } from '../../../core/services/match.service';
import { TournamentService } from '../../../core/services/tournament.service';
import { AuthService } from '../../../core/services/auth.service';
import { Team } from '../../../core/models/team.model';
import { Player } from '../../../core/models/player.model';
import { Match } from '../../../core/models/match.model';
import { Tournament } from '../../../core/models/tournament.model';
import { PlayerCardComponent } from '../../../shared/components/player-card/player-card.component';
import { MatchCardComponent } from '../../../shared/components/match-card/match-card.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { ToastService } from '../../../shared/components/toast/toast-notification.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { getAvatarDataUrl, applyAvatarFallback } from '../../../shared/utils/avatar.util';

@Component({
  selector: 'app-team-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, PlayerCardComponent, MatchCardComponent, ModalComponent, IconComponent],
  template: `
    <div class="space-y-6 pb-12" *ngIf="team()">
      <!-- Hero Banner -->
      <div class="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div class="h-32 sm:h-40 relative" [style.backgroundColor]="team()!.teamColor || '#16a34a'">
          <div class="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent"></div>
          <div class="absolute top-4 right-4 flex items-center gap-2" *ngIf="isSuperAdmin()">
            <a
              [routerLink]="['/teams', team()!.id, 'edit']"
              class="px-3.5 py-1.5 rounded-xl bg-white/90 hover:bg-white text-slate-800 font-bold text-xs backdrop-blur-xs flex items-center gap-1.5 shadow-sm transition-all"
            >
              <app-icon name="edit" [size]="14"></app-icon> Edit Team
            </a>
          </div>
        </div>

        <div class="px-6 pb-6 pt-0 relative flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div class="flex items-end gap-4 -mt-12 sm:-mt-14">
            <img
              [src]="team()!.logoUrl || avatar(team()!.shortName || team()!.name, team()!.teamColor)"
              (error)="onImgError($event, team()!.shortName || team()!.name, team()!.teamColor)"
              alt="{{ team()!.name }} logo"
              class="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl object-cover ring-4 ring-white shadow-xl bg-white"
            />
            <div class="mb-1">
              <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-green-50 text-green-700 border border-green-200">
                {{ team()!.category }}
              </span>
              <h1 class="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">
                {{ team()!.name }}
              </h1>
              <p class="text-xs font-semibold text-slate-500">
                {{ team()!.shortName }} &bull; {{ team()!.city }}, {{ team()!.state }} &bull; {{ team()!.homeGround || 'Home Ground N/A' }}
              </p>
            </div>
          </div>

          <!-- Quick Record Pills -->
          <div class="flex items-center gap-2 bg-slate-50 p-2 rounded-2xl border border-slate-100 self-start sm:self-auto">
            <div class="px-3 text-center">
              <span class="text-[10px] text-slate-400 font-bold uppercase block">Played</span>
              <span class="font-extrabold text-sm text-slate-900">{{ team()!.stats.matches }}</span>
            </div>
            <div class="px-3 text-center border-l border-slate-200">
              <span class="text-[10px] text-green-600 font-bold uppercase block">Wins</span>
              <span class="font-extrabold text-sm text-green-600">{{ team()!.stats.wins }}</span>
            </div>
            <div class="px-3 text-center border-l border-slate-200">
              <span class="text-[10px] text-red-500 font-bold uppercase block">Loss</span>
              <span class="font-extrabold text-sm text-red-500">{{ team()!.stats.losses }}</span>
            </div>
            <div class="px-3 text-center border-l border-slate-200">
              <span class="text-[10px] text-slate-400 font-bold uppercase block">Win %</span>
              <span class="font-extrabold text-sm text-slate-900">{{ team()!.stats.winPercentage }}%</span>
            </div>
          </div>
        </div>

        <!-- Navigation Tabs -->
        <div class="px-6 border-t border-slate-100 flex items-center gap-6 overflow-x-auto text-xs sm:text-sm font-bold">
          <button
            *ngFor="let tab of tabs"
            (click)="activeTab.set(tab.id)"
            class="py-3 border-b-2 whitespace-nowrap transition-colors"
            [ngClass]="{
              'border-green-600 text-green-600': activeTab() === tab.id,
              'border-transparent text-slate-500 hover:text-slate-800': activeTab() !== tab.id
            }"
          >
            {{ tab.label }}
          </button>
        </div>
      </div>

      <!-- Tab 1: Overview -->
      <div *ngIf="activeTab() === 'overview'" class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div class="md:col-span-2 space-y-6">
          <div class="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
            <h3 class="font-extrabold text-base text-slate-900">About {{ team()!.name }}</h3>
            <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {{ team()!.description || 'No detailed team description entered yet.' }}
            </p>
          </div>

          <div class="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <h3 class="font-extrabold text-base text-slate-900">Team Leadership & Officials</h3>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
              <div class="p-3 bg-slate-50 rounded-2xl">
                <span class="text-slate-400 font-semibold block uppercase text-[10px]">Captain</span>
                <span class="font-extrabold text-slate-900 text-sm mt-0.5 block">{{ team()!.captainName || 'Not Assigned' }}</span>
              </div>
              <div class="p-3 bg-slate-50 rounded-2xl">
                <span class="text-slate-400 font-semibold block uppercase text-[10px]">Vice-Captain</span>
                <span class="font-extrabold text-slate-900 text-sm mt-0.5 block">{{ team()!.viceCaptainName || 'Not Assigned' }}</span>
              </div>
              <div class="p-3 bg-slate-50 rounded-2xl">
                <span class="text-slate-400 font-semibold block uppercase text-[10px]">Head Coach</span>
                <span class="font-extrabold text-slate-900 text-sm mt-0.5 block">{{ team()!.coachName || 'N/A' }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="space-y-6">
          <div class="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
            <h3 class="font-extrabold text-base text-slate-900">Venue & Contact</h3>
            <div class="text-xs space-y-2 text-slate-600">
              <div>
                <span class="text-slate-400 block text-[10px] uppercase font-bold">Home Stadium</span>
                <p class="font-semibold text-slate-800">{{ team()!.homeGround || 'Not specified' }}</p>
              </div>
              <div>
                <span class="text-slate-400 block text-[10px] uppercase font-bold">City & State</span>
                <p class="font-semibold text-slate-800">{{ team()!.city }}, {{ team()!.state }}</p>
              </div>
              <div>
                <span class="text-slate-400 block text-[10px] uppercase font-bold">Official Contact</span>
                <p class="font-semibold text-slate-800">{{ team()!.contactNumber || 'Not available' }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Tab 2: Players / Squad Management -->
      <div *ngIf="activeTab() === 'players'" class="space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 class="font-extrabold text-lg text-slate-900">Team Squad ({{ squadPlayers.length }} Players)</h3>
            <p class="text-xs text-slate-500">Manage player roster, roles, and jersey assignments</p>
          </div>
          <div class="flex items-center gap-2" *ngIf="isSuperAdmin()">
            <button
              (click)="showAddExistingModal.set(true)"
              class="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center gap-1.5 transition-colors"
            >
              <app-icon name="plus" [size]="14"></app-icon> Add Existing Player
            </button>
            <a
              routerLink="/players/create"
              [queryParams]="{ teamId: team()!.id, teamName: team()!.name }"
              class="px-3.5 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <app-icon name="user" [size]="14"></app-icon> Create New Player
            </a>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" *ngIf="squadPlayers.length > 0">
          <div *ngFor="let p of squadPlayers" class="relative group">
            <app-player-card [player]="p" (delete)="onRemovePlayerFromSquad($event)"></app-player-card>
          </div>
        </div>

        <div *ngIf="squadPlayers.length === 0" class="p-12 text-center bg-white rounded-3xl border border-slate-200 text-slate-500 text-xs">
          No players assigned to this squad yet. Click "Add Existing Player" or "Create New Player".
        </div>
      </div>

      <!-- Tab 3: Matches -->
      <div *ngIf="activeTab() === 'matches'" class="space-y-6">
        <div class="flex items-center justify-between">
          <h3 class="font-extrabold text-lg text-slate-900">Match Schedule & History</h3>
          <a routerLink="/matches/create" [queryParams]="{ teamAId: team()!.id }" class="text-xs font-bold text-green-600 hover:text-green-700">
            + Schedule Match
          </a>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4" *ngIf="teamMatches.length > 0">
          <app-match-card *ngFor="let m of teamMatches" [match]="m"></app-match-card>
        </div>

        <div *ngIf="teamMatches.length === 0" class="p-12 text-center bg-white rounded-3xl border border-slate-200 text-slate-500 text-xs">
          No matches recorded for this team yet.
        </div>
      </div>

      <!-- Tab 4: Statistics -->
      <div *ngIf="activeTab() === 'statistics'" class="space-y-6">
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div class="bg-white p-5 rounded-3xl border border-slate-200/80 text-center">
            <span class="text-slate-400 font-semibold text-xs uppercase">Highest Score</span>
            <p class="text-3xl font-black text-slate-900 mt-1">{{ team()!.stats.highestScore || 224 }}</p>
          </div>
          <div class="bg-white p-5 rounded-3xl border border-slate-200/80 text-center">
            <span class="text-slate-400 font-semibold text-xs uppercase">Lowest Score</span>
            <p class="text-3xl font-black text-slate-900 mt-1">{{ team()!.stats.lowestScore || 118 }}</p>
          </div>
          <div class="bg-white p-5 rounded-3xl border border-slate-200/80 text-center">
            <span class="text-slate-400 font-semibold text-xs uppercase">Average Total</span>
            <p class="text-3xl font-black text-green-600 mt-1">{{ team()!.stats.averageRuns || 176.4 }}</p>
          </div>
          <div class="bg-white p-5 rounded-3xl border border-slate-200/80 text-center">
            <span class="text-slate-400 font-semibold text-xs uppercase">Win Ratio</span>
            <p class="text-3xl font-black text-blue-600 mt-1">{{ team()!.stats.winPercentage }}%</p>
          </div>
        </div>
      </div>

      <!-- Tab 5: Tournaments -->
      <div *ngIf="activeTab() === 'tournaments'" class="space-y-6">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4" *ngIf="teamTournaments.length > 0">
          <div *ngFor="let tour of teamTournaments" class="p-5 bg-white rounded-3xl border border-slate-200/80 flex items-center justify-between">
            <div>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-green-50 text-green-700">{{ tour.status }}</span>
              <h4 class="font-extrabold text-base text-slate-900 mt-1">{{ tour.name }}</h4>
              <p class="text-xs text-slate-400">{{ tour.format }} &bull; {{ tour.venue }}</p>
            </div>
            <a [routerLink]="['/tournaments', tour.id]" class="p-2.5 rounded-xl bg-slate-100 hover:bg-green-600 hover:text-white transition-colors">
              <app-icon name="eye" [size]="16"></app-icon>
            </a>
          </div>
        </div>
      </div>

      <!-- Add Existing Player Modal -->
      <app-modal [isOpen]="showAddExistingModal()" title="Add Player to Squad" (close)="showAddExistingModal.set(false)">
        <div class="space-y-3">
          <p class="text-xs text-slate-500">Select an existing registered player to add to {{ team()!.name }}'s squad.</p>
          <div class="max-h-60 overflow-y-auto divide-y divide-slate-100">
            <div *ngFor="let p of unassignedPlayers" class="py-2.5 flex items-center justify-between">
              <div class="flex items-center gap-2.5">
                <img
                  [src]="p.photoUrl || avatar(p.fullName)"
                  (error)="onImgError($event, p.fullName)"
                  class="w-8 h-8 rounded-full object-cover"
                  alt=""
                />
                <div>
                  <p class="font-extrabold text-xs text-slate-900">{{ p.fullName }}</p>
                  <span class="text-[10px] text-slate-400">{{ p.role }} &bull; {{ p.city }}</span>
                </div>
              </div>
              <button
                (click)="addPlayerToSquad(p.id)"
                class="px-3 py-1.5 rounded-xl bg-green-600 text-white font-bold text-xs hover:bg-green-700 shadow-xs"
              >
                + Add
              </button>
            </div>
            <div *ngIf="unassignedPlayers.length === 0" class="py-4 text-center text-xs text-slate-400">
              All registered players are already in this squad or have other commitments.
            </div>
          </div>
        </div>
      </app-modal>
    </div>
  `
})
export class TeamDetailComponent implements OnInit {
  private readonly teamService = inject(TeamService);
  private readonly playerService = inject(PlayerService);
  private readonly matchService = inject(MatchService);
  private readonly tournamentService = inject(TournamentService);
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);

  readonly isSuperAdmin = this.authService.isSuperAdmin;
  readonly avatar = getAvatarDataUrl;
  readonly onImgError = applyAvatarFallback;

  readonly team = signal<Team | null>(null);
  readonly activeTab = signal<'overview' | 'players' | 'matches' | 'statistics' | 'tournaments'>('overview');
  readonly showAddExistingModal = signal(false);

  readonly tabs = [
    { id: 'overview' as const, label: 'Overview' },
    { id: 'players' as const, label: 'Players / Squad' },
    { id: 'matches' as const, label: 'Matches' },
    { id: 'statistics' as const, label: 'Statistics' },
    { id: 'tournaments' as const, label: 'Tournaments' }
  ];

  get squadPlayers(): Player[] {
    const t = this.team();
    if (!t) return [];
    return this.playerService.players().filter((p) => t.playerIds.includes(p.id) || p.teamId === t.id);
  }

  get unassignedPlayers(): Player[] {
    const t = this.team();
    if (!t) return [];
    return this.playerService.players().filter((p) => !t.playerIds.includes(p.id) && p.teamId !== t.id);
  }

  get teamMatches(): Match[] {
    const t = this.team();
    if (!t) return [];
    return this.matchService.matches().filter((m) => m.teamAId === t.id || m.teamBId === t.id);
  }

  get teamTournaments(): Tournament[] {
    const t = this.team();
    if (!t) return [];
    return this.tournamentService.tournaments().filter((tour) => tour.participatingTeamIds.includes(t.id));
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.teamService.getTeamById(id).subscribe((t) => this.team.set(t || null));
    }
  }

  addPlayerToSquad(playerId: string): void {
    const t = this.team();
    if (t) {
      this.teamService.addPlayerToTeam(t.id, playerId).subscribe((updated) => {
        this.team.set(updated);
        // Also update player's teamId
        this.playerService.updatePlayer(playerId, { teamId: t.id, teamName: t.name }).subscribe();
        this.toast.show('Player added to squad successfully!', 'success');
        this.showAddExistingModal.set(false);
      });
    }
  }

  onRemovePlayerFromSquad(playerId: string): void {
    const t = this.team();
    if (t) {
      this.teamService.removePlayerFromTeam(t.id, playerId).subscribe((updated) => {
        this.team.set(updated);
        this.toast.show('Player removed from squad.', 'info');
      });
    }
  }
}

