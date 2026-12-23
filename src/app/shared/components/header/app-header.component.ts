import { Component, Output, EventEmitter, inject, signal, ElementRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { IconComponent } from '../icon/icon.component';
import { StorageService } from '../../../core/services/storage.service';
import { NotificationService } from '../../../core/services/notification.service';
import { AuthService } from '../../../core/services/auth.service';
import { getAvatarDataUrl, applyAvatarFallback } from '../../utils/avatar.util';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, IconComponent],
  template: `
    <header class="sticky top-0 z-20 h-16 bg-white border-b border-slate-200/80 px-4 lg:px-8 flex items-center justify-between shadow-xs">
      <!-- Left side -->
      <div class="flex items-center gap-3">
        <button
          (click)="toggleMobileSidebar.emit()"
          class="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          aria-label="Open sidebar"
        >
          <app-icon name="menu" [size]="22"></app-icon>
        </button>

        <div class="flex items-center gap-2 lg:hidden">
          <div class="w-8 h-8 rounded-lg bg-green-600 flex items-center justify-center text-white font-bold shadow-xs">
            <app-icon name="cricketBat" [size]="16"></app-icon>
          </div>
          <span class="font-extrabold text-slate-900 tracking-tight text-lg">Score<span class="text-green-600">View</span></span>
        </div>

        <!-- Global Search Bar (Desktop) -->
        <div class="hidden md:flex items-center relative w-72 lg:w-96">
          <app-icon name="search" [size]="18" class="absolute left-3.5 text-slate-400 pointer-events-none"></app-icon>
          <input
            type="text"
            [(ngModel)]="searchQuery"
            (keyup.enter)="onGlobalSearch()"
            placeholder="Search teams, players, tournaments, matches..."
            class="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition-all placeholder:text-slate-400"
          />
        </div>
      </div>

      <!-- Right side -->
      <div class="flex items-center gap-2 sm:gap-3">
        <!-- Live Match Pill -->
        <a
          *ngIf="liveMatch()"
          [routerLink]="canScore() ? ['/matches', liveMatch()!.id, 'live-scoring'] : ['/matches', liveMatch()!.id]"
          class="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-green-50 border border-green-200 text-green-700 text-xs font-bold hover:bg-green-100 transition-colors shadow-xs"
        >
          <span class="relative flex h-2 w-2">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
            <span class="relative inline-flex rounded-full h-2 w-2 bg-green-600"></span>
          </span>
          <span>Live: {{ liveMatch()!.teamAShortName }} vs {{ liveMatch()!.teamBShortName }}</span>
        </a>

        <!-- Quick Create Dropdown (Permission-gated) -->
        <div class="relative" *ngIf="canShowCreate()">
          <button
            type="button"
            (click)="toggleCreateMenu($event)"
            class="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-green-600 text-white font-semibold text-xs sm:text-sm hover:bg-green-700 transition-colors shadow-xs"
          >
            <app-icon name="plus" [size]="16"></app-icon>
            <span class="hidden sm:inline">Create</span>
            <app-icon name="chevron-down" [size]="14"></app-icon>
          </button>

          <div
            *ngIf="showCreateMenu()"
            (click)="showCreateMenu.set(false)"
            class="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-slate-100 py-1.5 z-50"
          >
            <a *ngIf="authService.canManageMatches()" routerLink="/matches/create" class="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-green-700">
              <app-icon name="activity" [size]="16" class="text-green-600"></app-icon> New Match
            </a>
            <a *ngIf="authService.canManageTeams()" routerLink="/teams/create" class="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-green-700">
              <app-icon name="shield" [size]="16" class="text-green-600"></app-icon> New Team
            </a>
            <a *ngIf="authService.canManagePlayers()" routerLink="/players/create" class="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-green-700">
              <app-icon name="user" [size]="16" class="text-green-600"></app-icon> New Player
            </a>
            <a *ngIf="authService.canManageTournaments()" routerLink="/tournaments/create" class="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-green-700">
              <app-icon name="trophy" [size]="16" class="text-green-600"></app-icon> New Tournament
            </a>
          </div>
        </div>

        <!-- Role Badge -->
        <span
          class="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border"
          [ngClass]="{
            'bg-purple-100 text-purple-700 border-purple-200': currentRole() === 'admin' || currentRole() === 'super_admin',
            'bg-amber-100 text-amber-800 border-amber-200': currentRole() === 'captain',
            'bg-emerald-100 text-emerald-700 border-emerald-200': currentRole() === 'scorer',
            'bg-sky-100 text-sky-700 border-sky-200': currentRole() === 'player',
            'bg-slate-100 text-slate-600 border-slate-200': currentRole() === 'viewer'
          }"
        >
          <app-icon [name]="currentRole() === 'viewer' ? 'eye' : 'shield'" [size]="12"></app-icon>
          {{ roleLabel() }}
        </span>

        <!-- User menu -->
        <div class="relative">
          <button
            type="button"
            (click)="toggleUserMenu($event)"
            class="flex items-center gap-2 p-1 rounded-full hover:ring-2 hover:ring-green-500/30 transition-all"
          >
            <img
              [src]="currentUser()?.avatarUrl || avatar(currentUser()?.fullName || currentUser()?.email, '#16a34a')"
              (error)="onImgError($event, currentUser()?.fullName || currentUser()?.email, '#16a34a')"
              alt="Profile"
              class="w-9 h-9 rounded-full object-cover ring-2 ring-slate-100"
            />
          </button>

          <div
            *ngIf="showUserMenu()"
            (click)="showUserMenu.set(false)"
            class="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50"
          >
            <div class="px-4 py-2.5 border-b border-slate-100">
              <div class="flex items-center justify-between gap-2">
                <p class="text-sm font-semibold text-slate-900 truncate">{{ currentUser()?.fullName || 'User' }}</p>
                <span
                  class="text-[9px] font-black uppercase px-2 py-0.5 rounded-full tracking-wider shrink-0"
                  [ngClass]="{
                    'bg-purple-100 text-purple-700': currentRole() === 'admin' || currentRole() === 'super_admin',
                    'bg-amber-100 text-amber-800': currentRole() === 'captain',
                    'bg-emerald-100 text-emerald-700': currentRole() === 'scorer',
                    'bg-slate-100 text-slate-600': currentRole() === 'viewer' || currentRole() === 'player'
                  }"
                >
                  {{ roleLabel() }}
                </span>
              </div>
              <p class="text-xs text-slate-500 truncate mt-0.5">{{ currentUser()?.email }}</p>
              <p class="text-[10px] text-slate-400 mt-1">
                {{ authService.permissions().length }} active permissions
              </p>
            </div>

            <a routerLink="/profile" class="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-green-700">
              <app-icon name="user" [size]="16"></app-icon> My Profile
            </a>
            <a *ngIf="authService.isSuperAdmin()" routerLink="/admin/roles" class="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-purple-700">
              <app-icon name="key" [size]="16"></app-icon> Roles & Permissions
            </a>
            <a *ngIf="authService.isSuperAdmin()" routerLink="/admin/users" class="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-purple-700">
              <app-icon name="userCheck" [size]="16"></app-icon> Users Management
            </a>
            <a routerLink="/settings" class="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-green-700">
              <app-icon name="settings" [size]="16"></app-icon> Settings & Security
            </a>
            <div class="border-t border-slate-100 my-1"></div>
            <button
              (click)="onLogout()"
              class="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-red-600 hover:bg-red-50 text-left"
            >
              <app-icon name="logout" [size]="16"></app-icon> Logout
            </button>
          </div>
        </div>
      </div>
    </header>
  `,
})
export class AppHeaderComponent {
  private readonly storage = inject(StorageService);
  private readonly notifService = inject(NotificationService);
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly elementRef = inject(ElementRef);
  readonly avatar = getAvatarDataUrl;
  readonly onImgError = applyAvatarFallback;

