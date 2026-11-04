import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Team } from '../models/team.model';
import { Player } from '../models/player.model';
import { Tournament } from '../models/tournament.model';
import { Match } from '../models/match.model';
import { AppNotification } from '../models/notification.model';
import { User } from '../models/user.model';
import {
  SEED_USER,
  SEED_TEAMS,
  SEED_PLAYERS,
  SEED_TOURNAMENTS,
  SEED_MATCHES,
  SEED_NOTIFICATIONS
} from '../mock/seed-data';

const STORAGE_KEYS = {
  USER: 'cricket_user',
  TOKEN: 'cricket_jwt_token',
  TEAMS: 'cricket_teams',
  PLAYERS: 'cricket_players',
  TOURNAMENTS: 'cricket_tournaments',
  MATCHES: 'cricket_matches',
  NOTIFICATIONS: 'cricket_notifications'
};

@Injectable({
  providedIn: 'root'
})
export class StorageService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  // Reactive state signals
  readonly currentUser = signal<User | null>(null);
  readonly teams = signal<Team[]>([]);
  readonly players = signal<Player[]>([]);
  readonly tournaments = signal<Tournament[]>([]);
  readonly matches = signal<Match[]>([]);
  readonly notifications = signal<AppNotification[]>([]);

  constructor() {
    this.initStorage();
  }

  private initStorage(): void {
    if (!this.isBrowser) {
      // In SSR environment, fallback to memory seed data
      this.currentUser.set(SEED_USER);
      this.teams.set(SEED_TEAMS);
      this.players.set(SEED_PLAYERS);
      this.tournaments.set(SEED_TOURNAMENTS);
      this.matches.set(SEED_MATCHES);
      this.notifications.set(SEED_NOTIFICATIONS);
      return;
    }

    try {
      // User & Token
      const storedUser = localStorage.getItem(STORAGE_KEYS.USER);
      if (storedUser) {
        this.currentUser.set(JSON.parse(storedUser));
      } else {
        this.setItem(STORAGE_KEYS.USER, SEED_USER);
        this.setItem(STORAGE_KEYS.TOKEN, 'mock_jwt_token_scoreview_2026');
        this.currentUser.set(SEED_USER);
      }

      // Teams
      const storedTeams = localStorage.getItem(STORAGE_KEYS.TEAMS);
      if (storedTeams) {
        this.teams.set(JSON.parse(storedTeams));
      } else {
        this.setItem(STORAGE_KEYS.TEAMS, SEED_TEAMS);
        this.teams.set(SEED_TEAMS);
      }

      // Players
      const storedPlayers = localStorage.getItem(STORAGE_KEYS.PLAYERS);
      if (storedPlayers) {
        this.players.set(JSON.parse(storedPlayers));
      } else {
        this.setItem(STORAGE_KEYS.PLAYERS, SEED_PLAYERS);
        this.players.set(SEED_PLAYERS);
      }

      // Tournaments
      const storedTournaments = localStorage.getItem(STORAGE_KEYS.TOURNAMENTS);
      if (storedTournaments) {
        this.tournaments.set(JSON.parse(storedTournaments));
      } else {
        this.setItem(STORAGE_KEYS.TOURNAMENTS, SEED_TOURNAMENTS);
        this.tournaments.set(SEED_TOURNAMENTS);
      }

      // Matches
      const storedMatches = localStorage.getItem(STORAGE_KEYS.MATCHES);
      if (storedMatches) {
        this.matches.set(JSON.parse(storedMatches));
      } else {
        this.setItem(STORAGE_KEYS.MATCHES, SEED_MATCHES);
        this.matches.set(SEED_MATCHES);
      }

      // Notifications
      const storedNotifs = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
      if (storedNotifs) {
        this.notifications.set(JSON.parse(storedNotifs));
      } else {
        this.setItem(STORAGE_KEYS.NOTIFICATIONS, SEED_NOTIFICATIONS);
        this.notifications.set(SEED_NOTIFICATIONS);
      }
    } catch (e) {
      console.error('Storage initialization error:', e);
      // Fallback
      this.currentUser.set(SEED_USER);
      this.teams.set(SEED_TEAMS);
      this.players.set(SEED_PLAYERS);
      this.tournaments.set(SEED_TOURNAMENTS);
      this.matches.set(SEED_MATCHES);
      this.notifications.set(SEED_NOTIFICATIONS);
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
      localStorage.removeItem(STORAGE_KEYS.TOKEN);
    }
  }

  saveTeams(teams: Team[]): void {
    this.teams.set(teams);
    this.setItem(STORAGE_KEYS.TEAMS, teams);
  }

  savePlayers(players: Player[]): void {
    this.players.set(players);
    this.setItem(STORAGE_KEYS.PLAYERS, players);
  }

  saveTournaments(tournaments: Tournament[]): void {
    this.tournaments.set(tournaments);
    this.setItem(STORAGE_KEYS.TOURNAMENTS, tournaments);
  }

  saveMatches(matches: Match[]): void {
    this.matches.set(matches);
    this.setItem(STORAGE_KEYS.MATCHES, matches);
  }

  saveNotifications(notifications: AppNotification[]): void {
    this.notifications.set(notifications);
    this.setItem(STORAGE_KEYS.NOTIFICATIONS, notifications);
  }

  resetAllToSeed(): void {
    if (this.isBrowser) {
      localStorage.clear();
    }
    this.saveUser(SEED_USER);
    this.saveTeams(SEED_TEAMS);
    this.savePlayers(SEED_PLAYERS);
    this.saveTournaments(SEED_TOURNAMENTS);
    this.saveMatches(SEED_MATCHES);
    this.saveNotifications(SEED_NOTIFICATIONS);
  }
}

