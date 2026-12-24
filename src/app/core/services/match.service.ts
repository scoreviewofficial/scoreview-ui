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

export interface BackendLivePlayerStatsDto {
  id?: string;
  matchId?: string;
  tournamentId?: string;
  teamId?: string;
  playerId: string;
  playerName: string;
  runsScored: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  isOut: boolean;
  dismissalType?: string | null;
  dismissedByBowlerId?: string | null;
  oversBowled: number;
  legalBallsBowled: number;
  maidenOvers: number;
  runsConceded: number;
  wicketsTaken: number;
  economyRate: number;
  wides: number;
  noBalls: number;
  catches?: number;
  runOuts?: number;
  stumpings?: number;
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
  striker?: BackendLivePlayerStatsDto | null;
  nonStriker?: BackendLivePlayerStatsDto | null;
  currentBowler?: BackendLivePlayerStatsDto | null;
  innings: {
    inningsNumber?: number;
    battingTeamId?: string;
    battingTeamName?: string;
    bowlingTeamId?: string;
    bowlingTeamName?: string;
    totalRuns?: number;
    totalWickets?: number;
    totalOvers?: number;
    extras?: number;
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

        const mappedMatch: Match = {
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
          status: (() => {
            const backendStatus = this.normalizeStatus(scoreboard?.matchStatus || dto.matchStatus);
            const cached = this.storage.matches().find((x) => x.id === dto.id);
            if (backendStatus === 'Upcoming' && cached && cached.status !== 'Upcoming') {
              return cached.status;
            }
            return backendStatus;
          })(),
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
          currentInningsNumber: (() => {
            const cached = this.storage.matches().find((x) => x.id === dto.id);
            return (scoreboard?.currentInningsNumber || cached?.currentInningsNumber || 1) as 1 | 2;
          })(),
          innings: (() => {
            const cached = this.storage.matches().find((x) => x.id === dto.id);
            const activeInnIdx = ((scoreboard?.currentInningsNumber || cached?.currentInningsNumber || 1) - 1) as 0 | 1;
            const backendHasBalls =
              (scoreboard?.totalRuns || 0) > 0 ||
              (scoreboard?.currentOvers || 0) > 0 ||
              (scoreboard?.innings?.[0]?.totalRuns || 0) > 0 ||
              (scoreboard?.innings?.[0]?.totalOvers || 0) > 0 ||
              (scoreboard?.innings?.[1]?.totalRuns || 0) > 0;
            const cachedHasBalls =
              !!cached && (cached.innings[0].ballEvents.length > 0 || cached.innings[1].ballEvents.length > 0);

            const baseInnings: [Match['innings'][0], Match['innings'][1]] =
              !backendHasBalls && cachedHasBalls && cached
                ? [cached.innings[0], cached.innings[1]]
                : [
                    {
                      ...inningsData[0],
                      extras: cached?.innings[0].extras || inningsData[0].extras,
                      battingScores: cached?.innings[0].battingScores || [],
                      bowlingScores: cached?.innings[0].bowlingScores || [],
                      fallOfWickets: cached?.innings[0].fallOfWickets || [],
                      ballEvents: cached?.innings[0].ballEvents || [],
                    },
                    {
                      ...inningsData[1],
                      extras: cached?.innings[1].extras || inningsData[1].extras,
                      battingScores: cached?.innings[1].battingScores || [],
                      bowlingScores: cached?.innings[1].bowlingScores || [],
                      fallOfWickets: cached?.innings[1].fallOfWickets || [],
                      ballEvents: cached?.innings[1].ballEvents || [],
                      target: inningsData[1].target ?? scoreboard?.targetRuns ?? cached?.innings[1].target,
                    },
                  ];

            // Overlay authoritative live scoreboard totals & current players onto the active innings
            if (scoreboard) {
              const inn = { ...baseInnings[activeInnIdx] };
              const innOvers = scoreboard.currentOvers ?? inn.overs;
              const innBalls =
                Math.floor(innOvers) * 6 + Math.round((innOvers % 1) * 10);

              inn.battingTeamId = scoreboard.battingTeamId || inn.battingTeamId;
              inn.battingTeamName = scoreboard.battingTeamName || inn.battingTeamName;
              inn.bowlingTeamId = scoreboard.bowlingTeamId || inn.bowlingTeamId;
              inn.bowlingTeamName = scoreboard.bowlingTeamName || inn.bowlingTeamName;
              if (backendHasBalls) {
                inn.totalRuns = scoreboard.totalRuns ?? inn.totalRuns;
                inn.wickets = scoreboard.totalWickets ?? inn.wickets;
                inn.overs = innOvers;
                inn.legalBalls = innBalls;
                inn.extras = {
                  ...inn.extras,
                  total: scoreboard.extrasTotal ?? inn.extras.total,
                };
              }
              if (scoreboard.targetRuns != null) {
                inn.target = scoreboard.targetRuns;
              }

              // Merge live striker / nonStriker stats
              const battingList = inn.battingScores.map((b) => ({ ...b, isStriker: false }));
              const upsertBatter = (p: BackendLivePlayerStatsDto | null | undefined, isStriker: boolean) => {
                if (!p?.playerId) return;
                const mapped = {
                  playerId: p.playerId,
                  playerName: p.playerName || 'Batter',
                  runs: p.runsScored || 0,
                  balls: p.ballsFaced || 0,
                  fours: p.fours || 0,
                  sixes: p.sixes || 0,
                  strikeRate: p.strikeRate || 0,
                  isOut: !!p.isOut,
                  isCurrentlyBatting: !p.isOut,
                  isStriker,
                  dismissal: p.dismissalType || undefined,
                  order: battingList.length + 1,
                };
                const existingIdx = battingList.findIndex((b) => b.playerId === p.playerId);
                if (existingIdx >= 0) {
                  battingList[existingIdx] = { ...battingList[existingIdx], ...mapped, order: battingList[existingIdx].order };
                } else {
                  battingList.push(mapped);
                }
              };
              upsertBatter(scoreboard.striker, true);
              upsertBatter(scoreboard.nonStriker, false);
              inn.battingScores = battingList;

              // Merge live currentBowler stats
              const bowlingList = [...inn.bowlingScores];
              if (scoreboard.currentBowler?.playerId) {
                const bo = scoreboard.currentBowler;
                const mappedBowler = {
                  playerId: bo.playerId,
                  playerName: bo.playerName || 'Bowler',
                  overs: bo.oversBowled || 0,
                  balls: bo.legalBallsBowled || 0,
                  maidens: bo.maidenOvers || 0,
                  runs: bo.runsConceded || 0,
                  wickets: bo.wicketsTaken || 0,
                  economy: bo.economyRate || 0,
                  wides: bo.wides || 0,
                  noBalls: bo.noBalls || 0,
                  dots: 0,
                  isCurrentlyBowling: true,
                };
                const boIdx = bowlingList.findIndex((b) => b.playerId === bo.playerId);
                if (boIdx >= 0) {
                  bowlingList[boIdx] = { ...bowlingList[boIdx], ...mappedBowler };
                } else {
                  bowlingList.push(mappedBowler);
                }
                bowlingList.forEach((b) => (b.isCurrentlyBowling = b.playerId === bo.playerId));
              }
              inn.bowlingScores = bowlingList;

              // Populate recentBalls for the "This Over" display when local ballEvents are empty
              if (inn.ballEvents.length === 0 && Array.isArray(scoreboard.recentBalls) && scoreboard.recentBalls.length > 0) {
                const currentOverNum = Math.floor(inn.legalBalls / 6);
                inn.ballEvents = scoreboard.recentBalls.slice(-6).map((label, idx) => ({
                  id: `sb_${dto.id}_${idx}`,
                  matchId: dto.id,
                  inningsNumber: (activeInnIdx + 1) as 1 | 2,
                  overNumber: currentOverNum,
                  ballInOver: idx + 1,
                  strikerId: scoreboard.striker?.playerId || '',
                  strikerName: scoreboard.striker?.playerName || '',
                  nonStrikerId: scoreboard.nonStriker?.playerId || '',
                  nonStrikerName: scoreboard.nonStriker?.playerName || '',
                  bowlerId: scoreboard.currentBowler?.playerId || '',
                  bowlerName: scoreboard.currentBowler?.playerName || '',
                  runsBat: Number(label) || 0,
                  runsExtra: 0,
                  extraType: 'none' as const,
                  isLegalBall: !String(label).toLowerCase().includes('w') && !String(label).toLowerCase().includes('nb'),
                  isBoundaryFour: label === '4',
                  isBoundarySix: label === '6',
                  isWicket: String(label).toUpperCase() === 'W',
                  commentary: scoreboard.latestCommentary?.[idx] || `${label}`,
                  displayBall: String(label),
                  timestamp: new Date().toISOString(),
                })).reverse();
              }

              baseInnings[activeInnIdx] = inn;
            }

            return baseInnings;
          })(),
          toss: this.storage.matches().find((x) => x.id === dto.id)?.toss,
          currentStrikerId:
            scoreboard?.striker?.playerId ||
            this.storage.matches().find((x) => x.id === dto.id)?.currentStrikerId,
          currentNonStrikerId:
            scoreboard?.nonStriker?.playerId ||
            this.storage.matches().find((x) => x.id === dto.id)?.currentNonStrikerId,
          currentBowlerId:
            scoreboard?.currentBowler?.playerId ||
            this.storage.matches().find((x) => x.id === dto.id)?.currentBowlerId,
          result: scoreboard?.resultSummary
            ? { summary: scoreboard.resultSummary }
            : this.storage.matches().find((x) => x.id === dto.id)?.result,
          createdAt: dto.matchDate || new Date().toISOString(),
        };

        return this.deriveEffectiveMatch(mappedMatch);
  }

