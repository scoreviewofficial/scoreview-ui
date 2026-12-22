import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { StorageService } from '../../core/services/storage.service';
import { StatisticsService, BackendDashboardDto } from '../../core/services/statistics.service';
import { AuthService } from '../../core/services/auth.service';
import { TeamService } from '../../core/services/team.service';
import { PlayerService } from '../../core/services/player.service';
import { TournamentService } from '../../core/services/tournament.service';
import { MatchService } from '../../core/services/match.service';
import { CricketMastersService } from '../../core/services/cricket-masters.service';
import { PlayerStatLeader } from '../../core/models/statistics.model';
import { Match } from '../../core/models/match.model';
import { Tournament } from '../../core/models/tournament.model';
import { DashboardCardComponent } from '../../shared/components/dashboard-card/dashboard-card.component';
import { MatchCardComponent } from '../../shared/components/match-card/match-card.component';
import { IconComponent } from '../../shared/components/icon/icon.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, DashboardCardComponent, MatchCardComponent, IconComponent],
  template: `
    <div class="space-y-7 pb-12">
      <!-- Role-Aware Hero Banner -->
      <div
        class="flex flex-col lg:flex-row lg:items-center justify-between gap-5 bg-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden"
        [ngClass]="{
          'bg-gradient-to-r from-slate-950 via-purple-950 to-slate-900 border border-purple-800/40': currentRole() === 'admin' || currentRole() === 'super_admin',
          'bg-gradient-to-r from-slate-950 via-amber-950 to-slate-900 border border-amber-700/40': currentRole() === 'captain',
          'bg-gradient-to-r from-slate-950 via-emerald-950 to-slate-900 border border-emerald-700/40': currentRole() === 'scorer',
          'bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 border border-slate-700': currentRole() === 'viewer' || currentRole() === 'player'
        }"
      >
        <div class="space-y-1.5 relative z-10">
          <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white text-xs font-bold border border-white/15 mb-1">
            <span class="w-2 h-2 rounded-full animate-pulse"
              [ngClass]="{
                'bg-purple-400': currentRole() === 'admin' || currentRole() === 'super_admin',
                'bg-amber-400': currentRole() === 'captain',
                'bg-emerald-400': currentRole() === 'scorer',
                'bg-sky-400': currentRole() === 'viewer' || currentRole() === 'player'
              }"
            ></span>
            {{ roleLabel() }} Workspace
          </div>

          <h1 class="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Welcome back, {{ currentUser()?.fullName || 'User' }}!
          </h1>
          <p class="text-xs sm:text-sm text-slate-300 font-medium max-w-2xl">
            {{ heroSubtitle() }}
          </p>
        </div>

        <!-- Role-Specific Quick Actions -->
        <div class="flex flex-wrap items-center gap-2 relative z-10">
          <!-- ADMIN Actions -->
          <ng-container *ngIf="authService.isSuperAdmin()">
            <a routerLink="/matches/create" class="px-4 py-2.5 rounded-xl bg-green-600 bg-gradient-to-r from-green-600 to-emerald-500 hover:from-green-500 hover:to-emerald-400 text-white font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-lg transition-all active:scale-95">
              <app-icon name="plus" [size]="16"></app-icon> New Match
            </a>
            <a routerLink="/tournaments/create" class="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm flex items-center gap-2 transition-colors">
              <app-icon name="trophy" [size]="16"></app-icon> New Tournament
            </a>
            <a routerLink="/admin/roles" class="px-3.5 py-2.5 rounded-xl bg-purple-600/80 hover:bg-purple-500 text-white font-bold text-xs sm:text-sm flex items-center gap-2 transition-colors">
              <app-icon name="key" [size]="16"></app-icon> Roles
            </a>
            <a routerLink="/admin/users" class="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm flex items-center gap-2 transition-colors">
              <app-icon name="userCheck" [size]="16"></app-icon> Users
            </a>
          </ng-container>

          <!-- CAPTAIN Actions -->
          <ng-container *ngIf="authService.isCaptain()">
            <a routerLink="/teams" class="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-lg transition-all active:scale-95">
              <app-icon name="shield" [size]="16"></app-icon> Manage My Squad
            </a>
            <a routerLink="/tournaments" class="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm flex items-center gap-2 transition-colors">
              <app-icon name="trophy" [size]="16"></app-icon> Register Team
            </a>
            <a routerLink="/players/create" *ngIf="authService.canManagePlayers()" class="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm flex items-center gap-2 transition-colors">
              <app-icon name="plus" [size]="16"></app-icon> Add Player
            </a>
          </ng-container>

          <!-- SCORER Actions -->
          <ng-container *ngIf="authService.isScorer()">
            <a
              [routerLink]="liveMatches.length > 0 ? ['/matches', liveMatches[0].id, 'live-scoring'] : '/matches'"
              class="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-lg transition-all active:scale-95"
            >
              <app-icon name="cricketBat" [size]="16"></app-icon>
              {{ liveMatches.length > 0 ? 'Resume Live Scoring' : 'Open Matches Queue' }}
            </a>
            <a routerLink="/statistics" class="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm flex items-center gap-2 transition-colors">
              <app-icon name="barChart" [size]="16"></app-icon> Scorecard Stats
            </a>
          </ng-container>

          <!-- VIEWER / PLAYER Actions -->
          <ng-container *ngIf="authService.isViewer()">
            <a routerLink="/matches" class="px-4 py-2.5 rounded-xl bg-green-600 hover:bg-green-500 text-white font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-lg transition-all active:scale-95">
              <app-icon name="activity" [size]="16"></app-icon> Live Match Center
            </a>
            <a routerLink="/tournaments" class="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm flex items-center gap-2 transition-colors">
              <app-icon name="trophy" [size]="16"></app-icon> Points Table
            </a>
            <a routerLink="/statistics" class="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm flex items-center gap-2 transition-colors">
              <app-icon name="barChart" [size]="16"></app-icon> Rankings
            </a>
          </ng-container>
        </div>
      </div>

      <!-- Loading Indicator -->
      <div *ngIf="loading()" class="flex items-center justify-center py-6 gap-3 text-slate-500 text-xs font-semibold">
        <span class="w-4 h-4 border-2 border-green-500/30 border-t-green-600 rounded-full animate-spin"></span>
        Loading live data from backend API...
      </div>

      <!-- Primary Cricket KPIs -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        <app-dashboard-card
          title="Live Matches"
          [value]="liveMatches.length"
          subtitle="Real-time scoring"
          [trend]="liveMatches.length > 0 ? 'In Action' : 'Standby'"
          icon="activity"
          iconBgClass="bg-red-50"
          iconColorClass="text-red-600"
          borderAccentClass="bg-red-500"
        ></app-dashboard-card>

        <app-dashboard-card
          title="Total Teams"
          [value]="teams().length"
          subtitle="Registered squads"
          icon="shield"
          iconBgClass="bg-blue-50"
          iconColorClass="text-blue-600"
          borderAccentClass="bg-blue-600"
        ></app-dashboard-card>

        <app-dashboard-card
          title="Total Players"
          [value]="players().length"
          subtitle="Active profiles"
          icon="users"
          iconBgClass="bg-purple-50"
          iconColorClass="text-purple-600"
          borderAccentClass="bg-purple-600"
        ></app-dashboard-card>

        <app-dashboard-card
          title="Tournaments"
          [value]="tournaments().length"
          subtitle="Championships"
          icon="trophy"
          iconBgClass="bg-amber-50"
          iconColorClass="text-amber-600"
          borderAccentClass="bg-amber-600"
        ></app-dashboard-card>
      </div>

      <!-- Admin-Only System Metrics Row -->
      <div *ngIf="authService.isSuperAdmin() && backendStats()" class="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <a routerLink="/admin/users" class="p-4 bg-white rounded-2xl border border-slate-200 hover:border-purple-400 transition-all flex items-center justify-between shadow-xs">
          <div>
            <p class="text-[11px] font-bold uppercase text-slate-400">System Users</p>
            <p class="text-2xl font-black text-slate-900 mt-0.5">{{ backendStats()!.userCount }}</p>
          </div>
          <div class="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <app-icon name="userCheck" [size]="20"></app-icon>
          </div>
        </a>

        <a routerLink="/admin/roles" class="p-4 bg-white rounded-2xl border border-slate-200 hover:border-purple-400 transition-all flex items-center justify-between shadow-xs">
          <div>
            <p class="text-[11px] font-bold uppercase text-slate-400">Active Roles</p>
            <p class="text-2xl font-black text-slate-900 mt-0.5">{{ backendStats()!.roleCount }}</p>
          </div>
          <div class="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <app-icon name="key" [size]="20"></app-icon>
          </div>
        </a>

        <a routerLink="/admin/masters" class="p-4 bg-white rounded-2xl border border-slate-200 hover:border-green-400 transition-all flex items-center justify-between shadow-xs">
          <div>
            <p class="text-[11px] font-bold uppercase text-slate-400">Grounds</p>
            <p class="text-2xl font-black text-slate-900 mt-0.5">{{ masters.grounds().length }}</p>
          </div>
          <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <app-icon name="mapPin" [size]="20"></app-icon>
          </div>
        </a>

        <a routerLink="/admin/roles" class="p-4 bg-white rounded-2xl border border-slate-200 hover:border-green-400 transition-all flex items-center justify-between shadow-xs">
          <div>
            <p class="text-[11px] font-bold uppercase text-slate-400">My Permissions</p>
            <p class="text-2xl font-black text-slate-900 mt-0.5">{{ authService.permissions().length }}</p>
          </div>
          <div class="w-10 h-10 rounded-xl bg-green-50 text-green-600 flex items-center justify-center">
            <app-icon name="lock" [size]="20"></app-icon>
          </div>
        </a>
      </div>

      <!-- Captain Role Highlight Card -->
      <div *ngIf="authService.isCaptain()" class="bg-amber-50 border border-amber-200 rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="space-y-1">
          <h3 class="font-black text-amber-900 text-base flex items-center gap-2">
            <app-icon name="shield" [size]="18" class="text-amber-600"></app-icon> Captain Matchday Checklist
          </h3>
          <p class="text-xs text-amber-800">
            Update your squad roster, select Playing XI before the toss, and confirm tournament registrations.
          </p>
        </div>
        <div class="flex flex-wrap gap-2">
          <a routerLink="/teams" class="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold">My Teams</a>
          <a routerLink="/matches" class="px-4 py-2 rounded-xl bg-white border border-amber-300 text-amber-900 text-xs font-bold hover:bg-amber-100">Playing XI</a>
        </div>
      </div>

      <!-- Live Matches Spotlight -->
      <div *ngIf="liveMatches.length > 0" class="space-y-4">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <span class="relative flex h-3 w-3">
              <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span class="relative inline-flex rounded-full h-3 w-3 bg-red-600"></span>
            </span>
            <h2 class="text-lg font-black text-slate-900 tracking-tight">Live Matches</h2>
          </div>
          <a routerLink="/matches" [queryParams]="{ status: 'Live' }" class="text-xs font-bold text-green-600 hover:text-green-700">
            View All &rarr;
          </a>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <app-match-card *ngFor="let m of liveMatches" [match]="m"></app-match-card>
        </div>
      </div>

      <!-- Mid Section: Upcoming Fixtures & Top Performers -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="lg:col-span-2 space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
              <app-icon name="calendar" [size]="20" class="text-green-600"></app-icon>
              Upcoming Fixtures
            </h2>
            <a routerLink="/matches" class="text-xs font-bold text-green-600 hover:text-green-700">
              All Matches &rarr;
            </a>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4" *ngIf="upcomingMatches.length > 0">
            <app-match-card *ngFor="let m of upcomingMatches.slice(0, 4)" [match]="m"></app-match-card>
          </div>

          <div *ngIf="upcomingMatches.length === 0" class="p-8 text-center bg-white rounded-3xl border border-slate-200 space-y-3">
            <p class="text-slate-600 font-semibold text-sm">No matches scheduled yet</p>
            <p class="text-slate-400 text-xs">
              {{ authService.canManageMatches() ? 'Create your first match to start live scoring.' : 'Upcoming matches scheduled by Admin will appear here.' }}
            </p>
            <a
              *ngIf="authService.canManageMatches()"
              routerLink="/matches/create"
              class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-xs shadow-xs"
            >
              <app-icon name="plus" [size]="14"></app-icon> Create Match
            </a>
          </div>
        </div>

        <!-- Top Performers -->
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
              <app-icon name="award" [size]="20" class="text-amber-500"></app-icon>
              Top Performers
            </h2>
            <a routerLink="/statistics" class="text-xs font-bold text-green-600 hover:text-green-700">
              Rankings &rarr;
            </a>
          </div>

          <div class="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs space-y-3">
            <h4 class="text-xs font-extrabold uppercase tracking-wider text-slate-400">Leading Run Scorers</h4>
            <div *ngIf="topBatters().length === 0" class="text-xs text-slate-400 py-3 text-center">
              No batting stats recorded yet.
            </div>
            <div class="divide-y divide-slate-100" *ngIf="topBatters().length > 0">
              <div *ngFor="let batter of topBatters()" class="py-2.5 flex items-center justify-between gap-3">
                <div class="flex items-center gap-2.5 min-w-0">
                  <span class="w-6 h-6 rounded-full bg-slate-100 font-extrabold text-[11px] text-slate-700 flex items-center justify-center shrink-0">
                    {{ batter.rank }}
                  </span>
                  <div class="min-w-0">
                    <p class="font-extrabold text-xs text-slate-900 truncate">{{ batter.playerName }}</p>
                    <p class="text-[10px] text-slate-400 truncate">{{ batter.teamName }}</p>
                  </div>
                </div>
                <div class="text-right shrink-0">
                  <span class="font-black text-xs text-green-700">{{ batter.metricValue }}</span>
                  <span class="text-[10px] text-slate-400 block">{{ batter.secondaryLabel }} {{ batter.secondaryValue }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs space-y-3">
            <h4 class="text-xs font-extrabold uppercase tracking-wider text-slate-400">Leading Wicket Takers</h4>
            <div *ngIf="topBowlers().length === 0" class="text-xs text-slate-400 py-3 text-center">
              No bowling stats recorded yet.
            </div>
            <div class="divide-y divide-slate-100" *ngIf="topBowlers().length > 0">
              <div *ngFor="let bowler of topBowlers()" class="py-2.5 flex items-center justify-between gap-3">
                <div class="flex items-center gap-2.5 min-w-0">
                  <span class="w-6 h-6 rounded-full bg-slate-100 font-extrabold text-[11px] text-slate-700 flex items-center justify-center shrink-0">
                    {{ bowler.rank }}
                  </span>
                  <div class="min-w-0">
                    <p class="font-extrabold text-xs text-slate-900 truncate">{{ bowler.playerName }}</p>
                    <p class="text-[10px] text-slate-400 truncate">{{ bowler.teamName }}</p>
                  </div>
                </div>
                <div class="text-right shrink-0">
                  <span class="font-black text-xs text-blue-700">{{ bowler.metricValue }} wkts</span>
                  <span class="text-[10px] text-slate-400 block">{{ bowler.secondaryLabel }} {{ bowler.secondaryValue }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Tournaments Section -->
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
            <app-icon name="trophy" [size]="20" class="text-green-600"></app-icon>
            Tournaments & Series
          </h2>
          <a routerLink="/tournaments" class="text-xs font-bold text-green-600 hover:text-green-700">
            View All &rarr;
          </a>
        </div>

        <div *ngIf="tournaments().length === 0" class="p-8 text-center bg-white rounded-3xl border border-slate-200 text-xs text-slate-500">
          No tournaments found yet.
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4" *ngIf="tournaments().length > 0">
          <div
            *ngFor="let t of tournaments().slice(0, 6)"
            class="p-5 bg-white rounded-3xl border border-slate-200/80 shadow-xs flex items-center justify-between hover:border-green-500/50 transition-all group"
          >
            <div class="flex items-center gap-3.5 min-w-0">
              <div class="w-12 h-12 rounded-2xl bg-slate-900 flex items-center justify-center text-amber-400 font-bold shrink-0">
                <app-icon name="trophy" [size]="22"></app-icon>
              </div>
              <div class="min-w-0">
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-green-50 text-green-700 border border-green-200">
                  {{ t.status }}
                </span>
                <h4 class="font-extrabold text-sm text-slate-900 truncate mt-1 group-hover:text-green-600 transition-colors">
                  {{ t.name }}
                </h4>
                <p class="text-xs text-slate-400 font-medium truncate">
                  {{ t.participatingTeamIds.length }} Teams &bull; {{ t.city }}
                </p>
              </div>
            </div>

            <a
              [routerLink]="['/tournaments', t.id]"
              class="p-2.5 rounded-xl bg-slate-100 group-hover:bg-green-600 group-hover:text-white text-slate-700 transition-colors shrink-0"
            >
              <app-icon name="chevron-right" [size]="16"></app-icon>
            </a>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class DashboardComponent implements OnInit {
  private readonly storage = inject(StorageService);
  private readonly statsService = inject(StatisticsService);
  readonly authService = inject(AuthService);
  private readonly teamService = inject(TeamService);
  private readonly playerService = inject(PlayerService);
  private readonly tournamentService = inject(TournamentService);
  private readonly matchService = inject(MatchService);
  readonly masters = inject(CricketMastersService);

  readonly currentUser = this.storage.currentUser;
  readonly currentRole = this.authService.currentRole;
  readonly roleLabel = this.authService.currentRoleLabel;
  readonly teams = this.storage.teams;
  readonly players = this.storage.players;
  readonly tournaments = this.storage.tournaments;

  readonly loading = signal(false);
  readonly backendStats = signal<BackendDashboardDto | null>(null);
  readonly topBatters = signal<PlayerStatLeader[]>([]);
  readonly topBowlers = signal<PlayerStatLeader[]>([]);

  readonly heroSubtitle = computed(() => {
    switch (this.currentRole()) {
      case 'admin':
      case 'super_admin':
        return 'Full system control: manage users, roles, permissions, cricket masters, tournaments, teams, players and live match scoring.';
      case 'captain':
        return 'Captain hub: manage your squad roster, select Playing XI, register for tournaments and track team standings.';
      case 'scorer':
        return 'Scorer console: run live ball-by-ball scoring, toss updates, commentary and automatic scorecard calculation.';
      default:
        return 'Live match center: follow live scores, points tables, career statistics and official player rankings.';
    }
  });

  get liveMatches(): Match[] {
    return this.storage.matches().filter((m) => m.status === 'Live' || m.status === 'Innings Break');
  }

  get upcomingMatches(): Match[] {
    return this.storage.matches().filter((m) => m.status === 'Upcoming');
  }

  ngOnInit(): void {
    this.loading.set(true);

    forkJoin({
      masters: this.masters.loadAll().pipe(catchError(() => of(null))),
      teams: this.teamService.getTeams().pipe(catchError(() => of([]))),
      players: this.playerService.getPlayers().pipe(catchError(() => of([]))),
      tournaments: this.tournamentService.getTournaments().pipe(catchError(() => of([]))),
      matches: this.matchService.getMatches().pipe(catchError(() => of([]))),
      dashboard: this.authService.isSuperAdmin()
        ? this.statsService.getBackendDashboard()
        : of(null),
      batters: this.statsService.getTopBatters(4),
      bowlers: this.statsService.getTopBowlers(4),
    }).subscribe({
      next: ({ dashboard, batters, bowlers }) => {
        this.backendStats.set(dashboard);
        this.topBatters.set(batters);
        this.topBowlers.set(bowlers);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }
}
