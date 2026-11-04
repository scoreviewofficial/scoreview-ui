import { Injectable, inject } from '@angular/core';
import { StorageService } from './storage.service';
import { OverviewDashboardStats, PlayerStatLeader } from '../models/statistics.model';
import { Observable, of } from 'rxjs';
import { delay, map } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class StatisticsService {
  private readonly storage = inject(StorageService);

  getOverviewStats(): Observable<OverviewDashboardStats> {
    const teams = this.storage.teams();
    const players = this.storage.players();
    const tournaments = this.storage.tournaments();
    const matches = this.storage.matches();

    const stats: OverviewDashboardStats = {
      totalTeams: teams.length,
      totalPlayers: players.length,
      totalTournaments: tournaments.length,
      totalMatches: matches.length,
      liveMatches: matches.filter((m) => m.status === 'Live' || m.status === 'Innings Break').length,
      upcomingMatches: matches.filter((m) => m.status === 'Upcoming').length,
      completedMatches: matches.filter((m) => m.status === 'Completed').length
    };

    return of(stats).pipe(delay(100));
  }

  getTopBatters(limit: number = 5): Observable<PlayerStatLeader[]> {
    return of(this.storage.players()).pipe(
      delay(100),
      map((players) => {
        return [...players]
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
            secondaryValue: p.battingStats.average
          }));
      })
    );
  }

  getTopBowlers(limit: number = 5): Observable<PlayerStatLeader[]> {
    return of(this.storage.players()).pipe(
      delay(100),
      map((players) => {
        return [...players]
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
            secondaryValue: p.bowlingStats.economy.toFixed(2)
          }));
      })
    );
  }
}

