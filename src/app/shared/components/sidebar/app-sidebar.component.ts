import { Component, Input, Output, EventEmitter, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../icon/icon.component';
import { StorageService } from '../../../core/services/storage.service';
import { NotificationService } from '../../../core/services/notification.service';
import { AuthService } from '../../../core/services/auth.service';
import { PERMISSIONS } from '../../../core/constants/permissions';
import { getAvatarDataUrl, applyAvatarFallback } from '../../utils/avatar.util';

interface NavItem {
  label: string;
  path: string;
  icon: string;
  exact: boolean;
  badge?: boolean;
  permission?: string;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule, IconComponent],
  template: `
    <aside
      class="fixed inset-y-0 left-0 z-30 flex flex-col bg-slate-900 text-slate-300 transition-all duration-300 ease-in-out border-r border-slate-800"
      [ngClass]="{
        'w-64': !collapsed,
        'w-20': collapsed,
        '-translate-x-full lg:translate-x-0': !mobileOpen,
        'translate-x-0': mobileOpen
      }"
    >
      <!-- Brand Header -->
      <div class="flex items-center justify-between h-16 px-4 bg-slate-950/60 border-b border-slate-800/80">
        <a routerLink="/matches" (click)="closeMobile.emit()" class="flex items-center gap-3 overflow-hidden group">
          <div class="w-10 h-10 rounded-xl bg-green-600 bg-gradient-to-tr from-green-600 to-emerald-400 flex items-center justify-center text-white shadow-lg shadow-green-600/20 group-hover:scale-105 transition-transform shrink-0">
            <app-icon name="cricketBat" [size]="22"></app-icon>
          </div>
          <div class="flex flex-col whitespace-nowrap" *ngIf="!collapsed">
            <span class="font-extrabold text-lg text-white tracking-tight flex items-center gap-1.5">
              Score<span class="text-green-500">View</span>
              <span class="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-green-500/20 text-green-400 border border-green-500/30">PRO</span>
            </span>
            <span class="text-[11px] text-slate-400 font-medium">Cricket Scoring Suite</span>
          </div>
        </a>

        <button
          (click)="toggleCollapse()"
          class="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          title="Toggle Sidebar"
        >
          <app-icon [name]="collapsed ? 'chevron-right' : 'arrow-left'" [size]="18"></app-icon>
        </button>

        <button
          (click)="closeMobile.emit()"
          class="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <app-icon name="x" [size]="20"></app-icon>
        </button>
      </div>

      <!-- Live Match Quick Banner -->
      <div class="p-3" *ngIf="!collapsed && liveMatchesCount() > 0">
        <a
          routerLink="/matches"
          [queryParams]="{ status: 'Live' }"
          class="flex items-center justify-between p-2.5 rounded-xl bg-green-950/40 border border-green-700/40 text-green-300 hover:bg-green-900/40 transition-all"
        >
          <div class="flex items-center gap-2">
            <span class="relative flex h-2.5 w-2.5">
              <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500"></span>
            </span>
            <span class="text-xs font-semibold uppercase tracking-wider text-green-300">Live Scoring</span>
          </div>
          <span class="text-xs font-bold px-2 py-0.5 rounded-full bg-green-600 text-white">
            {{ liveMatchesCount() }} Active
          </span>
        </a>
      </div>

      <!-- Navigation Links (Step-by-Step Hierarchy) -->
      <div class="flex-1 overflow-y-auto px-3 py-4 space-y-5 scrollbar-thin">
        <!-- 1. Watch Live & Results -->
        <div class="space-y-1">
          <p *ngIf="!collapsed" class="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-green-400">
            Watch & Score
          </p>
          <ng-container *ngFor="let item of watchItems">
            <a
              [routerLink]="item.path"
              routerLinkActive="bg-green-600 text-white font-semibold shadow-md shadow-green-600/25"
              [routerLinkActiveOptions]="{ exact: item.exact }"
              (click)="closeMobile.emit()"
              class="flex items-center gap-3.5 px-3 py-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition-all text-sm font-medium group"
              [title]="collapsed ? item.label : ''"
            >
              <app-icon [name]="item.icon" [size]="20" class="shrink-0 transition-transform group-hover:scale-110"></app-icon>
              <span class="truncate" *ngIf="!collapsed">{{ item.label }}</span>
            </a>
          </ng-container>
        </div>

        <!-- 2. Setup Flow (Clear Step Order for Admins / Explore for Viewers) -->
        <div class="space-y-1">
          <p *ngIf="!collapsed" class="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">
            {{ canManageMatches() ? 'Setup Order (1 → 4)' : 'Teams & Players' }}
          </p>
          <ng-container *ngFor="let item of visibleSetupItems(); let i = index">
            <a
              [routerLink]="item.path"
              routerLinkActive="bg-green-600 text-white font-semibold shadow-md shadow-green-600/25"
              [routerLinkActiveOptions]="{ exact: item.exact }"
              (click)="closeMobile.emit()"
              class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition-all text-sm font-medium group"
              [title]="collapsed ? item.label : ''"
            >
              <span
                *ngIf="canManageMatches() && !collapsed"
                class="w-5 h-5 rounded-full bg-slate-800 text-slate-300 text-[10px] font-black flex items-center justify-center shrink-0"
              >
                {{ i + 1 }}
              </span>
              <app-icon *ngIf="!canManageMatches() || collapsed" [name]="item.icon" [size]="20" class="shrink-0 transition-transform group-hover:scale-110"></app-icon>
              <span class="truncate" *ngIf="!collapsed">{{ item.label }}</span>
            </a>
          </ng-container>
        </div>

        <!-- 3. More -->
        <div class="space-y-1">
          <p *ngIf="!collapsed" class="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">
            More
          </p>
          <ng-container *ngFor="let item of moreItems">
            <a
              [routerLink]="item.path"
              routerLinkActive="bg-green-600 text-white font-semibold shadow-md shadow-green-600/25"
              [routerLinkActiveOptions]="{ exact: item.exact }"
              (click)="closeMobile.emit()"
              class="flex items-center gap-3.5 px-3 py-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition-all text-sm font-medium group"
              [title]="collapsed ? item.label : ''"
            >
              <app-icon [name]="item.icon" [size]="20" class="shrink-0 transition-transform group-hover:scale-110"></app-icon>
              <span class="truncate" *ngIf="!collapsed">{{ item.label }}</span>
              <span
                *ngIf="item.badge && !collapsed && unreadNotifs() > 0"
                class="ml-auto px-2 py-0.5 text-xs font-bold rounded-full bg-red-500 text-white"
              >
                {{ unreadNotifs() }}
              </span>
            </a>
          </ng-container>
        </div>

        <!-- 4. Administration Section (Permission-Gated) -->
        <div class="space-y-1" *ngIf="visibleAdminItems().length > 0">
          <p *ngIf="!collapsed" class="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">
            Administration
          </p>
          <ng-container *ngFor="let item of visibleAdminItems()">
            <a
              [routerLink]="item.path"
              routerLinkActive="bg-purple-600 text-white font-semibold shadow-md shadow-purple-600/25"
              [routerLinkActiveOptions]="{ exact: item.exact }"
              (click)="closeMobile.emit()"
              class="flex items-center gap-3.5 px-3 py-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition-all text-sm font-medium group"
              [title]="collapsed ? item.label : ''"
            >
              <app-icon [name]="item.icon" [size]="20" class="shrink-0 transition-transform group-hover:scale-110"></app-icon>
              <span class="truncate" *ngIf="!collapsed">{{ item.label }}</span>
            </a>
          </ng-container>
        </div>

        <!-- Settings (Low priority, at the bottom) -->
        <div class="pt-2 border-t border-slate-800/60">
          <a
            routerLink="/settings"
            routerLinkActive="bg-slate-700 text-white font-semibold"
            (click)="closeMobile.emit()"
            class="flex items-center gap-3.5 px-3 py-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition-all text-xs font-medium group"
            [title]="collapsed ? 'Settings' : ''"
          >
            <app-icon name="settings" [size]="18" class="shrink-0"></app-icon>
            <span class="truncate" *ngIf="!collapsed">Settings</span>
          </a>
        </div>
      </div>

      <!-- Quick Action (Permission-based) -->
      <div class="p-3 border-t border-slate-800/80" *ngIf="!collapsed && canManageMatches()">
        <a
          routerLink="/matches/create"
          class="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-xl bg-green-600 bg-gradient-to-r from-green-600 to-emerald-600 text-white font-semibold text-sm shadow-lg shadow-green-700/30 hover:from-green-500 hover:to-emerald-500 transition-all active:scale-[0.98]"
        >
          <app-icon name="plus" [size]="18"></app-icon>
          <span>Start New Match</span>
        </a>
      </div>

      <!-- User footer & Logout -->
      <div class="p-3 border-t border-slate-800/60 space-y-2">
        <a routerLink="/profile" (click)="closeMobile.emit()" class="flex items-center gap-3 w-full hover:bg-slate-800/50 p-1.5 rounded-xl transition-colors">
          <img
            [src]="currentUser()?.avatarUrl || avatar(currentUser()?.fullName || currentUser()?.email, '#16a34a')"
            (error)="onImgError($event, currentUser()?.fullName || currentUser()?.email, '#16a34a')"
            alt="Avatar"
            class="w-9 h-9 rounded-full object-cover ring-2 ring-green-500/50 shrink-0"
          />
          <div class="flex flex-col overflow-hidden text-left" *ngIf="!collapsed">
            <span class="text-sm font-semibold text-white truncate">{{ currentUser()?.fullName || 'User' }}</span>
            <span
              class="text-[11px] uppercase tracking-wider truncate font-bold"
              [ngClass]="{
                'text-purple-400': currentRole() === 'admin' || currentRole() === 'super_admin',
                'text-amber-400': currentRole() === 'captain',
                'text-emerald-400': currentRole() === 'scorer',
                'text-sky-400': currentRole() === 'player',
                'text-slate-400': currentRole() === 'viewer'
              }"
            >
              {{ roleLabel() }}
            </span>
          </div>
        </a>

        <button
          *ngIf="!collapsed"
          (click)="authService.logout()"
          class="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold text-red-400 hover:text-white hover:bg-red-600/80 bg-slate-800/60 transition-all"
        >
          <app-icon name="logout" [size]="15"></app-icon>
          <span>Logout</span>
        </button>
      </div>
    </aside>
  `,
})
export class AppSidebarComponent {
  private readonly storage = inject(StorageService);
  private readonly notifService = inject(NotificationService);
  readonly authService = inject(AuthService);
  readonly avatar = getAvatarDataUrl;
  readonly onImgError = applyAvatarFallback;

