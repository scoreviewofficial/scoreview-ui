import { Component, Output, EventEmitter, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { IconComponent } from '../icon/icon.component';
import { StorageService } from '../../../core/services/storage.service';
import { NotificationService } from '../../../core/services/notification.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, IconComponent],
  template: `
    <header class="sticky top-0 z-20 h-16 bg-white border-b border-slate-200/80 px-4 lg:px-8 flex items-center justify-between shadow-xs">
      <!-- Left side: Mobile Toggle & Breadcrumb/Title -->
      <div class="flex items-center gap-3">
        <button
          (click)="toggleMobileSidebar.emit()"
          class="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          aria-label="Open sidebar"
        >
          <app-icon name="menu" [size]="22"></app-icon>
        </button>

        <!-- Brand Title for mobile -->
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

      <!-- Right side: Quick Action, Notifications, Profile -->
      <div class="flex items-center gap-2 sm:gap-3">
        <!-- Live Scoring Pill -->
        <a
          *ngIf="liveMatch()"
          [routerLink]="['/matches', liveMatch()!.id, 'live-scoring']"
          class="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-green-50 border border-green-200 text-green-700 text-xs font-bold hover:bg-green-100 transition-colors shadow-xs"
        >
          <span class="relative flex h-2 w-2">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
            <span class="relative inline-flex rounded-full h-2 w-2 bg-green-600"></span>
          </span>
          <span>Live: {{ liveMatch()!.teamAShortName }} vs {{ liveMatch()!.teamBShortName }}</span>
        </a>

        <!-- Quick Create Dropdown Button -->
        <div class="relative">
          <button
            (click)="showCreateMenu.set(!showCreateMenu())"
            class="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-green-600 text-white font-semibold text-xs sm:text-sm hover:bg-green-700 transition-colors shadow-xs"
          >
            <app-icon name="plus" [size]="16"></app-icon>
            <span class="hidden sm:inline">Create</span>
            <app-icon name="chevron-down" [size]="14"></app-icon>
          </button>

          <!-- Dropdown menu -->
          <div
            *ngIf="showCreateMenu()"
            (click)="showCreateMenu.set(false)"
            class="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-slate-100 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150"
          >
            <a routerLink="/matches/create" class="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-green-700">
              <app-icon name="activity" [size]="16" class="text-green-600"></app-icon> New Match
            </a>
            <a routerLink="/teams/create" class="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-green-700">
              <app-icon name="shield" [size]="16" class="text-green-600"></app-icon> New Team
            </a>
            <a routerLink="/players/create" class="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-green-700">
              <app-icon name="user" [size]="16" class="text-green-600"></app-icon> New Player
            </a>
            <a routerLink="/tournaments/create" class="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-green-700">
              <app-icon name="trophy" [size]="16" class="text-green-600"></app-icon> New Tournament
            </a>
          </div>
        </div>

        <!-- Notification Bell with count -->
        <a
          routerLink="/notifications"
          class="relative p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          title="Notifications"
        >
          <app-icon name="bell" [size]="20"></app-icon>
          <span
            *ngIf="unreadNotifs() > 0"
            class="absolute top-1 right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold text-white bg-red-600 rounded-full ring-2 ring-white"
          >
            {{ unreadNotifs() }}
          </span>
        </a>

        <!-- User profile menu -->
        <div class="relative">
          <button
            (click)="showUserMenu.set(!showUserMenu())"
            class="flex items-center gap-2 p-1 rounded-full hover:ring-2 hover:ring-green-500/30 transition-all"
          >
            <img
              [src]="currentUser()?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250'"
              alt="Profile"
              class="w-9 h-9 rounded-full object-cover ring-2 ring-slate-100"
            />
          </button>

          <!-- Dropdown menu -->
          <div
            *ngIf="showUserMenu()"
            (click)="showUserMenu.set(false)"
            class="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in zoom-in-95 duration-150"
          >
            <div class="px-4 py-2 border-b border-slate-100">
              <p class="text-sm font-semibold text-slate-900">{{ currentUser()?.fullName || 'User' }}</p>
              <p class="text-xs text-slate-500 truncate">{{ currentUser()?.email }}</p>
            </div>
            <a routerLink="/profile" class="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-green-700">
              <app-icon name="user" [size]="16"></app-icon> My Profile
            </a>
            <a routerLink="/settings" class="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-green-700">
              <app-icon name="settings" [size]="16"></app-icon> Settings & Rules
            </a>
            <div class="border-t border-slate-100 my-1"></div>
            <button
              (click)="onLogout()"
              class="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-red-600 hover:bg-red-50 text-left"
            >
              <app-icon name="logout" [size]="16"></app-icon> Logout
            </button>
          </div>
        </div>
      </div>
    </header>
  `
})
export class AppHeaderComponent {
  private readonly storage = inject(StorageService);
  private readonly notifService = inject(NotificationService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  @Output() toggleMobileSidebar = new EventEmitter<void>();

  searchQuery = '';
  readonly showCreateMenu = signal(false);
  readonly showUserMenu = signal(false);

  readonly currentUser = this.storage.currentUser;
  readonly unreadNotifs = this.notifService.unreadCount;
  readonly liveMatch = () =>
    this.storage.matches().find((m) => m.status === 'Live' || m.status === 'Innings Break');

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

