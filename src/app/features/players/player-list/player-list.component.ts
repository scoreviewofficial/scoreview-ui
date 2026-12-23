import { Component, inject, OnInit, signal, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { PlayerService } from '../../../core/services/player.service';
import { TeamService } from '../../../core/services/team.service';
import { AuthService } from '../../../core/services/auth.service';
import { Player, PlayerRole, BattingStyle, BowlingStyle } from '../../../core/models/player.model';
import { PlayerCardComponent } from '../../../shared/components/player-card/player-card.component';
import { SearchBarComponent } from '../../../shared/components/search-bar/search-bar.component';
import { FilterComponent, FilterOption } from '../../../shared/components/filter/filter.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { ConfirmationDialogComponent } from '../../../shared/components/confirm-dialog/confirmation-dialog.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { ToastService } from '../../../shared/components/toast/toast-notification.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';

@Component({
  selector: 'app-player-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    PlayerCardComponent,
    SearchBarComponent,
    FilterComponent,
    PaginationComponent,
    ConfirmationDialogComponent,
    EmptyStateComponent,
    IconComponent
  ],
  template: `
    <div class="space-y-6 pb-12">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Players</h1>
          <p class="text-xs sm:text-sm text-slate-500 font-medium">Cricket talent directory, player statistics and career profiles</p>
        </div>

        <a
          *ngIf="isSuperAdmin()"
          routerLink="/players/create"
          class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-extrabold text-xs sm:text-sm shadow-md shadow-green-600/25 transition-all self-start sm:self-auto"
        >
          <app-icon name="plus" [size]="16"></app-icon> Create Player
        </a>
      </div>

      <!-- Search & Filters -->
      <div class="space-y-3">
        <div class="flex-1">
          <app-search-bar
            placeholder="Search players by name, team or city..."
            [searchQuery]="searchQuery"
            (searchQueryChange)="onSearchChange($event)"
          ></app-search-bar>
        </div>

        <!-- Filter Chips Row -->
        <div class="flex items-center gap-2 overflow-x-auto pb-1">
          <app-filter
            placeholder="All Roles"
            [options]="roleOptions"
            [selectedValue]="selectedRole"
            (selectedValueChange)="selectedRole = $event; currentPage = 1"
          ></app-filter>

          <app-filter
            placeholder="All Teams"
            [options]="teamOptions"
            [selectedValue]="selectedTeam"
            (selectedValueChange)="selectedTeam = $event; currentPage = 1"
          ></app-filter>

          <app-filter
            placeholder="Batting Style"
            [options]="battingOptions"
            [selectedValue]="selectedBattingStyle"
            (selectedValueChange)="selectedBattingStyle = $event; currentPage = 1"
          ></app-filter>

          <app-filter
            placeholder="Bowling Style"
            [options]="bowlingOptions"
            [selectedValue]="selectedBowlingStyle"
            (selectedValueChange)="selectedBowlingStyle = $event; currentPage = 1"
          ></app-filter>
        </div>
      </div>

      <!-- Players Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" *ngIf="paginatedPlayers.length > 0">
        <app-player-card
          *ngFor="let p of paginatedPlayers"
          [player]="p"
          (delete)="onPromptDelete($event)"
        ></app-player-card>
      </div>

      <!-- Empty State -->
      <app-empty-state
        *ngIf="paginatedPlayers.length === 0"
        title="No Players Found"
        message="No players match your search and filter criteria. Add a new player to the database."
        actionLabel="Create Player"
        (action)="onCreatePlayer()"
      ></app-empty-state>

      <!-- Pagination -->
      <app-pagination
        [currentPage]="currentPage"
        [pageSize]="pageSize"
        [totalItems]="filteredPlayers.length"
        (pageChange)="currentPage = $event"
      ></app-pagination>

      <!-- Delete Confirmation -->
      <app-confirmation-dialog
        [isOpen]="showDeleteConfirm()"
        title="Delete Player"
        message="Are you sure you want to delete this player? Career statistics and match history links will be updated."
        (confirm)="confirmDelete()"
        (cancel)="showDeleteConfirm.set(false)"
      ></app-confirmation-dialog>
    </div>
  `
})
export class PlayerListComponent implements OnInit {
  private readonly playerService = inject(PlayerService);
  private readonly teamService = inject(TeamService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly toast = inject(ToastService);

  readonly isSuperAdmin = this.authService.isSuperAdmin;

  searchQuery = '';
  selectedRole = '';
  selectedTeam = '';
  selectedBattingStyle = '';
  selectedBowlingStyle = '';
  currentPage = 1;
  pageSize = 6;

  readonly showDeleteConfirm = signal(false);
  playerIdToDelete: string | null = null;

  readonly roleOptions: FilterOption[] = [
    { label: 'Batter', value: 'Batter' },
    { label: 'Bowler', value: 'Bowler' },
    { label: 'All-rounder', value: 'All-rounder' },
    { label: 'Wicketkeeper', value: 'Wicketkeeper' }
  ];

  readonly battingOptions: FilterOption[] = [
    { label: 'Right-handed', value: 'Right-handed' },
    { label: 'Left-handed', value: 'Left-handed' }
  ];

  readonly bowlingOptions: FilterOption[] = [
    { label: 'Right-arm fast', value: 'Right-arm fast' },
    { label: 'Right-arm spin', value: 'Right-arm spin' },
    { label: 'Left-arm fast', value: 'Left-arm fast' },
    { label: 'Left-arm spin', value: 'Left-arm spin' }
  ];

  get teamOptions(): FilterOption[] {
    return this.teamService.teams().map((t) => ({ label: t.name, value: t.id }));
  }

  get filteredPlayers(): Player[] {
    return this.playerService.players().filter((p) => {
      const matchSearch =
        !this.searchQuery ||
        p.fullName.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        (p.teamName && p.teamName.toLowerCase().includes(this.searchQuery.toLowerCase())) ||
        p.city.toLowerCase().includes(this.searchQuery.toLowerCase());

      const matchRole = !this.selectedRole || p.role === this.selectedRole;
      const matchTeam = !this.selectedTeam || p.teamId === this.selectedTeam;
      const matchBat = !this.selectedBattingStyle || p.battingStyle === this.selectedBattingStyle;
      const matchBowl = !this.selectedBowlingStyle || p.bowlingStyle === this.selectedBowlingStyle;

      return matchSearch && matchRole && matchTeam && matchBat && matchBowl;
    });
  }

  get paginatedPlayers(): Player[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredPlayers.slice(start, start + this.pageSize);
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    if (this.teamService.teams().length === 0) {
      this.teamService.getTeams().subscribe({ error: () => {} });
    }
    this.playerService.getPlayers().subscribe({ error: () => {} });
  }

  onSearchChange(q: string): void {
    this.searchQuery = q;
    this.currentPage = 1;
  }

  onPromptDelete(playerId: string): void {
    this.playerIdToDelete = playerId;
    this.showDeleteConfirm.set(true);
  }

  confirmDelete(): void {
    if (this.playerIdToDelete) {
      this.playerService.deletePlayer(this.playerIdToDelete).subscribe(() => {
        this.toast.show('Player deleted successfully.', 'info');
        this.showDeleteConfirm.set(false);
        this.playerIdToDelete = null;
      });
    }
  }

  onCreatePlayer(): void {
    if (this.isSuperAdmin()) {
      this.router.navigate(['/players/create']);
    }
  }
}

