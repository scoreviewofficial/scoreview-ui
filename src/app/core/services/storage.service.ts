import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Team } from '../models/team.model';
import { Player } from '../models/player.model';
import { Tournament } from '../models/tournament.model';
import { Match } from '../models/match.model';
import { AppNotification } from '../models/notification.model';
import { User } from '../models/user.model';

const STORAGE_KEYS = {
  USER: 'cricket_user',
  PERMISSIONS: 'cricket_permissions',
  ROLES: 'cricket_roles',
  TOKEN: 'cricket_jwt_token',
  REFRESH_TOKEN: 'cricket_refresh_token',
  REFRESH_TOKEN_EXPIRY: 'cricket_refresh_token_expiry',
  TEAMS: 'cricket_teams',
  PLAYERS: 'cricket_players',
  TOURNAMENTS: 'cricket_tournaments',
  MATCHES: 'cricket_matches',
  NOTIFICATIONS: 'cricket_notifications',
};

@Injectable({
  providedIn: 'root',
})
export class StorageService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  // Reactive state signals (populated from live backend API)
  readonly currentUser = signal<User | null>(null);
  readonly permissions = signal<string[]>([]);
  readonly userRoles = signal<string[]>([]);
  readonly teams = signal<Team[]>([]);
  readonly players = signal<Player[]>([]);
  readonly tournaments = signal<Tournament[]>([]);
  readonly matches = signal<Match[]>([]);
  readonly notifications = signal<AppNotification[]>([]);

  constructor() {
    this.initStorage();
  }

  private initStorage(): void {
    if (!this.isBrowser) return;

    try {
      const storedUser = localStorage.getItem(STORAGE_KEYS.USER);
      const storedToken = localStorage.getItem(STORAGE_KEYS.TOKEN);

      // Only restore user session if a real token exists (never fake mock token)
      if (storedUser && storedToken && storedToken !== 'mock_jwt_token_scoreview_2026') {
        this.currentUser.set(JSON.parse(storedUser));
      } else {
        // Clear stale mock session if present
        if (storedToken === 'mock_jwt_token_scoreview_2026') {
          localStorage.removeItem(STORAGE_KEYS.TOKEN);
          localStorage.removeItem(STORAGE_KEYS.USER);
          localStorage.removeItem(STORAGE_KEYS.PERMISSIONS);
          localStorage.removeItem(STORAGE_KEYS.ROLES);
        }
      }

      const storedPermissions = localStorage.getItem(STORAGE_KEYS.PERMISSIONS);
      if (storedPermissions) {
        this.permissions.set(JSON.parse(storedPermissions));
      }

      const storedRoles = localStorage.getItem(STORAGE_KEYS.ROLES);
      if (storedRoles) {
        this.userRoles.set(JSON.parse(storedRoles));
      }

      const storedNotifs = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
      if (storedNotifs) {
        this.notifications.set(JSON.parse(storedNotifs));
      }
    } catch (e) {
      console.error('Storage initialization error:', e);
    }
  }

  private setItem<T>(key: string, data: T): void {
    if (this.isBrowser) {
      try {
        localStorage.setItem(key, JSON.stringify(data));
      } catch (e) {
        console.error(`Failed to write to localStorage for key: ${key}`, e);
      }
    }
  }

  // --- Persistence Methods ---

  saveUser(user: User | null): void {
    this.currentUser.set(user);
    if (user) {
      this.setItem(STORAGE_KEYS.USER, user);
    } else if (this.isBrowser) {
      localStorage.removeItem(STORAGE_KEYS.USER);
      localStorage.removeItem(STORAGE_KEYS.PERMISSIONS);
      localStorage.removeItem(STORAGE_KEYS.ROLES);
      localStorage.removeItem(STORAGE_KEYS.TOKEN);
      localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
      localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN_EXPIRY);
      this.permissions.set([]);
      this.userRoles.set([]);
    }
  }

  savePermissions(permissions: string[]): void {
    this.permissions.set(permissions);
    this.setItem(STORAGE_KEYS.PERMISSIONS, permissions);
  }

  saveUserRoles(roles: string[]): void {
    this.userRoles.set(roles);
    this.setItem(STORAGE_KEYS.ROLES, roles);
  }

  saveTeams(teams: Team[]): void {
    this.teams.set(teams);
  }

  savePlayers(players: Player[]): void {
    this.players.set(players);
  }

  saveTournaments(tournaments: Tournament[]): void {
    this.tournaments.set(tournaments);
  }

  saveMatches(matches: Match[]): void {
    this.matches.set(matches);
  }

  saveNotifications(notifications: AppNotification[]): void {
    this.notifications.set(notifications);
    this.setItem(STORAGE_KEYS.NOTIFICATIONS, notifications);
  }

  clearCachedData(): void {
    this.teams.set([]);
    this.players.set([]);
    this.tournaments.set([]);
    this.matches.set([]);
    if (this.isBrowser) {
      localStorage.removeItem(STORAGE_KEYS.TEAMS);
      localStorage.removeItem(STORAGE_KEYS.PLAYERS);
      localStorage.removeItem(STORAGE_KEYS.TOURNAMENTS);
      localStorage.removeItem(STORAGE_KEYS.MATCHES);
    }
  }

  resetAllToSeed(): void {
    this.clearCachedData();
  }
}
