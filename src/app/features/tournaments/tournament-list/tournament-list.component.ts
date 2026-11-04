import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { TournamentService } from '../../../core/services/tournament.service';
import { AuthService } from '../../../core/services/auth.service';
import { Tournament, TournamentStatus, TournamentFormat } from '../../../core/models/tournament.model';
import { TournamentCardComponent } from '../../../shared/components/tournament-card/tournament-card.component';
import { SearchBarComponent } from '../../../shared/components/search-bar/search-bar.component';
import { FilterComponent, FilterOption } from '../../../shared/components/filter/filter.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { ConfirmationDialogComponent } from '../../../shared/components/confirm-dialog/confirmation-dialog.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { ToastService } from '../../../shared/components/toast/toast-notification.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';

@Component({
  selector: 'app-tournament-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    TournamentCardComponent,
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
          <h1 class="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Tournaments & Series</h1>
          <p class="text-xs sm:text-sm text-slate-500 font-medium">Manage cricket leagues, knockout trophies, fixtures and points tables</p>
        </div>

        <a
          *ngIf="isSuperAdmin()"
          routerLink="/tournaments/create"
          class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-extrabold text-xs sm:text-sm shadow-md shadow-green-600/25 transition-all self-start sm:self-auto"
        >
          <app-icon name="plus" [size]="16"></app-icon> Create Tournament
        </a>
      </div>

      <!-- Search & Filters -->
      <div class="flex flex-col sm:flex-row gap-3">
        <div class="flex-1">
          <app-search-bar
            placeholder="Search tournaments by name, venue or city..."
            [searchQuery]="searchQuery"
            (searchQueryChange)="onSearchChange($event)"
          ></app-search-bar>
        </div>

        <div class="flex items-center gap-2">
          <app-filter
            placeholder="All Statuses"
            [options]="statusOptions"
            [selectedValue]="selectedStatus"
            (selectedValueChange)="selectedStatus = $event; currentPage = 1"
          ></app-filter>

          <app-filter
            placeholder="All Formats"
            [options]="formatOptions"
            [selectedValue]="selectedFormat"
            (selectedValueChange)="selectedFormat = $event; currentPage = 1"
          ></app-filter>
        </div>
      </div>

      <!-- Tournaments Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" *ngIf="paginatedTournaments.length > 0">
        <app-tournament-card
          *ngFor="let tour of paginatedTournaments"
          [tournament]="tour"
          (delete)="onPromptDelete($event)"
        ></app-tournament-card>
      </div>

      <!-- Empty State -->
      <app-empty-state
        *ngIf="paginatedTournaments.length === 0"
        title="No Tournaments Found"
        message="No tournaments match your search or filter criteria. Create a new tournament to start scheduling matches."
        actionLabel="Create Tournament"
        (action)="onCreateTournament()"
      ></app-empty-state>

      <!-- Pagination -->
      <app-pagination
        [currentPage]="currentPage"
        [pageSize]="pageSize"
        [totalItems]="filteredTournaments.length"
        (pageChange)="currentPage = $event"
      ></app-pagination>

      <!-- Delete Confirmation -->
      <app-confirmation-dialog
        [isOpen]="showDeleteConfirm()"
        title="Delete Tournament"
        message="Are you sure you want to delete this tournament? All fixtures and points table standings will be removed."
        (confirm)="confirmDelete()"
        (cancel)="showDeleteConfirm.set(false)"
      ></app-confirmation-dialog>
    </div>
  `
})
export class TournamentListComponent implements OnInit {
  private readonly tournamentService = inject(TournamentService);
  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly isSuperAdmin = this.authService.isSuperAdmin;

  searchQuery = '';
  selectedStatus = '';
  selectedFormat = '';
  currentPage = 1;
  pageSize = 6;

  readonly showDeleteConfirm = signal(false);
  tourIdToDelete: string | null = null;

  readonly statusOptions: FilterOption[] = [
    { label: 'Upcoming', value: 'Upcoming' },
    { label: 'Registration Open', value: 'Registration Open' },
    { label: 'Ongoing', value: 'Ongoing' },
    { label: 'Completed', value: 'Completed' },
    { label: 'Cancelled', value: 'Cancelled' }
  ];

  readonly formatOptions: FilterOption[] = [
    { label: 'League', value: 'League' },
    { label: 'Knockout', value: 'Knockout' },
    { label: 'League + Knockout', value: 'League + Knockout' },
    { label: 'Round Robin', value: 'Round Robin' }
  ];

  get filteredTournaments(): Tournament[] {
    return this.tournamentService.tournaments().filter((t) => {
      const matchSearch =
        !this.searchQuery ||
        t.name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        t.venue.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        t.city.toLowerCase().includes(this.searchQuery.toLowerCase());

      const matchStatus = !this.selectedStatus || t.status === this.selectedStatus;
      const matchFormat = !this.selectedFormat || t.format === this.selectedFormat;

      return matchSearch && matchStatus && matchFormat;
    });
  }

  get paginatedTournaments(): Tournament[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredTournaments.slice(start, start + this.pageSize);
  }

  ngOnInit(): void {}

  onSearchChange(q: string): void {
    this.searchQuery = q;
    this.currentPage = 1;
  }

  onPromptDelete(id: string): void {
    this.tourIdToDelete = id;
    this.showDeleteConfirm.set(true);
  }

  confirmDelete(): void {
    if (this.tourIdToDelete) {
      this.tournamentService.deleteTournament(this.tourIdToDelete).subscribe(() => {
        this.toast.show('Tournament deleted successfully.', 'info');
        this.showDeleteConfirm.set(false);
        this.tourIdToDelete = null;
      });
    }
  }

  onCreateTournament(): void {}
}