  @Input() collapsed = false;
  @Input() mobileOpen = false;
  @Output() collapseChange = new EventEmitter<boolean>();
  @Output() closeMobile = new EventEmitter<void>();

  readonly currentUser = this.storage.currentUser;
  readonly currentRole = this.authService.currentRole;
  readonly roleLabel = this.authService.currentRoleLabel;
  readonly canManageMatches = this.authService.canManageMatches;
  readonly liveMatchesCount = () =>
    this.storage.matches().filter((m) => m.status === 'Live' || m.status === 'Innings Break').length;
  readonly unreadNotifs = this.notifService.unreadCount;

  readonly watchItems: NavItem[] = [
    { label: 'Matches', path: '/matches', icon: 'activity', exact: true },
    { label: 'Tournaments', path: '/tournaments', icon: 'trophy', exact: false },
  ];

  private readonly adminSetupItems: NavItem[] = [
    { label: 'Create Tournament', path: '/tournaments/create', icon: 'trophy', exact: true },
    { label: 'Manage Teams', path: '/teams', icon: 'shield', exact: false },
    { label: 'Manage Players', path: '/players', icon: 'users', exact: false },
    { label: 'Schedule Match', path: '/matches/create', icon: 'plus', exact: true },
  ];

  private readonly viewerExploreItems: NavItem[] = [
    { label: 'Teams', path: '/teams', icon: 'shield', exact: false },
    { label: 'Players', path: '/players', icon: 'users', exact: false },
  ];

  readonly moreItems: NavItem[] = [
    { label: 'Stats & Rankings', path: '/statistics', icon: 'barChart', exact: false },
    { label: 'Dashboard', path: '/dashboard', icon: 'home', exact: true },
  ];

  private readonly adminItems: NavItem[] = [
    { label: 'Users', path: '/admin/users', icon: 'userCheck', exact: false, permission: PERMISSIONS.USERS.VIEW },
    { label: 'Roles & Permissions', path: '/admin/roles', icon: 'key', exact: false, permission: PERMISSIONS.ROLES.VIEW },
    { label: 'Cricket Masters', path: '/admin/masters', icon: 'database', exact: false, permission: PERMISSIONS.GROUNDS.CREATE },
  ];

  readonly visibleSetupItems = computed(() =>
    this.canManageMatches() ? this.adminSetupItems : this.viewerExploreItems
  );

  readonly visibleAdminItems = computed(() =>
    this.adminItems.filter(
      (item) =>
        this.authService.isSuperAdmin() ||
        (!!item.permission && this.authService.hasPermission(item.permission))
    )
  );

  toggleCollapse(): void {
    this.collapsed = !this.collapsed;
    this.collapseChange.emit(this.collapsed);
  }
}
