import { Injectable, inject } from '@angular/core';
import { StorageService } from './storage.service';
import { Player, PlayerRole, BattingStyle, BowlingStyle } from '../models/player.model';
import { Observable, of } from 'rxjs';
import { delay, map } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class PlayerService {
  private readonly storage = inject(StorageService);

  readonly players = this.storage.players;

  getPlayers(filter?: {
    search?: string;
    teamId?: string;
    role?: PlayerRole;
    battingStyle?: BattingStyle;
    bowlingStyle?: BowlingStyle;
    city?: string;
  }): Observable<Player[]> {
    return of(this.players()).pipe(
      delay(150),
      map((allPlayers) => {
        let result = [...allPlayers];
        if (filter?.search) {
          const s = filter.search.toLowerCase();
          result = result.filter(
            (p) =>
              p.fullName.toLowerCase().includes(s) ||
              (p.teamName && p.teamName.toLowerCase().includes(s)) ||
              p.city.toLowerCase().includes(s)
          );
        }
        if (filter?.teamId) {
          result = result.filter((p) => p.teamId === filter.teamId);
        }
        if (filter?.role) {
          result = result.filter((p) => p.role === filter.role);
        }
        if (filter?.battingStyle) {
          result = result.filter((p) => p.battingStyle === filter.battingStyle);
        }
        if (filter?.bowlingStyle) {
          result = result.filter((p) => p.bowlingStyle === filter.bowlingStyle);
        }
        if (filter?.city) {
          result = result.filter((p) => p.city.toLowerCase() === filter.city!.toLowerCase());
        }
        return result;
      })
    );
  }

  getPlayerById(id: string): Observable<Player | undefined> {
    return of(this.players().find((p) => p.id === id)).pipe(delay(100));
  }

  getPlayersByTeamId(teamId: string): Observable<Player[]> {
    return of(this.players().filter((p) => p.teamId === teamId)).pipe(delay(100));
  }

  createPlayer(payload: Partial<Player>): Observable<Player> {
    const all = this.players();
    const newPlayer: Player = {
      id: 'ply_' + Date.now(),
      fullName: payload.fullName || 'New Player',
      photoUrl: payload.photoUrl || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
      dateOfBirth: payload.dateOfBirth,
      gender: payload.gender || 'Male',
      city: payload.city || 'Mumbai',
      state: payload.state || '',
      country: payload.country || 'India',
      role: payload.role || 'All-rounder',
      battingStyle: payload.battingStyle || 'Right-handed',
      bowlingStyle: payload.bowlingStyle || 'Right-arm medium',
      jerseyNumber: payload.jerseyNumber || Math.floor(Math.random() * 99) + 1,
      experienceLevel: payload.experienceLevel || 'Club',
      teamId: payload.teamId,
      teamName: payload.teamName,
      isCaptain: !!payload.isCaptain,
      isViceCaptain: !!payload.isViceCaptain,
      isWicketKeeper: !!payload.isWicketKeeper,
      battingStats: payload.battingStats || {
        matches: 0,
        innings: 0,
        runs: 0,
        highestScore: 0,
        average: 0,
        strikeRate: 0,
        fifties: 0,
        hundreds: 0,
        fours: 0,
        sixes: 0,
        notOuts: 0,
        ballsFaced: 0
      },
      bowlingStats: payload.bowlingStats || {
        matches: 0,
        overs: 0,
        maidens: 0,
        wickets: 0,
        runsConceded: 0,
        economy: 0,
        average: 0,
        bestBowling: '0/0',
        fiveWicketHauls: 0
      },
      fieldingStats: payload.fieldingStats || {
        catches: 0,
        runOuts: 0,
        stumpings: 0
      },
      createdAt: new Date().toISOString()
    };

    const updated = [newPlayer, ...all];
    this.storage.savePlayers(updated);

    // If player has teamId, update team's playerIds
    if (newPlayer.teamId) {
      const teams = this.storage.teams();
      const team = teams.find((t) => t.id === newPlayer.teamId);
      if (team && !team.playerIds.includes(newPlayer.id)) {
        const updatedTeams = teams.map((t) =>
          t.id === newPlayer.teamId ? { ...t, playerIds: [...t.playerIds, newPlayer.id] } : t
        );
        this.storage.saveTeams(updatedTeams);
      }
    }

    return of(newPlayer).pipe(delay(200));
  }

  updatePlayer(id: string, updates: Partial<Player>): Observable<Player> {
    const all = this.players();
    const index = all.findIndex((p) => p.id === id);
    if (index === -1) throw new Error('Player not found');

    const updatedPlayer: Player = {
      ...all[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };

    const updatedList = [...all];
    updatedList[index] = updatedPlayer;
    this.storage.savePlayers(updatedList);
    return of(updatedPlayer).pipe(delay(200));
  }

  deletePlayer(id: string): Observable<boolean> {
    const all = this.players();
    const updated = all.filter((p) => p.id !== id);
    this.storage.savePlayers(updated);
    return of(true).pipe(delay(150));
  }
}

