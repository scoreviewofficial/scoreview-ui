import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { TournamentService } from '../../../core/services/tournament.service';
import { TeamService } from '../../../core/services/team.service';
import { MatchService } from '../../../core/services/match.service';
import { AuthService } from '../../../core/services/auth.service';
import {
  Tournament,
  PointsTableEntry,
  TournamentLeaderboards
} from '../../../core/models/tournament.model';
import { Team } from '../../../core/models/team.model';
import { Match } from '../../../core/models/match.model';
import { MatchCardComponent } from '../../../shared/components/match-card/match-card.component';
import { TeamCardComponent } from '../../../shared/components/team-card/team-card.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { ToastService } from '../../../shared/components/toast/toast-notification.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { getAvatarDataUrl, getBannerDataUrl, applyAvatarFallback, applyBannerFallback } from '../../../shared/utils/avatar.util';

@Component({
  selector: 'app-tournament-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, MatchCardComponent, TeamCardComponent, ModalComponent, IconComponent],
  template: `
    <div class="space-y-6 pb-12" *ngIf="tournament()">
      <!-- Tournament Banner Card -->
      <div class="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div class="h-36 sm:h-48 relative bg-slate-900 overflow-hidden">
          <img
            [src]="tournament()!.bannerUrl || banner(tournament()!.name)"
            (error)="onBannerError($event, tournament()!.name)"
            alt="{{ tournament()!.name }}"
            class="w-full h-full object-cover opacity-80"
          />
          <div class="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/40 to-transparent"></div>

          <div class="absolute top-4 right-4 flex items-center gap-2" *ngIf="isSuperAdmin()">
            <a
              [routerLink]="['/tournaments', tournament()!.id, 'edit']"
              class="px-3.5 py-1.5 rounded-xl bg-white/90 hover:bg-white text-slate-800 font-bold text-xs backdrop-blur-xs flex items-center gap-1.5 shadow-sm transition-all"
            >
              <app-icon name="edit" [size]="14"></app-icon> Edit Settings
            </a>
          </div>

          <div class="absolute bottom-4 left-6 right-6 flex flex-col sm:flex-row sm:items-end justify-between gap-2 text-white">
            <div>
              <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-green-500 text-white uppercase tracking-wider">
                {{ tournament()!.status }}
              </span>
              <h1 class="text-2xl sm:text-3xl font-black tracking-tight text-white mt-1">
                {{ tournament()!.name }}
              </h1>
              <p class="text-xs text-slate-300 font-medium">
                {{ tournament()!.format }} &bull; {{ tournament()!.rules.oversPerInnings }} Overs &bull; {{ tournament()!.venue }}, {{ tournament()!.city }}
              </p>
            </div>

            <div class="flex items-center gap-2 self-start sm:self-auto" *ngIf="isSuperAdmin()">
              <button
                (click)="generateFixtures()"
                class="px-4 py-2 rounded-xl bg-green-600 bg-gradient-to-r from-green-600 to-emerald-500 hover:from-green-500 hover:to-emerald-400 text-white font-extrabold text-xs shadow-lg shadow-green-600/30 transition-all flex items-center gap-1.5"
              >
                <app-icon name="refresh" [size]="14"></app-icon> Generate Fixtures
              </button>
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
            <h3 class="font-extrabold text-base text-slate-900">Tournament Overview</h3>
            <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {{ tournament()!.description || 'Official cricket tournament hosted on ScoreView.' }}
            </p>
          </div>

          <!-- Standings Snippet -->
          <div class="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
            <div class="flex items-center justify-between">
              <h3 class="font-extrabold text-base text-slate-900">Points Table Standings</h3>
              <button (click)="activeTab.set('points-table')" class="text-xs font-bold text-green-600 hover:text-green-700">
                Full Table &rarr;
              </button>
            </div>

            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs">
                <thead class="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                  <tr>
                    <th class="py-2.5 px-3">#</th>
                    <th class="py-2.5 px-3">Team</th>
                    <th class="py-2.5 px-2 text-center">P</th>
                    <th class="py-2.5 px-2 text-center">W</th>
                    <th class="py-2.5 px-2 text-center">L</th>
                    <th class="py-2.5 px-3 text-right">Pts</th>
                    <th class="py-2.5 px-3 text-right">NRR</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100 font-medium">
                  <tr *ngFor="let row of tournament()!.pointsTable; let i = index">
                    <td class="py-2.5 px-3 font-bold text-slate-900">{{ i + 1 }}</td>
                    <td class="py-2.5 px-3 font-extrabold text-slate-900">{{ row.teamName }}</td>
                    <td class="py-2.5 px-2 text-center">{{ row.matchesPlayed }}</td>
                    <td class="py-2.5 px-2 text-center text-green-600 font-bold">{{ row.wins }}</td>
                    <td class="py-2.5 px-2 text-center text-red-500">{{ row.losses }}</td>
                    <td class="py-2.5 px-3 text-right font-black text-slate-900">{{ row.points }}</td>
                    <td class="py-2.5 px-3 text-right font-bold" [ngClass]="row.netRunRate >= 0 ? 'text-green-600' : 'text-red-500'">
                      {{ row.netRunRate >= 0 ? '+' : '' }}{{ row.netRunRate }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="space-y-6">
          <div class="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-3 text-xs">
            <h3 class="font-extrabold text-base text-slate-900">Tournament Specs</h3>
            <div class="space-y-2 text-slate-600">
              <div>
                <span class="text-slate-400 uppercase text-[10px] font-bold block">Organizer</span>
                <p class="font-bold text-slate-900">{{ tournament()!.organizerName }}</p>
              </div>
              <div>
                <span class="text-slate-400 uppercase text-[10px] font-bold block">Dates</span>
                <p class="font-bold text-slate-900">{{ tournament()!.startDate }} to {{ tournament()!.endDate }}</p>
              </div>
              <div>
                <span class="text-slate-400 uppercase text-[10px] font-bold block">Match Rules</span>
                <p class="font-semibold text-slate-800">
                  {{ tournament()!.rules.oversPerInnings }} Overs &bull; Max {{ tournament()!.rules.maxOversPerBowler }} overs/bowler
                </p>
              </div>
              <div>
                <span class="text-slate-400 uppercase text-[10px] font-bold block">Equipment</span>
                <p class="font-semibold text-slate-800">{{ tournament()!.ballType }} Ball &bull; {{ tournament()!.pitchType }} Pitch</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Tab 2: Teams -->
      <div *ngIf="activeTab() === 'teams'" class="space-y-6">
        <div class="flex items-center justify-between">
          <h3 class="font-extrabold text-lg text-slate-900">Participating Teams ({{ participatingTeams.length }})</h3>
          <button
            *ngIf="isSuperAdmin()"
            (click)="showAddTeamModal.set(true)"
            class="px-4 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-xs flex items-center gap-1.5 transition-colors"
          >
            <app-icon name="plus" [size]="14"></app-icon> Add Team to Tournament
          </button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" *ngIf="participatingTeams.length > 0">
          <app-team-card
            *ngFor="let team of participatingTeams"
            [team]="team"
            (delete)="removeTeamFromTournament($event)"
          ></app-team-card>
        </div>
      </div>

      <!-- Tab 3: Fixtures -->
      <div *ngIf="activeTab() === 'fixtures'" class="space-y-6">
        <div class="flex items-center justify-between">
          <h3 class="font-extrabold text-lg text-slate-900">Tournament Schedule & Fixtures</h3>
          <a
            routerLink="/matches/create"
            [queryParams]="{ tournamentId: tournament()!.id }"
            class="px-4 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-xs flex items-center gap-1.5 transition-colors"
          >
            <app-icon name="plus" [size]="14"></app-icon> Schedule Match Manually
          </a>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4" *ngIf="tournamentMatches.length > 0">
          <app-match-card *ngFor="let m of tournamentMatches" [match]="m"></app-match-card>
        </div>

        <div *ngIf="tournamentMatches.length === 0" class="p-12 text-center bg-white rounded-3xl border border-slate-200 text-slate-500 text-xs">
          No fixtures scheduled yet. Click "Generate Fixtures" to automatically generate round robin matches.
        </div>
      </div>

      <!-- Tab 4: Points Table -->
      <div *ngIf="activeTab() === 'points-table'" class="space-y-6">
        <div class="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div class="p-5 border-b border-slate-100 flex items-center justify-between">
            <h3 class="font-extrabold text-base text-slate-900 tracking-tight">Official Standings & Net Run Rate</h3>
            <span class="text-xs text-slate-400 font-semibold">2 Pts for Win &bull; 1 for Tie/NR</span>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs sm:text-sm">
              <thead class="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase text-[11px]">
                <tr>
                  <th class="py-3 px-4">Pos</th>
                  <th class="py-3 px-4">Team</th>
                  <th class="py-3 px-3 text-center">P</th>
                  <th class="py-3 px-3 text-center">W</th>
                  <th class="py-3 px-3 text-center">L</th>
                  <th class="py-3 px-3 text-center">T</th>
                  <th class="py-3 px-3 text-center">NR</th>
                  <th class="py-3 px-4 text-right">Pts</th>
                  <th class="py-3 px-4 text-right">NRR</th>
                  <th class="py-3 px-4 text-center">Recent Form</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 font-medium">
                <tr *ngFor="let row of tournament()!.pointsTable; let i = index" class="hover:bg-slate-50/60 transition-colors">
                  <td class="py-3.5 px-4 font-black text-slate-900">
                    <span
                      class="w-6 h-6 rounded-full flex items-center justify-center text-xs"
                      [ngClass]="i < 2 ? 'bg-green-100 text-green-800 font-bold' : 'text-slate-500'"
                    >
                      {{ i + 1 }}
                    </span>
                  </td>
                  <td class="py-3.5 px-4 font-black text-slate-900 whitespace-nowrap">
                    {{ row.teamName }}
                  </td>
                  <td class="py-3.5 px-3 text-center font-bold text-slate-700">{{ row.matchesPlayed }}</td>
                  <td class="py-3.5 px-3 text-center font-extrabold text-green-600">{{ row.wins }}</td>
                  <td class="py-3.5 px-3 text-center text-red-500">{{ row.losses }}</td>
                  <td class="py-3.5 px-3 text-center text-slate-400">{{ row.ties }}</td>
                  <td class="py-3.5 px-3 text-center text-slate-400">{{ row.noResult }}</td>
                  <td class="py-3.5 px-4 text-right font-black text-base text-slate-900">{{ row.points }}</td>
                  <td class="py-3.5 px-4 text-right font-bold whitespace-nowrap" [ngClass]="row.netRunRate >= 0 ? 'text-green-600' : 'text-red-500'">
                    {{ row.netRunRate >= 0 ? '+' : '' }}{{ row.netRunRate }}
                  </td>
                  <td class="py-3.5 px-4 text-center">
                    <div class="flex items-center justify-center gap-1">
                      <span
                        *ngFor="let f of row.form || []"
                        class="w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-black"
                        [ngClass]="{
                          'bg-green-600 text-white': f === 'W',
                          'bg-red-500 text-white': f === 'L',
                          'bg-amber-500 text-white': f === 'T',
                          'bg-slate-300 text-slate-700': f === 'NR'
                        }"
                      >
                        {{ f }}
                      </span>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Tab 5: Leaderboard -->
      <div *ngIf="activeTab() === 'leaderboard'" class="space-y-6">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6" *ngIf="leaderboards()">
          <!-- Orange Cap: Most Runs -->
          <div class="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs space-y-4">
            <div class="flex items-center justify-between pb-2 border-b border-slate-100">
              <h4 class="font-black text-sm text-slate-900 flex items-center gap-2">
                <span class="w-3 h-3 rounded-full bg-amber-500"></span> Orange Cap (Most Runs)
              </h4>
            </div>
            <div class="divide-y divide-slate-100">
              <div *ngFor="let item of leaderboards()!.mostRuns; let i = index" class="py-3 flex items-center justify-between gap-3">
                <div class="flex items-center gap-3">
                  <span class="font-extrabold text-sm text-slate-400 w-4">{{ i + 1 }}</span>
                  <img
                    [src]="item.photoUrl || avatar(item.playerName)"
                    (error)="onImgError($event, item.playerName)"
                    class="w-9 h-9 rounded-full object-cover"
                    alt=""
                  />
                  <div>
                    <p class="font-extrabold text-xs text-slate-900">{{ item.playerName }}</p>
                    <span class="text-[10px] text-slate-400">{{ item.teamName }} &bull; {{ item.extraInfo }}</span>
                  </div>
                </div>
                <span class="font-black text-base text-green-700">{{ item.statValue }}</span>
              </div>
            </div>
          </div>

          <!-- Purple Cap: Most Wickets -->
          <div class="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs space-y-4">
            <div class="flex items-center justify-between pb-2 border-b border-slate-100">
              <h4 class="font-black text-sm text-slate-900 flex items-center gap-2">
                <span class="w-3 h-3 rounded-full bg-purple-600"></span> Purple Cap (Most Wickets)
              </h4>
            </div>
            <div class="divide-y divide-slate-100">
              <div *ngFor="let item of leaderboards()!.mostWickets; let i = index" class="py-3 flex items-center justify-between gap-3">
                <div class="flex items-center gap-3">
                  <span class="font-extrabold text-sm text-slate-400 w-4">{{ i + 1 }}</span>
                  <img
                    [src]="item.photoUrl || avatar(item.playerName)"
                    (error)="onImgError($event, item.playerName)"
                    class="w-9 h-9 rounded-full object-cover"
                    alt=""
                  />
                  <div>
                    <p class="font-extrabold text-xs text-slate-900">{{ item.playerName }}</p>
                    <span class="text-[10px] text-slate-400">{{ item.teamName }} &bull; {{ item.extraInfo }}</span>
                  </div>
                </div>
                <span class="font-black text-base text-blue-700">{{ item.statValue }}</span>
              </div>
            </div>
          </div>

          <!-- Most Sixes -->
          <div class="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs space-y-4">
            <h4 class="font-black text-sm text-slate-900 pb-2 border-b border-slate-100">Most Sixes</h4>
            <div class="divide-y divide-slate-100">
              <div *ngFor="let item of leaderboards()!.mostSixes" class="py-2.5 flex items-center justify-between">
                <span class="font-extrabold text-xs text-slate-900">{{ item.playerName }} ({{ item.teamName }})</span>
                <span class="font-black text-xs text-purple-700">{{ item.statValue }} sixes</span>
              </div>
            </div>
          </div>

          <!-- Best Economy -->
          <div class="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs space-y-4">
            <h4 class="font-black text-sm text-slate-900 pb-2 border-b border-slate-100">Best Economy (Min 4 ov)</h4>
            <div class="divide-y divide-slate-100">
              <div *ngFor="let item of leaderboards()!.bestEconomy" class="py-2.5 flex items-center justify-between">
                <span class="font-extrabold text-xs text-slate-900">{{ item.playerName }} ({{ item.teamName }})</span>
                <span class="font-black text-xs text-blue-700">{{ item.statValue }} rpo</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Tab 6: Results -->
      <div *ngIf="activeTab() === 'results'" class="space-y-6">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4" *ngIf="completedTournamentMatches.length > 0">
          <app-match-card *ngFor="let m of completedTournamentMatches" [match]="m"></app-match-card>
        </div>
        <div *ngIf="completedTournamentMatches.length === 0" class="p-12 text-center bg-white rounded-3xl border border-slate-200 text-slate-500 text-xs">
          No matches have concluded in this tournament yet.
        </div>
      </div>

      <!-- Add Team Modal -->
      <app-modal [isOpen]="showAddTeamModal()" title="Add Team to Tournament" (close)="showAddTeamModal.set(false)">
        <div class="space-y-3">
          <div class="max-h-60 overflow-y-auto divide-y divide-slate-100">
            <div *ngFor="let t of availableTeamsToAdd" class="py-2.5 flex items-center justify-between">
              <div>
                <p class="font-extrabold text-xs text-slate-900">{{ t.name }}</p>
                <span class="text-[10px] text-slate-400">{{ t.category }} &bull; {{ t.city }}</span>
              </div>
              <button
                (click)="addTeamToTournament(t.id)"
                class="px-3 py-1.5 rounded-xl bg-green-600 text-white font-bold text-xs hover:bg-green-700"
              >
                + Add
              </button>
            </div>
            <div *ngIf="availableTeamsToAdd.length === 0" class="py-4 text-center text-xs text-slate-400">
              All teams are already participating.
            </div>
          </div>
        </div>
      </app-modal>
    </div>
  `
})
export class TournamentDetailComponent implements OnInit {
  private readonly tournamentService = inject(TournamentService);
  private readonly teamService = inject(TeamService);
  private readonly matchService = inject(MatchService);
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);

  readonly isSuperAdmin = this.authService.isSuperAdmin;
  readonly avatar = getAvatarDataUrl;
  readonly banner = getBannerDataUrl;
  readonly onImgError = applyAvatarFallback;
  readonly onBannerError = applyBannerFallback;

  readonly tournament = signal<Tournament | null>(null);
  readonly leaderboards = signal<TournamentLeaderboards | null>(null);
  readonly activeTab = signal<'overview' | 'teams' | 'fixtures' | 'points-table' | 'leaderboard' | 'results'>('overview');
  readonly showAddTeamModal = signal(false);

  readonly tabs = [
    { id: 'overview' as const, label: 'Overview' },
    { id: 'teams' as const, label: 'Teams' },
    { id: 'fixtures' as const, label: 'Fixtures' },
    { id: 'points-table' as const, label: 'Points Table' },
    { id: 'leaderboard' as const, label: 'Leaderboard' },
    { id: 'results' as const, label: 'Results' }
  ];

  get participatingTeams(): Team[] {
    const tour = this.tournament();
    if (!tour) return [];
    return this.teamService.teams().filter((t) => tour.participatingTeamIds.includes(t.id));
  }

  get availableTeamsToAdd(): Team[] {
    const tour = this.tournament();
    if (!tour) return [];
    return this.teamService.teams().filter((t) => !tour.participatingTeamIds.includes(t.id));
  }

  get tournamentMatches(): Match[] {
    const tour = this.tournament();
    if (!tour) return [];
    return this.matchService.matches().filter((m) => m.tournamentId === tour.id);
  }

  get completedTournamentMatches(): Match[] {
    return this.tournamentMatches.filter((m) => m.status === 'Completed');
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.tournamentService.getTournamentById(id).subscribe((t) => {
        this.tournament.set(t || null);
        if (t) {
          this.tournamentService.getLeaderboards(t.id).subscribe((lb) => this.leaderboards.set(lb));
        }
      });
    }

    // Check query param for initial tab
    const subRoute = this.route.snapshot.url[this.route.snapshot.url.length - 1]?.path;
    if (subRoute && ['teams', 'fixtures', 'points-table', 'leaderboard'].includes(subRoute)) {
      this.activeTab.set(subRoute as any);
    }
  }

  generateFixtures(): void {
    const tour = this.tournament();
    if (!tour) return;
    try {
      this.tournamentService.generateFixtures(tour.id).subscribe((matches) => {
        this.toast.show(`Generated ${matches.length} fixtures!`, 'success');
        this.activeTab.set('fixtures');
      });
    } catch (e: any) {
      this.toast.show(e.message || 'Error generating fixtures', 'error');
    }
  }

  addTeamToTournament(teamId: string): void {
    const tour = this.tournament();
    if (tour) {
      this.tournamentService.addTeamToTournament(tour.id, teamId).subscribe((updated) => {
        this.tournament.set(updated);
        this.toast.show('Team added to tournament!', 'success');
        this.showAddTeamModal.set(false);
      });
    }
  }

  removeTeamFromTournament(teamId: string): void {
    const tour = this.tournament();
    if (tour) {
      this.tournamentService.removeTeamFromTournament(tour.id, teamId).subscribe((updated) => {
        this.tournament.set(updated);
        this.toast.show('Team removed from tournament.', 'info');
      });
    }
  }
}