  @Output() toggleMobileSidebar = new EventEmitter<void>();

  searchQuery = '';
  readonly showCreateMenu = signal(false);
  readonly showUserMenu = signal(false);

  readonly currentUser = this.storage.currentUser;
  readonly currentRole = this.authService.currentRole;
  readonly roleLabel = this.authService.currentRoleLabel;
  readonly canScore = this.authService.canScoreMatches;
  readonly unreadNotifs = this.notifService.unreadCount;

  readonly canShowCreate = () =>
    this.authService.canManageMatches() ||
    this.authService.canManageTeams() ||
    this.authService.canManagePlayers() ||
    this.authService.canManageTournaments();

  readonly liveMatch = () =>
    this.storage.matches().find((m) => m.status === 'Live' || m.status === 'Innings Break');

  toggleCreateMenu(event: Event): void {
    event.stopPropagation();
    this.showUserMenu.set(false);
    this.showCreateMenu.set(!this.showCreateMenu());
  }

  toggleUserMenu(event: Event): void {
    event.stopPropagation();
    this.showCreateMenu.set(false);
    this.showUserMenu.set(!this.showUserMenu());
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.showUserMenu.set(false);
      this.showCreateMenu.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    this.showUserMenu.set(false);
    this.showCreateMenu.set(false);
  }

  onGlobalSearch(): void {
    if (this.searchQuery.trim()) {
      this.router.navigate(['/matches'], { queryParams: { search: this.searchQuery.trim() } });
      this.searchQuery = '';
    }
  }

  onLogout(): void {
    this.authService.logout();
  }
}
