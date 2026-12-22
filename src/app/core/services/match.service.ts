import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, of, throwError } from 'rxjs';
import { catchError, map, switchMap, tap } from 'rxjs/operators';
import { StorageService } from './storage.service';
import { CricketMastersService } from './cricket-masters.service';
import { Match, MatchStatus } from '../models/match.model';
import { API_ENDPOINTS } from '../constants/api-endpoints';

export interface BackendMatchDto {
  id: string;
  tournamentId: string;
  tournamentName: string;
  tournamentGroupId?: string | null;
  tournamentRoundId?: string | null;
  groundId: string;
  groundName: string;
  teamAId: string;
  teamAName: string;
  teamBId: string;
  teamBName: string;
  matchName: string;
  matchNumber: number;
  matchDate: string;
  startTime?: string | null;
  totalOvers: number;
  matchStatus: string;
  isActive: boolean;
}

export interface BackendScoreboardDto {
  matchId: string;
  tournamentId: string;
  matchName: string;
  matchNumber: number;
  matchDate: string;
  startTime?: string | null;
  totalOvers: number;
  matchStatus: string;
  teamAId: string;
  teamAName: string;
  teamBId: string;
  teamBName: string;
  tossSummary?: string | null;
  resultSummary?: string | null;
  currentInningsNumber: number;
  battingTeamId?: string | null;
  battingTeamName?: string | null;
  bowlingTeamId?: string | null;
  bowlingTeamName?: string | null;
  totalRuns: number;
  totalWickets: number;
  currentOvers: number;
  currentRunRate: number;
  targetRuns?: number | null;
  requiredRuns?: number | null;
  remainingBalls?: number | null;
  requiredRunRate: number;
  extrasTotal: number;
  lastBallSummary?: string | null;
  recentBalls: string[];
  innings: {
    inningsNumber?: number;
    battingTeamId?: string;
    battingTeamName?: string;
    bowlingTeamId?: string;
    bowlingTeamName?: string;
    totalRuns?: number;
    totalWickets?: number;
    totalOvers?: number;
    isCompleted?: boolean;
  }[];
  latestCommentary: string[];
}

export interface BackendPlayingXIDto {
  id: string;
  matchId: string;
  teamId: string;
  teamName: string;
  playerId: string;
  playerName: string;
  battingOrder: number;
  isCaptain: boolean;
  isWicketKeeper: boolean;
  isSubstitute: boolean;
}

interface PagedResponse<T> {
  data: T[];
  currentPage: number;
  totalPages: number;
  totalCount: number;
  pageSize: number;
}

@Injectable({
  providedIn: 'root',
})
export class MatchService {
  private readonly http = inject(HttpClient);
  private readonly storage = inject(StorageService);
  private readonly masters = inject(CricketMastersService);

  readonly matches = this.storage.matches;

  private normalizeStatus(raw?: string): MatchStatus {
    const s = (raw || '').toLowerCase();
    if (s.includes('live') || s.includes('progress')) return 'Live';
    if (s.includes('break')) return 'Innings Break';
    if (s.includes('complete') || s.includes('finish') || s.includes('end')) return 'Completed';
    if (s.includes('abandon') || s.includes('cancel')) return 'Abandoned';
    return 'Upcoming';
  }

