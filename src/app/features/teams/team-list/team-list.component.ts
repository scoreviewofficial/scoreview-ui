import { Component, inject, OnInit, signal, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterModule } from '@angular/router';
import { TeamService } from '../../../core/services/team.service';
import { AuthService } from '../../../core/services/auth.service';
import { Team, TeamCategory } from '../../../core/models/team.model';
import { TeamCardComponent } from '../../../shared/components/team-card/team-card.component';
import { SearchBarComponent } from '../../../shared/components/search-bar/search-bar.component';
import { FilterComponent, FilterOption } from '../../../shared/components/filter/filter.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { ConfirmationDialogComponent } from '../../../shared/components/confirm-dialog/confirmation-dialog.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { ToastService } from '../../../shared/components/toast/toast-notification.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';

@Component({
  selector: 'app-team-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    TeamCardComponent,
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
          <h1 class="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Teams</h1>
          <p class="text-xs sm:text-sm text-slate-500 font-medium">Manage cricket franchises, squads and rosters</p>
        </div>

        <a
          *ngIf="isSuperAdmin()"
          routerLink="/teams/create"
          class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-extrabold text-xs sm:text-sm shadow-md shadow-green-600/25 transition-all self-start sm:self-auto"
        >
          <app-icon name="plus" [size]="16"></app-icon> Create Team
        </a>
      </div>

      <!-- Search & Filters Bar -->
      <div class="flex flex-col sm:flex-row gap-3">
        <div class="flex-1">
          <app-search-bar
            placeholder="Search teams by name, short code or city..."
            [searchQuery]="searchQuery"
            (searchQueryChange)="onSearchChange($event)"
          ></app-search-bar>
        </div>
        <div class="flex items-center gap-2">
          <app-filter
            placeholder="All Categories"
            [options]="categoryOptions"
            [selectedValue]="selectedCategory"
            (selectedValueChange)="onCategoryChange($event)"
          ></app-filter>

          <app-filter
            placeholder="All Cities"
            [options]="cityOptions"
            [selectedValue]="selectedCity"
            (selectedValueChange)="onCityChange($event)"
          ></app-filter>
        </div>
      </div>

      <!-- Teams Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" *ngIf="paginatedTeams.length > 0">
        <app-team-card
          *ngFor="let team of paginatedTeams"
          [team]="team"
          (delete)="onPromptDelete($event)"
        ></app-team-card>
      </div>

      <!-- Empty State -->
      <app-empty-state
        *ngIf="paginatedTeams.length === 0"
        title="No Teams Found"
        message="No teams match your search or filters. Create a new team to get started."
        actionLabel="Create Team"
        (action)="onCreateTeam()"
      ></app-empty-state>

      <!-- Pagination -->
      <app-pagination
        [currentPage]="currentPage"
        [pageSize]="pageSize"
        [totalItems]="filteredTeams.length"
        (pageChange)="currentPage = $event"
      ></app-pagination>

      <!-- Confirmation Delete Dialog -->
      <app-confirmation-dialog
        [isOpen]="showDeleteConfirm()"
        title="Delete Team"
        message="Are you sure you want to delete this team? All roster associations will be updated."
        (confirm)="confirmDelete()"
        (cancel)="showDeleteConfirm.set(false)"
      ></app-confirmation-dialog>
    </div>
  `
})
export class TeamListComponent implements OnInit {
  private readonly teamService = inject(TeamService);
  private readonly authService = inject(AuthService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly toast = inject(ToastService);

  readonly isSuperAdmin = this.authService.isSuperAdmin;

  searchQuery = '';
  selectedCategory = '';
  selectedCity = '';
  currentPage = 1;
  pageSize = 6;

  readonly showDeleteConfirm = signal(false);
  teamIdToDelete: string | null = null;

  categoryOptions: FilterOption[] = [
    { label: 'Club', value: 'Club' },
    { label: 'Corporate', value: 'Corporate' },
    { label: 'Academy', value: 'Academy' },
    { label: 'College', value: 'College' },
    { label: 'School', value: 'School' },
    { label: 'Open', value: 'Open' }
  ];

  get cityOptions(): FilterOption[] {
    const cities = Array.from(new Set(this.teamService.teams().map((t) => t.city)));
    return cities.map((c) => ({ label: c, value: c }));
  }

  get filteredTeams(): Team[] {
    return this.teamService.teams().filter((t) => {
      const matchSearch =
        !this.searchQuery ||
        t.name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        t.shortName.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        t.city.toLowerCase().includes(this.searchQuery.toLowerCase());

      const matchCat = !this.selectedCategory || t.category === this.selectedCategory;
      const matchCity = !this.selectedCity || t.city.toLowerCase() === this.selectedCity.toLowerCase();
      return matchSearch && matchCat && matchCity;
    });
  }

  get paginatedTeams(): Team[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredTeams.slice(start, start + this.pageSize);
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.teamService.getTeams().subscribe({ error: () => {} });
  }

  onSearchChange(q: string): void {
    this.searchQuery = q;
    this.currentPage = 1;
  }

  onCategoryChange(cat: string): void {
    this.selectedCategory = cat;
    this.currentPage = 1;
  }

  onCityChange(city: string): void {
    this.selectedCity = city;
    this.currentPage = 1;
  }

  onPromptDelete(teamId: string): void {
    this.teamIdToDelete = teamId;
    this.showDeleteConfirm.set(true);
  }

  confirmDelete(): void {
    if (this.teamIdToDelete) {
      this.teamService.deleteTeam(this.teamIdToDelete).subscribe(() => {
        this.toast.show('Team deleted successfully.', 'info');
        this.showDeleteConfirm.set(false);
        this.teamIdToDelete = null;
      });
    }
  }

  onCreateTeam(): void {
    // router will navigate
  }
}