  private deriveEffectiveMatch(match: Match): Match {
    if (match.status === 'Abandoned' || match.status === 'Completed') {
      return match;
    }

    const inn1 = match.innings[0];
    const inn2 = match.innings[1];
    const inn2Started =
      match.currentInningsNumber === 2 ||
      inn2.totalRuns > 0 ||
      inn2.wickets > 0 ||
      inn2.legalBalls > 0 ||
      inn2.ballEvents.length > 0;

    if (!inn2Started || inn1.totalRuns <= 0) {
      return match;
    }

    const target = inn2.target || inn1.totalRuns + 1;
    const maxBalls = (match.totalOvers || 20) * 6;
    const targetReached = inn2.totalRuns >= target;
    const inn2Finished = inn2.wickets >= 10 || inn2.legalBalls >= maxBalls;

    if (!targetReached && !inn2Finished) {
      return match;
    }

    const updatedInn2 = { ...inn2, isCompleted: true, target };
    let result = match.result;
    if (!result?.margin) {
      if (targetReached) {
        const wktsLeft = Math.max(0, 10 - inn2.wickets);
        result = {
          winnerId: inn2.battingTeamId,
          winnerName: inn2.battingTeamName,
          margin: `${inn2.battingTeamName} won by ${wktsLeft} wicket${wktsLeft === 1 ? '' : 's'}`,
          summary: `${inn2.battingTeamName} chased down ${target} in ${inn2.overs} overs.`,
          completedAt: result?.completedAt || new Date().toISOString(),
        };
      } else if (inn2.totalRuns === target - 1) {
        result = {
          isTie: true,
          margin: 'Match Tied',
          summary: `Match tied at ${inn2.totalRuns} runs.`,
          completedAt: result?.completedAt || new Date().toISOString(),
        };
      } else {
        const runDiff = target - 1 - inn2.totalRuns;
        result = {
          winnerId: inn2.bowlingTeamId,
          winnerName: inn2.bowlingTeamName,
          margin: `${inn2.bowlingTeamName} won by ${runDiff} run${runDiff === 1 ? '' : 's'}`,
          summary: `${inn2.bowlingTeamName} defended their total by ${runDiff} runs.`,
          completedAt: result?.completedAt || new Date().toISOString(),
        };
      }
    }

    return {
      ...match,
      status: 'Completed',
      innings: [inn1, updatedInn2],
      result,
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
        switchMap((res) => {
          const dtos = res.data || [];
          if (dtos.length === 0) return of([] as Match[]);

          const needScoreboard = dtos.filter((d) => {
            const st = this.normalizeStatus(d.matchStatus);
            return st === 'Live' || st === 'Innings Break' || st === 'Completed';
          });

          if (needScoreboard.length === 0) {
            return of(dtos.map((dto) => this.mapMatch(dto)));
          }

          const sbCalls = needScoreboard.reduce((acc, d) => {
            acc[d.id] = this.http
              .get<BackendScoreboardDto>(API_ENDPOINTS.LIVE_SCORE.SCOREBOARD(d.id))
              .pipe(catchError(() => of(null)));
            return acc;
          }, {} as Record<string, Observable<BackendScoreboardDto | null>>);

          return forkJoin(sbCalls).pipe(
            map((scoreboards) =>
              dtos.map((dto) => this.mapMatch(dto, scoreboards[dto.id] ?? null))
            )
          );
        }),
        map((result) => {
          let filtered = result;
          if (filter?.search) {
            const s = filter.search.toLowerCase();
            filtered = filtered.filter(
              (m) =>
                m.title.toLowerCase().includes(s) ||
                m.teamAName.toLowerCase().includes(s) ||
                m.teamBName.toLowerCase().includes(s) ||
                m.venue.toLowerCase().includes(s)
            );
          }
          if (filter?.tournamentId) {
            filtered = filtered.filter((m) => m.tournamentId === filter.tournamentId);
          }
          if (filter?.teamId) {
            filtered = filtered.filter((m) => m.teamAId === filter.teamId || m.teamBId === filter.teamId);
          }
          if (filter?.status) {
            filtered = filtered.filter((m) => m.status === filter.status);
          }
          return filtered;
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
      tap((match) => {
        if (!match) return;
        const current = this.matches();
        const exists = current.some((m) => m.id === match.id);
        this.storage.saveMatches(
          exists ? current.map((m) => (m.id === match.id ? match : m)) : [match, ...current]
        );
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
    // Save live scoring fields locally first so they are never wiped by backend re-fetch
    const cachedMatches = this.matches();
    const cachedIdx = cachedMatches.findIndex((m) => m.id === id);
    if (cachedIdx !== -1) {
      const mergedLocal: Match = {
        ...cachedMatches[cachedIdx],
        ...updates,
        currentStrikerId: updates.currentStrikerId ?? cachedMatches[cachedIdx].currentStrikerId,
        currentNonStrikerId: updates.currentNonStrikerId ?? cachedMatches[cachedIdx].currentNonStrikerId,
        currentBowlerId: updates.currentBowlerId ?? cachedMatches[cachedIdx].currentBowlerId,
      };
      const next = [...cachedMatches];
      next[cachedIdx] = mergedLocal;
      this.storage.saveMatches(next);
    }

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
        return this.http
          .put(API_ENDPOINTS.MATCHES.BY_ID(id), req, { responseType: 'text' })
          .pipe(catchError(() => of('')));
      }),
      switchMap(() => this.getMatchById(id)),
      map((m) => {
        if (!m) {
          const fallback = this.matches().find((x) => x.id === id);
          if (fallback) return fallback;
          throw new Error('Match not found');
        }
        return {
          ...m,
          status: updates.status ?? m.status,
          currentStrikerId: updates.currentStrikerId ?? m.currentStrikerId,
          currentNonStrikerId: updates.currentNonStrikerId ?? m.currentNonStrikerId,
          currentBowlerId: updates.currentBowlerId ?? m.currentBowlerId,
          toss: updates.toss ?? m.toss,
        };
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