  private shortOf(name?: string): string {
    const clean = (name || '').trim();
    if (!clean) return 'TM';
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length === 1) {
      return parts[0].toUpperCase().slice(0, 4);
    }
    return parts
      .map((w) => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 4);
  }

  private splitMatchNameTeams(matchName?: string): [string, string] {
    const clean = (matchName || '').trim();
    if (!clean) return ['', ''];
    const parts = clean.split(/\s+vs\.?\s+/i);
    if (parts.length >= 2) {
      return [parts[0].trim(), parts[1].trim()];
    }
    return ['', ''];
  }

  private mapMatch(dto: BackendMatchDto, scoreboard?: BackendScoreboardDto | null): Match {
    const teams = this.storage.teams();
    const tournaments = this.storage.tournaments();
    const grounds = this.masters.grounds();

    const teamARecord = teams.find((t) => t.id === dto.teamAId);
    const teamBRecord = teams.find((t) => t.id === dto.teamBId);
    const tournamentRecord = tournaments.find((t) => t.id === dto.tournamentId);
    const groundRecord = grounds.find((g) => g.id === dto.groundId);

    const [parsedTeamA, parsedTeamB] = this.splitMatchNameTeams(dto.matchName);

    const teamAName =
      dto.teamAName?.trim() ||
      scoreboard?.teamAName?.trim() ||
      teamARecord?.name?.trim() ||
      parsedTeamA ||
      'Team A';
    const teamBName =
      dto.teamBName?.trim() ||
      scoreboard?.teamBName?.trim() ||
      teamBRecord?.name?.trim() ||
      parsedTeamB ||
      'Team B';

    const teamAShort = teamARecord?.shortName?.trim() || this.shortOf(teamAName);
    const teamBShort = teamBRecord?.shortName?.trim() || this.shortOf(teamBName);

    const tournamentName =
      dto.tournamentName?.trim() ||
      tournamentRecord?.name?.trim() ||
      undefined;
    const groundName =
      dto.groundName?.trim() ||
      groundRecord?.name?.trim() ||
      '';

    const inningsData: [Match['innings'][0], Match['innings'][1]] =
      scoreboard?.innings && scoreboard.innings.length >= 2
        ? [
          {
            inningsNumber: 1,
            battingTeamId: scoreboard.innings[0].battingTeamId || dto.teamAId,
            battingTeamName: scoreboard.innings[0].battingTeamName || teamAName,
            bowlingTeamId: scoreboard.innings[0].bowlingTeamId || dto.teamBId,
            bowlingTeamName: scoreboard.innings[0].bowlingTeamName || teamBName,
            totalRuns: scoreboard.innings[0].totalRuns || 0,
            wickets: scoreboard.innings[0].totalWickets || 0,
            overs: scoreboard.innings[0].totalOvers || 0,
            legalBalls:
              Math.floor(scoreboard.innings[0].totalOvers || 0) * 6 +
              Math.round(((scoreboard.innings[0].totalOvers || 0) % 1) * 10),
            extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalty: 0, total: 0 },
            isCompleted: !!scoreboard.innings[0].isCompleted,
            battingScores: [],
            bowlingScores: [],
            fallOfWickets: [],
            ballEvents: [],
          },
          {
            inningsNumber: 2,
            battingTeamId: scoreboard.innings[1].battingTeamId || dto.teamBId,
            battingTeamName: scoreboard.innings[1].battingTeamName || teamBName,
            bowlingTeamId: scoreboard.innings[1].bowlingTeamId || dto.teamAId,
            bowlingTeamName: scoreboard.innings[1].bowlingTeamName || teamAName,
            totalRuns: scoreboard.innings[1].totalRuns || 0,
            wickets: scoreboard.innings[1].totalWickets || 0,
            overs: scoreboard.innings[1].totalOvers || 0,
            legalBalls:
              Math.floor(scoreboard.innings[1].totalOvers || 0) * 6 +
              Math.round(((scoreboard.innings[1].totalOvers || 0) % 1) * 10),
            extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalty: 0, total: 0 },
            isCompleted: !!scoreboard.innings[1].isCompleted,
            battingScores: [],
            bowlingScores: [],
            fallOfWickets: [],
            ballEvents: [],
          },
        ]
        : [
          {
            inningsNumber: 1,
            battingTeamId: dto.teamAId,
            battingTeamName: teamAName,
            bowlingTeamId: dto.teamBId,
            bowlingTeamName: teamBName,
            totalRuns: 0,
            wickets: 0,
            overs: 0,
            legalBalls: 0,
            extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalty: 0, total: 0 },
            isCompleted: false,
            battingScores: [],
            bowlingScores: [],
            fallOfWickets: [],
            ballEvents: [],
          },
          {
            inningsNumber: 2,
            battingTeamId: dto.teamBId,
            battingTeamName: teamBName,
            bowlingTeamId: dto.teamAId,
            bowlingTeamName: teamAName,
            totalRuns: 0,
            wickets: 0,
            overs: 0,
            legalBalls: 0,
            extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalty: 0, total: 0 },
            isCompleted: false,
            battingScores: [],
            bowlingScores: [],
            fallOfWickets: [],
            ballEvents: [],
          },
        ];

    return {
      id: dto.id,
      title: dto.matchName || `${teamAName} vs ${teamBName}`,
      tournamentId: dto.tournamentId,
      tournamentName,
      teamAId: dto.teamAId,
      teamAName,
      teamAShortName: teamAShort,
      teamALogoUrl: teamARecord?.logoUrl,
      teamBId: dto.teamBId,
      teamBName,
      teamBShortName: teamBShort,
      teamBLogoUrl: teamBRecord?.logoUrl,
      status: this.normalizeStatus(scoreboard?.matchStatus || dto.matchStatus),
      scheduledDate: dto.matchDate ? dto.matchDate.split('T')[0] : new Date().toISOString().split('T')[0],
      scheduledTime: dto.startTime || '09:00',
      venue: groundName || 'Cricket Ground',
      groundName,
      format: dto.totalOvers <= 10 ? 'T10' : dto.totalOvers <= 20 ? 'T20' : dto.totalOvers <= 50 ? 'T50' : 'Custom',
      totalOvers: dto.totalOvers || 20,
      maxOversPerBowler: Math.max(1, Math.ceil((dto.totalOvers || 20) / 5)),
      ballType: 'Leather',
      pitchType: 'Turf',
      officials: { scorer: 'Official Scorer' },
      playingXI: { teamA: [], teamB: [] },
      currentInningsNumber: (scoreboard?.currentInningsNumber || 1) as 1 | 2,
      innings: inningsData,
      result: scoreboard?.resultSummary
        ? { summary: scoreboard.resultSummary }
        : undefined,
      createdAt: dto.matchDate || new Date().toISOString(),
    };
  }

  getMatches(filter?: {
    tournamentId?: string;
    teamId?: string;
    status?: MatchStatus;
    search?: string;
  }): Observable<Match[]> {
    return this.http
      .post<PagedResponse<BackendMatchDto>>(API_ENDPOINTS.MATCHES.SEARCH, {
        pageNumber: 1,
        pageSize: 100,
        keyword: filter?.search || undefined,
      })
      .pipe(
        map((res) => {
          let result = (res.data || []).map((dto) => this.mapMatch(dto));
          if (filter?.search) {
            const s = filter.search.toLowerCase();
            result = result.filter(
              (m) =>
                m.title.toLowerCase().includes(s) ||
                m.teamAName.toLowerCase().includes(s) ||
                m.teamBName.toLowerCase().includes(s) ||
                m.venue.toLowerCase().includes(s)
            );
          }
          if (filter?.tournamentId) {
            result = result.filter((m) => m.tournamentId === filter.tournamentId);
          }
          if (filter?.teamId) {
            result = result.filter((m) => m.teamAId === filter.teamId || m.teamBId === filter.teamId);
          }
          if (filter?.status) {
            result = result.filter((m) => m.status === filter.status);
          }
          return result;
        }),
        tap((list) => this.storage.saveMatches(list))
      );
  }

  getMatchById(id: string): Observable<Match | undefined> {
    return forkJoin({
      dto: this.http.get<BackendMatchDto>(API_ENDPOINTS.MATCHES.BY_ID(id)),
      scoreboard: this.http
        .get<BackendScoreboardDto>(API_ENDPOINTS.LIVE_SCORE.SCOREBOARD(id))
        .pipe(catchError(() => of(null))),
      xiRes: this.http
        .post<PagedResponse<BackendPlayingXIDto>>(API_ENDPOINTS.MATCH_PLAYING_XI.SEARCH, {
          pageNumber: 1,
          pageSize: 50,
          matchId: id,
        })
        .pipe(
          catchError(() =>
            of({ data: [] as BackendPlayingXIDto[], currentPage: 1, totalPages: 0, totalCount: 0, pageSize: 50 })
          )
        ),
    }).pipe(
      map(({ dto, scoreboard, xiRes }) => {
        if (!dto) return undefined;
        const match = this.mapMatch(dto, scoreboard);
        const xi = xiRes.data || [];
        match.playingXI = {
          teamA: xi.filter((x) => x.teamId === dto.teamAId).map((x) => x.playerId),
          teamB: xi.filter((x) => x.teamId === dto.teamBId).map((x) => x.playerId),
          teamACaptainId: xi.find((x) => x.teamId === dto.teamAId && x.isCaptain)?.playerId,
          teamBCaptainId: xi.find((x) => x.teamId === dto.teamBId && x.isCaptain)?.playerId,
          teamAKeeperId: xi.find((x) => x.teamId === dto.teamAId && x.isWicketKeeper)?.playerId,
          teamBKeeperId: xi.find((x) => x.teamId === dto.teamBId && x.isWicketKeeper)?.playerId,
        };
        return match;
      }),
      catchError(() => of(this.matches().find((m) => m.id === id)))
    );
  }

  getScoreboard(matchId: string): Observable<BackendScoreboardDto | null> {
    return this.http
      .get<BackendScoreboardDto>(API_ENDPOINTS.LIVE_SCORE.SCOREBOARD(matchId))
      .pipe(catchError(() => of(null)));
  }

  getScorecard(matchId: string): Observable<unknown> {
    return this.http
      .get(API_ENDPOINTS.LIVE_SCORE.SCORECARD(matchId))
      .pipe(catchError(() => of(null)));
  }

  createMatch(payload: Partial<Match> & { groundId?: string }): Observable<Match> {
    const defaultGuid = '00000000-0000-0000-0000-000000000000';
    const groundId = payload.groundId || this.masters.grounds()[0]?.id || defaultGuid;
    const req = {
      tournamentId: payload.tournamentId || defaultGuid,
      tournamentGroupId: null,
      tournamentRoundId: null,
      groundId,
      teamAId: payload.teamAId || defaultGuid,
      teamBId: payload.teamBId || defaultGuid,
      matchName: payload.title || 'Match',
      matchNumber: this.matches().length + 1,
      matchDate: payload.scheduledDate
        ? new Date(payload.scheduledDate).toISOString()
        : new Date().toISOString(),
      startTime: payload.scheduledTime || '09:00',
      totalOvers: payload.totalOvers || 20,
    };

    return this.http.post(API_ENDPOINTS.MATCHES.BASE, req, { responseType: 'text' }).pipe(
      map((idText) => idText.replace(/"/g, '').trim()),
      switchMap((id) => this.getMatchById(id)),
      map((m) => {
        if (!m) throw new Error('Failed to load created match');
        return m;
      }),
      tap((m) => {
        this.storage.saveMatches([m, ...this.matches().filter((x) => x.id !== m.id)]);
      })
    );
  }

  updateMatch(id: string, updates: Partial<Match>): Observable<Match> {
    return this.http.get<BackendMatchDto>(API_ENDPOINTS.MATCHES.BY_ID(id)).pipe(
      switchMap((existing) => {
        const req = {
          id,
          tournamentId: updates.tournamentId ?? existing.tournamentId,
          tournamentGroupId: existing.tournamentGroupId ?? null,
          tournamentRoundId: existing.tournamentRoundId ?? null,
          groundId: existing.groundId,
          teamAId: updates.teamAId ?? existing.teamAId,
          teamBId: updates.teamBId ?? existing.teamBId,
          matchName: updates.title ?? existing.matchName,
          matchNumber: existing.matchNumber,
          matchDate: updates.scheduledDate
            ? new Date(updates.scheduledDate).toISOString()
            : existing.matchDate,
          startTime: updates.scheduledTime ?? existing.startTime,
          totalOvers: updates.totalOvers ?? existing.totalOvers,
          matchStatus: updates.status ?? existing.matchStatus,
        };
        return this.http.put(API_ENDPOINTS.MATCHES.BY_ID(id), req, { responseType: 'text' });
      }),
      switchMap(() => this.getMatchById(id)),
      map((m) => {
        if (!m) throw new Error('Match not found');
        return m;
      }),
      tap((updated) => {
        this.storage.saveMatches(this.matches().map((m) => (m.id === id ? updated : m)));
      })
    );
  }

  deleteMatch(id: string): Observable<boolean> {
    return this.http.delete(API_ENDPOINTS.MATCHES.BY_ID(id), { responseType: 'text' }).pipe(
      map(() => true),
      tap(() => {
        this.storage.saveMatches(this.matches().filter((m) => m.id !== id));
      })
    );
  }

  // --- Match Operations ---
  recordToss(payload: {
    matchId: string;
    tossWinnerTeamId: string;
    tossDecision: string;
    battingFirstTeamId?: string;
    bowlingFirstTeamId?: string;
  }): Observable<string> {
    return this.http.post(API_ENDPOINTS.MATCH_TOSS.BASE, payload, { responseType: 'text' });
  }

  addPlayingXI(payload: {
    matchId: string;
    teamId: string;
    playerId: string;
    battingOrder: number;
    isCaptain: boolean;
    isWicketKeeper: boolean;
    isSubstitute?: boolean;
  }): Observable<string> {
    return this.http.post(
      API_ENDPOINTS.MATCH_PLAYING_XI.BASE,
      { ...payload, isSubstitute: !!payload.isSubstitute },
      { responseType: 'text' }
    );
  }

  startInnings(payload: {
    matchId: string;
    inningsNumber: number;
    battingTeamId: string;
    bowlingTeamId: string;
  }): Observable<string> {
    return this.http.post(
      API_ENDPOINTS.MATCH_INNINGS.BASE,
      { ...payload, totalRuns: 0, totalWickets: 0, totalOvers: 0, isCompleted: false },
      { responseType: 'text' }
    );
  }
}
