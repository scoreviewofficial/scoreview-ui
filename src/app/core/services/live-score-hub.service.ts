import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import * as signalR from '@microsoft/signalr';
import { API_BASE_URL } from '../constants/api-endpoints';
import { TokenService } from './token.service';
import { BackendScoreboardDto } from './match.service';

export interface ScoreUpdatedPayload {
  matchId: string;
  scoreboard?: BackendScoreboardDto | null;
  timestamp?: string;
}

export interface BackendScorecardBattingDto {
  playerId: string;
  playerName: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  isOut: boolean;
  dismissalText?: string | null;
}

export interface BackendScorecardBowlingDto {
  playerId: string;
  playerName: string;
  overs: number;
  maidens: number;
  runs: number;
  wickets: number;
  economy: number;
  wides: number;
  noBalls: number;
}

export interface BackendScorecardFallOfWicketDto {
  wicketNumber?: number;
  score?: number;
  runs?: number;
  overs?: number | string;
  playerId?: string;
  playerName?: string;
  playerOutName?: string;
}

export interface BackendInningsScorecardDto {
  inningsNumber: number;
  battingTeamId: string;
  battingTeamName: string;
  bowlingTeamId: string;
  bowlingTeamName: string;
  totalRuns: number;
  totalWickets: number;
  totalOvers: number;
  runRate?: number;
  isCompleted: boolean;
  extras: number;
  wides: number;
  noBalls: number;
  byes: number;
  legByes: number;
  battingCard?: BackendScorecardBattingDto[];
  bowlingCard?: BackendScorecardBowlingDto[];
  fallOfWickets?: BackendScorecardFallOfWicketDto[];
}

export interface BackendMatchScorecardDto {
  matchId: string;
  tournamentId?: string;
  matchName?: string;
  matchNumber?: number;
  matchDate?: string;
  startTime?: string;
  totalOvers?: number;
  matchStatus?: string;
  teamAName?: string;
  teamBName?: string;
  tossSummary?: string | null;
  resultSummary?: string | null;
  inningsScorecards?: BackendInningsScorecardDto[];
}

@Injectable({
  providedIn: 'root',
})
export class LiveScoreHubService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly tokenService = inject(TokenService);

  private connection: signalR.HubConnection | null = null;
  private activeMatchId: string | null = null;

  readonly connectionState = signal<'connected' | 'reconnecting' | 'disconnected'>('disconnected');

  async joinMatch(
    matchId: string,
    onScoreUpdated: (payload: ScoreUpdatedPayload) => void
  ): Promise<void> {
    if (!isPlatformBrowser(this.platformId) || !matchId) return;

    // Clean up any previous match connection before starting a new one
    if (this.connection) {
      await this.leaveMatch(this.activeMatchId || matchId);
    }

    this.activeMatchId = matchId;

    const hubUrl = `${API_BASE_URL}/hubs/livescore`;
    const conn = new signalR.HubConnectionBuilder()
      .withUrl(hubUrl, {
        accessTokenFactory: () => this.tokenService.getAccessToken() || '',
      })
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Warning)
      .build();

    conn.on('ScoreUpdated', (payload: ScoreUpdatedPayload) => {
      if (payload && payload.matchId === matchId) {
        onScoreUpdated(payload);
      }
    });

    conn.onreconnecting(() => {
      this.connectionState.set('reconnecting');
    });

    conn.onreconnected(async () => {
      this.connectionState.set('connected');
      try {
        await conn.invoke('JoinMatchGroup', matchId);
      } catch (err) {
        console.warn('SignalR JoinMatchGroup failed after reconnect:', err);
      }
    });

    conn.onclose(() => {
      this.connectionState.set('disconnected');
    });

    this.connection = conn;

    try {
      await conn.start();
      this.connectionState.set('connected');
      await conn.invoke('JoinMatchGroup', matchId);
    } catch (err) {
      this.connectionState.set('disconnected');
      console.warn('SignalR connection failed; polling fallback active:', err);
    }
  }

  async leaveMatch(matchId?: string): Promise<void> {
    const conn = this.connection;
    const targetMatchId = matchId || this.activeMatchId;
    this.connection = null;
    this.activeMatchId = null;

    if (!conn) {
      this.connectionState.set('disconnected');
      return;
    }

    try {
      if (targetMatchId && conn.state === signalR.HubConnectionState.Connected) {
        await conn.invoke('LeaveMatchGroup', targetMatchId);
      }
    } catch {
      // Ignore errors when leaving a closing/disconnected hub
    }

    try {
      await conn.stop();
    } catch {
      // Ignore stop errors
    } finally {
      this.connectionState.set('disconnected');
    }
  }
}
