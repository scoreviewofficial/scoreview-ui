import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { StorageService } from '../../core/services/storage.service';
import { StatisticsService } from '../../core/services/statistics.service';
import { AuthService } from '../../core/services/auth.service';
import { OverviewDashboardStats, PlayerStatLeader } from '../../core/models/statistics.model';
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
    <div class="space-y-8 pb-12">
      <!-- Top Welcome & Quick Actions Hero -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-800 relative overflow-hidden">
        <div class="space-y-1 relative z-10">
          <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-green-500/20 text-green-400 text-xs font-bold border border-green-500/30 mb-1">
            <span class="w-2 h-2 rounded-full bg-green-400 animate-ping"></span>
            Cricket Scoring Platform
          </div>
          <h1 class="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Welcome back, {{ currentUser()?.fullName || 'Scorer' }}! 👋
          </h1>
          <p class="text-xs sm:text-sm text-slate-300 font-medium max-w-xl">
            Live ball-by-ball cricket scoring, automated points table & tournament management.
          </p>
        </div>

        <!-- Quick Actions Grid (Super Admin) -->
        <div class="flex flex-wrap items-center gap-2 relative z-10" *ngIf="isSuperAdmin()">
          <a
            routerLink="/matches/create"
            class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-green-600 to-emerald-500 hover:from-green-500 hover:to-emerald-400 text-white font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-green-600/30 transition-all active:scale-95"
          >
            <app-icon name="plus" [size]="16"></app-icon> Create Match
          </a>
          <a
            routerLink="/teams/create"
            class="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm flex items-center gap-2 backdrop-blur-xs transition-colors"
          >
            <app-icon name="shield" [size]="16"></app-icon> Add Team
          </a>
          <a
            routerLink="/tournaments/create"
            class="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm flex items-center gap-2 backdrop-blur-xs transition-colors"
          >
            <app-icon name="trophy" [size]="16"></app-icon> New Series
          </a>
        </div>

        <!-- Quick Actions Grid (Viewer / Fan) -->
        <div class="flex flex-wrap items-center gap-2 relative z-10" *ngIf="!isSuperAdmin()">
          <a
            routerLink="/matches"
            class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-green-600 to-emerald-500 hover:from-green-500 hover:to-emerald-400 text-white font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-green-600/30 transition-all active:scale-95"
          >
            <app-icon name="activity" [size]="16"></app-icon> Live Match Center
          </a>
          <a
            routerLink="/tournaments"
            class="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm flex items-center gap-2 backdrop-blur-xs transition-colors"
          >
            <app-icon name="trophy" [size]="16"></app-icon> Points Table
          </a>
          <a
            routerLink="/statistics"
            class="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm flex items-center gap-2 backdrop-blur-xs transition-colors"
          >
            <app-icon name="barChart" [size]="16"></app-icon> Leaderboards
          </a>
        </div>
      </div>

      <!-- Overview Stats Cards Grid -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        <app-dashboard-card
          title="Live Matches"
          [value]="stats()?.liveMatches || 0"
          subtitle="Real-time scoring"
          trend="In Action"
          icon="activity"
          iconBgClass="bg-red-50"
          iconColorClass="text-red-600"
          borderAccentClass="bg-red-500"
        ></app-dashboard-card>

        <app-dashboard-card
          title="Total Teams"
          [value]="stats()?.totalTeams || 0"
          subtitle="Registered clubs"
          icon="shield"
          iconBgClass="bg-blue-50"
          iconColorClass="text-blue-600"
          borderAccentClass="bg-blue-600"
        ></app-dashboard-card>

        <app-dashboard-card
          title="Total Players"
          [value]="stats()?.totalPlayers || 0"
          subtitle="Active profiles"
          icon="users"
          iconBgClass="bg-purple-50"
          iconColorClass="text-purple-600"
          borderAccentClass="bg-purple-600"
        ></app-dashboard-card>

        <app-dashboard-card
          title="Tournaments"
          [value]="stats()?.totalTournaments || 0"
          subtitle="Championships"
          icon="trophy"
          iconBgClass="bg-amber-50"
          iconColorClass="text-amber-600"
          borderAccentClass="bg-amber-600"
        ></app-dashboard-card>
      </div>

      <!-- Live Matches Banner / Spotlight -->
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
            View All Live Matches &rarr;
          </a>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <app-match-card *ngFor="let m of liveMatches" [match]="m"></app-match-card>
        </div>
      </div>

      <!-- Mid Section: Upcoming Fixtures & Top Performers -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Upcoming Fixtures (2 cols) -->
        <div class="lg:col-span-2 space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
              <app-icon name="calendar" [size]="20" class="text-green-600"></app-icon>
              Upcoming Fixtures
            </h2>
            <a routerLink="/matches" class="text-xs font-bold text-green-600 hover:text-green-700">
              All Fixtures &rarr;
            </a>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4" *ngIf="upcomingMatches.length > 0">
            <app-match-card *ngFor="let m of upcomingMatches.slice(0, 4)" [match]="m"></app-match-card>
          </div>

          <div *ngIf="upcomingMatches.length === 0" class="p-8 text-center bg-white rounded-3xl border border-slate-200 text-slate-500 text-xs">
            No upcoming fixtures scheduled. Click "Create Match" to schedule one.
          </div>
        </div>

        <!-- Top Performers Widget (1 col) -->
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
              <app-icon name="award" [size]="20" class="text-amber-500"></app-icon>
              Top Performers
            </h2>
            <a routerLink="/statistics" class="text-xs font-bold text-green-600 hover:text-green-700">
              Full Stats &rarr;
            </a>
          </div>

          <!-- Top Batters -->
          <div class="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs space-y-3">
            <h4 class="text-xs font-extrabold uppercase tracking-wider text-slate-400">Leading Run Scorers</h4>
            <div class="divide-y divide-slate-100">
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
                  <span class="text-[10px] text-slate-400 block">Avg {{ batter.secondaryValue }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Top Bowlers -->
          <div class="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs space-y-3">
            <h4 class="text-xs font-extrabold uppercase tracking-wider text-slate-400">Leading Wicket Takers</h4>
            <div class="divide-y divide-slate-100">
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
                  <span class="text-[10px] text-slate-400 block">Econ {{ bowler.secondaryValue }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Recent Tournaments Banner -->
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
            <app-icon name="trophy" [size]="20" class="text-green-600"></app-icon>
            Active Tournaments & Series
          </h2>
          <a routerLink="/tournaments" class="text-xs font-bold text-green-600 hover:text-green-700">
            View All Series &rarr;
          </a>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div
            *ngFor="let t of tournaments"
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
                  {{ t.participatingTeamIds.length }} Teams &bull; {{ t.venue }}
                </p>
              </div>
            </div>

            <a
              [routerLink]="['/tournaments', t.id]"
              class="p-2.5 rounded-xl bg-slate-100 group-hover:bg-green-600 group-hover:text-white text-slate-700 transition-colors"
            >
              <app-icon name="chevron-right" [size]="16"></app-icon>
            </a>
          </div>
        </div>
      </div>
    </div>
  `
})
export class DashboardComponent implements OnInit {
  private readonly storage = inject(StorageService);
  private readonly statsService = inject(StatisticsService);
  private readonly authService = inject(AuthService);

  readonly currentUser = this.storage.currentUser;
  readonly isSuperAdmin = this.authService.isSuperAdmin;
  readonly stats = signal<OverviewDashboardStats | null>(null);
  readonly topBatters = signal<PlayerStatLeader[]>([]);
  readonly topBowlers = signal<PlayerStatLeader[]>([]);

  get liveMatches(): Match[] {
    return this.storage.matches().filter((m) => m.status === 'Live' || m.status === 'Innings Break');
  }

  get upcomingMatches(): Match[] {
    return this.storage.matches().filter((m) => m.status === 'Upcoming');
  }

  get completedMatches(): Match[] {
    return this.storage.matches().filter((m) => m.status === 'Completed');
  }

  get tournaments(): Tournament[] {
    return this.storage.tournaments();
  }

  ngOnInit(): void {
    this.statsService.getOverviewStats().subscribe((s) => this.stats.set(s));
    this.statsService.getTopBatters(3).subscribe((b) => this.topBatters.set(b));
    this.statsService.getTopBowlers(3).subscribe((b) => this.topBowlers.set(b));
  }
}

