import { Component, inject, OnInit, signal, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { MatchService } from '../../../core/services/match.service';
import { TournamentService } from '../../../core/services/tournament.service';
import { TeamService } from '../../../core/services/team.service';
import { PlayerService } from '../../../core/services/player.service';
import { CricketMastersService } from '../../../core/services/cricket-masters.service';
import { AuthService } from '../../../core/services/auth.service';
import { Match, MatchStatus } from '../../../core/models/match.model';
import { MatchCardComponent } from '../../../shared/components/match-card/match-card.component';
import { SearchBarComponent } from '../../../shared/components/search-bar/search-bar.component';
import { FilterComponent, FilterOption } from '../../../shared/components/filter/filter.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';

@Component({
  selector: 'app-match-list',
  standalone: true,
  imports: [CommonModule, RouterModule, MatchCardComponent, SearchBarComponent, FilterComponent, EmptyStateComponent, IconComponent],
  template: `
    <div class="space-y-6 pb-12">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Cricket Matches</h1>
          <p class="text-xs sm:text-sm text-slate-500 font-medium">Live score updates, upcoming schedules and completed fixtures</p>
        </div>

        <a
          *ngIf="isSuperAdmin()"
          routerLink="/matches/create"
          class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-extrabold text-xs sm:text-sm shadow-md shadow-green-600/25 transition-all self-start sm:self-auto"
        >
          <app-icon name="plus" [size]="16"></app-icon> Create Match
        </a>
      </div>

      <!-- Status Tab Toggle -->
      <div class="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto text-xs sm:text-sm font-extrabold">
        <button
          *ngFor="let tab of statusTabs"
          (click)="selectedStatus.set(tab.id)"
          class="px-4 py-2 rounded-xl transition-all whitespace-nowrap flex items-center gap-2"
          [ngClass]="{
            'bg-green-600 text-white shadow-xs': selectedStatus() === tab.id,
            'bg-slate-100 text-slate-600 hover:bg-slate-200': selectedStatus() !== tab.id
          }"
        >
          <span *ngIf="tab.id === 'Live'" class="w-2 h-2 rounded-full bg-red-400 animate-ping"></span>
          {{ tab.label }}
          <span
            class="px-1.5 py-0.2 rounded-full text-[10px]"
            [ngClass]="selectedStatus() === tab.id ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'"
          >
            {{ getCount(tab.id) }}
          </span>
        </button>
      </div>

      <!-- Search & Tournament Filter -->
      <div class="flex flex-col sm:flex-row gap-3">
        <div class="flex-1">
          <app-search-bar
            placeholder="Search matches by teams, venue or tournament..."
            [searchQuery]="searchQuery"
            (searchQueryChange)="searchQuery = $event"
          ></app-search-bar>
        </div>
        <app-filter
          placeholder="All Tournaments"
          [options]="tournamentOptions"
          [selectedValue]="selectedTournament"
          (selectedValueChange)="selectedTournament = $event"
        ></app-filter>
      </div>

      <!-- Matches Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" *ngIf="filteredMatches.length > 0">
        <app-match-card *ngFor="let m of filteredMatches" [match]="m"></app-match-card>
      </div>

      <!-- Empty State -->
      <app-empty-state
        *ngIf="filteredMatches.length === 0"
        title="No Matches Found"
        [message]="canManageMatches() ? 'No matches found in this category. You can schedule a new match easily.' : 'No matches found in this category right now. Check back soon for live scores!'"
        [actionLabel]="canManageMatches() ? 'Schedule Match' : ''"
        (action)="onCreateMatch()"
      ></app-empty-state>
    </div>
  `
})
export class MatchListComponent implements OnInit {
  private readonly matchService = inject(MatchService);
  private readonly tournamentService = inject(TournamentService);
  private readonly teamService = inject(TeamService);
  private readonly playerService = inject(PlayerService);
  private readonly mastersService = inject(CricketMastersService);
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);

  readonly isSuperAdmin = this.authService.isSuperAdmin;
  readonly canManageMatches = this.authService.canManageMatches;

  searchQuery = '';
  selectedTournament = '';
  readonly selectedStatus = signal<'All' | 'Live' | 'Upcoming' | 'Completed'>('All');

  readonly statusTabs = [
    { id: 'All' as const, label: 'All Matches' },
    { id: 'Live' as const, label: 'Live Scoring' },
    { id: 'Upcoming' as const, label: 'Upcoming' },
    { id: 'Completed' as const, label: 'Completed' }
  ];

  get tournamentOptions(): FilterOption[] {
    return this.tournamentService.tournaments().map((t) => ({ label: t.name, value: t.id }));
  }

  private getMatchDateTime(m: Match): number {
    const dateStr = m.scheduledDate || '9999-12-31';
    const timeStr = m.scheduledTime || '23:59:59';
    const ts = Date.parse(`${dateStr}T${timeStr}`);
    return Number.isNaN(ts) ? Date.parse(dateStr) || Number.MAX_SAFE_INTEGER : ts;
  }

  private getMatchRank(m: Match): number {
    if (m.status === 'Live' || m.status === 'Innings Break') return 0;
    if (m.status === 'Upcoming') return 1;
    if (m.status === 'Completed') return 2;
    return 3; // Abandoned
  }

  get filteredMatches(): Match[] {
    const list = this.matchService.matches().filter((m) => {
      const matchSearch =
        !this.searchQuery ||
        m.title.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        m.teamAName.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        m.teamBName.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        m.venue.toLowerCase().includes(this.searchQuery.toLowerCase());

      const status = this.selectedStatus();
      let matchStatus = true;
      if (status === 'Live') {
        matchStatus = m.status === 'Live' || m.status === 'Innings Break';
      } else if (status === 'Upcoming') {
        matchStatus = m.status === 'Upcoming';
      } else if (status === 'Completed') {
        matchStatus = m.status === 'Completed';
      }

      const matchTour = !this.selectedTournament || m.tournamentId === this.selectedTournament;

      return matchSearch && matchStatus && matchTour;
    });

    return list.sort((a, b) => {
      const ra = this.getMatchRank(a);
      const rb = this.getMatchRank(b);
      if (ra !== rb) return ra - rb;
      // Completed/Abandoned: newest first; Live/Upcoming: earliest date/time first
      if (ra >= 2) {
        return this.getMatchDateTime(b) - this.getMatchDateTime(a);
      }
      return this.getMatchDateTime(a) - this.getMatchDateTime(b);
    });
  }

  getCount(status: 'All' | 'Live' | 'Upcoming' | 'Completed'): number {
    const all = this.matchService.matches();
    if (status === 'All') return all.length;
    if (status === 'Live') return all.filter((m) => m.status === 'Live' || m.status === 'Innings Break').length;
    if (status === 'Upcoming') return all.filter((m) => m.status === 'Upcoming').length;
    return all.filter((m) => m.status === 'Completed').length;
  }

  ngOnInit(): void {
    const statusParam = this.route.snapshot.queryParamMap.get('status');
    if (statusParam && ['Live', 'Upcoming', 'Completed'].includes(statusParam)) {
      this.selectedStatus.set(statusParam as any);
    }

    // Only call authenticated backend APIs in the browser (never during SSR/prerender)
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    // Load supporting data directly so /matches works cleanly without visiting /dashboard first
    if (this.teamService.teams().length === 0) {
      this.teamService.getTeams().subscribe({ error: () => {} });
    }
    if (this.tournamentService.tournaments().length === 0) {
      this.tournamentService.getTournaments().subscribe({ error: () => {} });
    }
    if (this.playerService.players().length === 0) {
      this.playerService.getPlayers().subscribe({ error: () => {} });
    }
    if (this.mastersService.grounds().length === 0) {
      this.mastersService.loadAll().subscribe({ error: () => {} });
    }
    this.matchService.getMatches().subscribe({
      error: () => {},
    });
  }

  onCreateMatch(): void {
    if (this.isSuperAdmin()) {
      this.router.navigate(['/matches/create']);
    }
  }
}

