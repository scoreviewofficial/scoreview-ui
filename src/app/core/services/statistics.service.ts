import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { StorageService } from './storage.service';
import { OverviewDashboardStats, PlayerStatLeader } from '../models/statistics.model';
import { API_ENDPOINTS } from '../constants/api-endpoints';

export interface BackendDashboardDto {
  productCount: number;
  brandCount: number;
  userCount: number;
  roleCount: number;
  dataEnterBarChart?: { name: string; data: number[] }[];
}

export interface PlayerRankingEntryDto {
  rank: number;
  playerId: string;
  playerName: string;
  teamName?: string | null;
  format: string;
  matches: number;
  battingPoints: number;
  bowlingPoints: number;
  fieldingPoints: number;
  totalPoints: number;
  runsScored: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  wicketsTaken: number;
  runsConceded: number;
  catches: number;
  runOuts: number;
  stumpings: number;
  playerOfTheMatchCount: number;
  averagePointsPerMatch: number;
}

export interface TeamRankingEntryDto {
  rank: number;
  teamId: string;
  teamName: string;
  shortName?: string | null;
  logo?: string | null;
  format: string;
  matchesPlayed: number;
  won: number;
  lost: number;
  tied: number;
  noResult: number;
  winPercentage: number;
  rankingPoints: number;
  runsScored: number;
  runsConceded: number;
  wicketsTaken: number;
  formGuide: string;
}

@Injectable({
  providedIn: 'root',
})
export class StatisticsService {
  private readonly http = inject(HttpClient);
  private readonly storage = inject(StorageService);

  getBackendDashboard(): Observable<BackendDashboardDto | null> {
    return this.http
      .get<BackendDashboardDto>(API_ENDPOINTS.DASHBOARD.STATS)
      .pipe(catchError(() => of(null)));
  }

  getPlayerRankings(): Observable<PlayerRankingEntryDto[]> {
    return this.http
      .get<unknown>(API_ENDPOINTS.CRICKET_RANKINGS.PLAYERS)
      .pipe(
        map((res) => {
          if (Array.isArray(res)) return res as PlayerRankingEntryDto[];
          const obj = res as { rankings?: PlayerRankingEntryDto[]; players?: PlayerRankingEntryDto[] };
          return obj?.rankings || obj?.players || [];
        }),
        catchError(() => of([] as PlayerRankingEntryDto[]))
      );
  }

  getTeamRankings(): Observable<TeamRankingEntryDto[]> {
    return this.http
      .get<unknown>(API_ENDPOINTS.CRICKET_RANKINGS.TEAMS)
      .pipe(
        map((res) => {
          if (Array.isArray(res)) return res as TeamRankingEntryDto[];
          const obj = res as { rankings?: TeamRankingEntryDto[]; teams?: TeamRankingEntryDto[] };
          return obj?.rankings || obj?.teams || [];
        }),
        catchError(() => of([] as TeamRankingEntryDto[]))
      );
  }

  getOverviewStats(): Observable<OverviewDashboardStats> {
    const teams = this.storage.teams();
    const players = this.storage.players();
    const tournaments = this.storage.tournaments();
    const matches = this.storage.matches();

    return of({
      totalTeams: teams.length,
      totalPlayers: players.length,
      totalTournaments: tournaments.length,
      totalMatches: matches.length,
      liveMatches: matches.filter((m) => m.status === 'Live' || m.status === 'Innings Break').length,
      upcomingMatches: matches.filter((m) => m.status === 'Upcoming').length,
      completedMatches: matches.filter((m) => m.status === 'Completed').length,
    });
  }

  getTopBatters(limit = 5): Observable<PlayerStatLeader[]> {
    return this.getPlayerRankings().pipe(
      map((rankings) => {
        if (rankings.length > 0) {
          return [...rankings]
            .sort((a, b) => b.runsScored - a.runsScored)
            .slice(0, limit)
            .map((r, idx) => ({
              rank: idx + 1,
              playerId: r.playerId,
              playerName: r.playerName,
              teamName: r.teamName || 'Independent',
              metricLabel: 'Runs',
              metricValue: r.runsScored,
              secondaryLabel: 'Pts',
              secondaryValue: r.totalPoints,
            }));
        }
        return [...this.storage.players()]
          .sort((a, b) => b.battingStats.runs - a.battingStats.runs)
          .slice(0, limit)
          .map((p, idx) => ({
            rank: idx + 1,
            playerId: p.id,
            playerName: p.fullName,
            teamName: p.teamName || 'Independent',
            avatarUrl: p.photoUrl,
            metricLabel: 'Runs',
            metricValue: p.battingStats.runs,
            secondaryLabel: 'Avg',
            secondaryValue: p.battingStats.average,
          }));
      })
    );
  }

  getTopBowlers(limit = 5): Observable<PlayerStatLeader[]> {
    return this.getPlayerRankings().pipe(
      map((rankings) => {
        if (rankings.length > 0) {
          return [...rankings]
            .sort((a, b) => b.wicketsTaken - a.wicketsTaken)
            .slice(0, limit)
            .map((r, idx) => ({
              rank: idx + 1,
              playerId: r.playerId,
              playerName: r.playerName,
              teamName: r.teamName || 'Independent',
              metricLabel: 'Wickets',
              metricValue: r.wicketsTaken,
              secondaryLabel: 'Pts',
              secondaryValue: r.bowlingPoints,
            }));
        }
        return [...this.storage.players()]
          .sort((a, b) => b.bowlingStats.wickets - a.bowlingStats.wickets)
          .slice(0, limit)
          .map((p, idx) => ({
            rank: idx + 1,
            playerId: p.id,
            playerName: p.fullName,
            teamName: p.teamName || 'Independent',
            avatarUrl: p.photoUrl,
            metricLabel: 'Wickets',
            metricValue: p.bowlingStats.wickets,
            secondaryLabel: 'Economy',
            secondaryValue: p.bowlingStats.economy.toFixed(2),
          }));
      })
    );
  }
}
