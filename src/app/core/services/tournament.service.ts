import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, of, throwError } from 'rxjs';
import { catchError, map, switchMap, tap } from 'rxjs/operators';
import { StorageService } from './storage.service';
import { CricketMastersService } from './cricket-masters.service';
import {
  Tournament,
  TournamentStatus,
  TournamentFormat,
  PointsTableEntry,
  TournamentLeaderboards,
} from '../models/tournament.model';
import { Match } from '../models/match.model';
import { API_ENDPOINTS } from '../constants/api-endpoints';

export interface BackendTournamentDto {
  id: string;
  name: string;
  description?: string | null;
  logo?: string | null;
  banner?: string | null;
  city: string;
  groundId: string;
  organizerId?: string;
  organizerName: string;
  organizerMobile: string;
  organizerEmail?: string | null;
  startDate: string;
  endDate: string;
  tournamentCategoryId: string;
  ballTypeId: string;
  pitchTypeId: string;
  matchTypeId: string;
  isActive: boolean;
}

export interface BackendTournamentTeamDto {
  id: string;
  tournamentId: string;
  tournamentName?: string | null;
  teamId: string;
  teamName: string;
  teamShortName?: string | null;
  teamLogo?: string | null;
  isActive: boolean;
}

export interface BackendPointsTableDto {
  id: string;
  tournamentId: string;
  teamId: string;
  teamName: string;
  matchesPlayed: number;
  won: number;
  lost: number;
  tied: number;
  noResult: number;
  points: number;
  runsScored: number;
  oversFaced: number;
  runsConceded: number;
  oversBowled: number;
  netRunRate: number;
  rank: number;
  isQualified: boolean;
  formGuide?: string | null;
}

export interface BackendLeaderboardDto {
  tournamentId: string;
  topRunScorers: { playerId: string; playerName: string; teamName: string; matches: number; value: number; display: string }[];
  topWicketTakers: { playerId: string; playerName: string; teamName: string; matches: number; value: number; display: string }[];
  mostSixes: { playerId: string; playerName: string; teamName: string; matches: number; value: number; display: string }[];
  bestStrikeRates: { playerId: string; playerName: string; teamName: string; matches: number; value: number; display: string }[];
  bestEconomies: { playerId: string; playerName: string; teamName: string; matches: number; value: number; display: string }[];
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
export class TournamentService {
  private readonly http = inject(HttpClient);
  private readonly storage = inject(StorageService);
  private readonly masters = inject(CricketMastersService);

  readonly tournaments = this.storage.tournaments;

  private deriveStatus(startDate: string, endDate: string, isActive: boolean): TournamentStatus {
    if (!isActive) return 'Completed';
    const now = Date.now();
    const start = new Date(startDate).getTime();
    const end = new Date(endDate).getTime();
    if (isNaN(start) || isNaN(end)) return 'Upcoming';
    if (now < start) return 'Upcoming';
    if (now > end) return 'Completed';
    return 'Ongoing';
  }

  private mapTournament(
    dto: BackendTournamentDto,
    teams: BackendTournamentTeamDto[] = [],
    pointsTable: BackendPointsTableDto[] = []
  ): Tournament {
    const tTeams = teams.filter((t) => t.tournamentId === dto.id && t.isActive);
    const ground = this.masters.grounds().find((g) => g.id === dto.groundId);
    const ball = this.masters.ballTypes().find((b) => b.id === dto.ballTypeId);
    const pitch = this.masters.pitchTypes().find((p) => p.id === dto.pitchTypeId);
    const matchType = this.masters.matchTypes().find((m) => m.id === dto.matchTypeId);

    const mappedPoints: PointsTableEntry[] = (pointsTable || []).map((pt) => ({
      teamId: pt.teamId,
      teamName: pt.teamName,
      teamShortName: pt.teamName
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 4),
      matchesPlayed: pt.matchesPlayed,
      wins: pt.won,
      losses: pt.lost,
      ties: pt.tied,
      noResult: pt.noResult,
      points: pt.points,
      netRunRate: Number((pt.netRunRate || 0).toFixed(3)),
      runsFor: pt.runsScored,
      oversFor: pt.oversFaced,
      runsAgainst: pt.runsConceded,
      oversAgainst: pt.oversBowled,
      form: (pt.formGuide || '')
        .split(/[\s,-]+/)
        .map((f) => (f === 'N' ? 'NR' : f))
        .filter((f): f is 'W' | 'L' | 'T' | 'NR' => ['W', 'L', 'T', 'NR'].includes(f)),
    }));

    return {
      id: dto.id,
      name: dto.name,
      logoUrl:
        dto.logo ||
        'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&q=80&w=200',
      bannerUrl:
        dto.banner ||
        'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&q=80&w=1000',
      description: dto.description || '',
      organizerName: dto.organizerName || 'Cricket Organizer',
      organizerContact: dto.organizerMobile || '',
      category: 'Club',
      format: 'League + Knockout',
      status: this.deriveStatus(dto.startDate, dto.endDate, dto.isActive),
      startDate: dto.startDate ? dto.startDate.split('T')[0] : new Date().toISOString().split('T')[0],
      endDate: dto.endDate ? dto.endDate.split('T')[0] : new Date().toISOString().split('T')[0],
      venue: ground?.name || dto.city || 'Cricket Ground',
      city: dto.city || 'Chennai',
      state: '',
      country: 'India',
      ballType:
        ball?.name?.toLowerCase().includes('tennis')
          ? 'Tennis'
          : ball?.name?.toLowerCase().includes('tape')
            ? 'Tape Ball'
            : ball?.name?.toLowerCase().includes('synth')
              ? 'Synthetic'
              : 'Leather',
      pitchType:
        pitch?.name?.toLowerCase().includes('matting')
          ? 'Matting'
          : pitch?.name?.toLowerCase().includes('astro')
            ? 'Astro Turf'
            : pitch?.name?.toLowerCase().includes('cement')
              ? 'Cement'
              : pitch?.name?.toLowerCase().includes('clay')
                ? 'Clay'
                : 'Turf',
      entryFee: 0,
      rules: {
        oversPerInnings: matchType?.defaultOvers || 20,
        maxOversPerBowler: matchType?.maxOversPerBowler || 4,
        playersPerTeam: 11,
        minimumPlayers: 8,
        pointsForWin: 2,
        pointsForTie: 1,
        pointsForNoResult: 1,
        pointsForLoss: 0,
        powerplayOvers: matchType?.powerplayOvers || 6,
      },
      participatingTeamIds: tTeams.map((t) => t.teamId),
      pointsTable: mappedPoints,
      totalMatches: 0,
      completedMatches: 0,
      createdAt: dto.startDate || new Date().toISOString(),
    };
  }

  getTournaments(filter?: {
    search?: string;
    status?: TournamentStatus;
    format?: TournamentFormat;
  }): Observable<Tournament[]> {
    return forkJoin({
      tourRes: this.http.post<PagedResponse<BackendTournamentDto>>(
        API_ENDPOINTS.TOURNAMENTS.SEARCH,
        {
          pageNumber: 1,
          pageSize: 100,
          keyword: filter?.search || undefined,
        }
      ),
      ttRes: this.http
        .post<PagedResponse<BackendTournamentTeamDto>>(API_ENDPOINTS.TOURNAMENT_TEAMS.SEARCH, {
          pageNumber: 1,
          pageSize: 500,
        })
        .pipe(
          catchError(() =>
            of({
              data: [] as BackendTournamentTeamDto[],
              currentPage: 1,
              totalPages: 0,
              totalCount: 0,
              pageSize: 500,
            })
          )
        ),
    }).pipe(
      map(({ tourRes, ttRes }) => {
        let result = (tourRes.data || []).map((dto) =>
          this.mapTournament(dto, ttRes.data || [])
        );
        if (filter?.search) {
          const s = filter.search.toLowerCase();
          result = result.filter(
            (t) =>
              t.name.toLowerCase().includes(s) ||
              t.organizerName.toLowerCase().includes(s) ||
              t.city.toLowerCase().includes(s)
          );
        }
        if (filter?.status) {
          result = result.filter((t) => t.status === filter.status);
        }
        if (filter?.format) {
          result = result.filter((t) => t.format === filter.format);
        }
        return result;
      }),
      tap((list) => this.storage.saveTournaments(list))
    );
  }

  getTournamentById(id: string): Observable<Tournament | undefined> {
    return forkJoin({
      dto: this.http.get<BackendTournamentDto>(API_ENDPOINTS.TOURNAMENTS.BY_ID(id)),
      ttRes: this.http
        .post<PagedResponse<BackendTournamentTeamDto>>(API_ENDPOINTS.TOURNAMENT_TEAMS.SEARCH, {
          pageNumber: 1,
          pageSize: 200,
          tournamentId: id,
        })
        .pipe(
          catchError(() =>
            of({
              data: [] as BackendTournamentTeamDto[],
              currentPage: 1,
              totalPages: 0,
              totalCount: 0,
              pageSize: 200,
            })
          )
        ),
      pointsTable: this.http
        .get<unknown[]>(API_ENDPOINTS.TOURNAMENT_POINTS_TABLE.STANDINGS(id))
        .pipe(
          map((res) => {
            if (!Array.isArray(res)) return [] as BackendPointsTableDto[];
            const flattened: BackendPointsTableDto[] = [];
            for (const item of res) {
              const group = item as { standings?: BackendPointsTableDto[] };
              if (Array.isArray(group?.standings)) {
                flattened.push(...group.standings);
              } else {
                flattened.push(item as BackendPointsTableDto);
              }
            }
            return flattened;
          }),
          catchError(() => of([] as BackendPointsTableDto[]))
        ),
    }).pipe(
      map(({ dto, ttRes, pointsTable }) =>
        dto ? this.mapTournament(dto, ttRes.data || [], pointsTable || []) : undefined
      ),
      catchError(() => of(this.tournaments().find((t) => t.id === id)))
    );
  }

  createTournament(
    payload: Partial<Tournament> & {
      groundId?: string;
      tournamentCategoryId?: string;
      ballTypeId?: string;
      pitchTypeId?: string;
      matchTypeId?: string;
      organizerEmail?: string;
    }
  ): Observable<Tournament> {

    const defaultGuid = '00000000-0000-0000-0000-000000000000';

    const groundId = payload.groundId;
    const categoryId =
      payload.tournamentCategoryId ||
      this.masters.tournamentCategories()[0]?.id;

    const ballTypeId =
      payload.ballTypeId ||
      this.masters.ballTypes()[0]?.id;

    const pitchTypeId =
      payload.pitchTypeId ||
      this.masters.pitchTypes()[0]?.id;

    const matchTypeId =
      payload.matchTypeId ||
      this.masters.matchTypes()[0]?.id;

    if (!groundId || groundId === defaultGuid) {
      return throwError(() => new Error('Please select a valid Ground.'));
    }

    if (!categoryId || !ballTypeId || !pitchTypeId || !matchTypeId) {
      return throwError(() => new Error('Please select all required tournament master values.'));
    }

    const req = {
      name: payload.name || 'New Tournament',
      description: payload.description || null,
      logo: payload.logoUrl || null,
      banner: payload.bannerUrl || null,
      city: payload.city || 'Chennai',
      groundId,
      organizerName: payload.organizerName || 'Organizer',
      organizerMobile: payload.organizerContact || '9876543210',
      organizerEmail: payload.organizerEmail || null,

      startDate: payload.startDate
        ? new Date(payload.startDate).toISOString()
        : new Date().toISOString(),

      endDate: payload.endDate
        ? new Date(payload.endDate).toISOString()
        : new Date(Date.now() + 7 * 86400000).toISOString(),

      tournamentCategoryId: categoryId,
      ballTypeId,
      pitchTypeId,
      matchTypeId,
    };

    return this.http
      .post(API_ENDPOINTS.TOURNAMENTS.BASE, req, { responseType: 'text' })
      .pipe(
        map((idText) => idText.replace(/"/g, '').trim()),
        switchMap((id) => this.getTournamentById(id)),
        map((t) => {
          if (!t) {
            throw new Error('Failed to load created tournament');
          }

          return t;
        }),
        tap((t) => {
          this.storage.saveTournaments([
            t,
            ...this.tournaments().filter((x) => x.id !== t.id),
          ]);
        })
      );
  }

  updateTournament(
    id: string,
    updates: Partial<Tournament> & {
      groundId?: string;
      tournamentCategoryId?: string;
      ballTypeId?: string;
      pitchTypeId?: string;
      matchTypeId?: string;
      organizerEmail?: string;
    }
  ): Observable<Tournament> {
    return this.http.get<BackendTournamentDto>(API_ENDPOINTS.TOURNAMENTS.BY_ID(id)).pipe(
      switchMap((existing) => {
        const req = {
          id,
          name: updates.name ?? existing.name,
          description: updates.description ?? existing.description ?? null,
          logo: updates.logoUrl ?? existing.logo ?? null,
          banner: updates.bannerUrl ?? existing.banner ?? null,
          city: updates.city ?? existing.city,
          groundId: updates.groundId ?? existing.groundId,
          organizerName: updates.organizerName ?? existing.organizerName,
          organizerMobile: updates.organizerContact ?? existing.organizerMobile,
          organizerEmail: updates.organizerEmail ?? existing.organizerEmail ?? null,
          startDate: updates.startDate
            ? new Date(updates.startDate).toISOString()
            : existing.startDate,
          endDate: updates.endDate
            ? new Date(updates.endDate).toISOString()
            : existing.endDate,
          tournamentCategoryId: updates.tournamentCategoryId ?? existing.tournamentCategoryId,
          ballTypeId: updates.ballTypeId ?? existing.ballTypeId,
          pitchTypeId: updates.pitchTypeId ?? existing.pitchTypeId,
          matchTypeId: updates.matchTypeId ?? existing.matchTypeId,
        };
        return this.http.put(API_ENDPOINTS.TOURNAMENTS.BY_ID(id), req, { responseType: 'text' });
      }),
      switchMap(() => this.getTournamentById(id)),
      map((t) => {
        if (!t) throw new Error('Tournament not found');
        return t;
      }),
      tap((updated) => {
        this.storage.saveTournaments(
          this.tournaments().map((t) => (t.id === id ? updated : t))
        );
      })
    );
  }

  deleteTournament(id: string): Observable<boolean> {
    return this.http.delete(API_ENDPOINTS.TOURNAMENTS.BY_ID(id), { responseType: 'text' }).pipe(
      map(() => true),
      tap(() => {
        this.storage.saveTournaments(this.tournaments().filter((t) => t.id !== id));
      })
    );
  }

  addTeamToTournament(tournamentId: string, teamId: string): Observable<Tournament> {
    return this.http
      .post(
        API_ENDPOINTS.TOURNAMENT_TEAMS.BASE,
        { tournamentId, teamId },
        { responseType: 'text' }
      )
      .pipe(
        switchMap(() => this.getTournamentById(tournamentId)),
        map((t) => {
          if (!t) throw new Error('Tournament not found');
          return t;
        })
      );
  }

  removeTeamFromTournament(tournamentId: string, teamId: string): Observable<Tournament> {
    return this.http
      .post<PagedResponse<BackendTournamentTeamDto>>(API_ENDPOINTS.TOURNAMENT_TEAMS.SEARCH, {
        pageNumber: 1,
        pageSize: 200,
        tournamentId,
      })
      .pipe(
        switchMap((res) => {
          const entry = (res.data || []).find((x) => x.teamId === teamId);
          if (!entry) return of('');
          return this.http.delete(API_ENDPOINTS.TOURNAMENT_TEAMS.BY_ID(entry.id), {
            responseType: 'text',
          });
        }),
        switchMap(() => this.getTournamentById(tournamentId)),
        map((t) => {
          if (!t) throw new Error('Tournament not found');
          return t;
        })
      );
  }

  registerTeamForTournament(payload: {
    tournamentId: string;
    teamId: string;
    contactPerson?: string;
    contactMobile?: string;
    contactEmail?: string;
    remarks?: string;
    autoApprove?: boolean;
  }): Observable<string> {
    return this.http.post(
      API_ENDPOINTS.TOURNAMENT_REGISTRATIONS.BASE,
      {
        ...payload,
        registrationSource: 'Web',
        entryFeePaid: false,
        autoApprove: !!payload.autoApprove,
      },
      { responseType: 'text' }
    );
  }

  recalculatePointsTable(tournamentId: string): Observable<BackendPointsTableDto[]> {
    return this.http.post<BackendPointsTableDto[]>(
      API_ENDPOINTS.TOURNAMENT_POINTS_TABLE.RECALCULATE(tournamentId),
      {}
    );
  }

  generateFixtures(tournamentId: string): Observable<Match[]> {
    return this.http
      .post<unknown>(API_ENDPOINTS.MATCH_FIXTURES.GENERATE_GROUP, {
        tournamentId,
        startDate: new Date().toISOString(),
      })
      .pipe(
        map(() => [] as Match[]),
        catchError(() => of([] as Match[]))
      );
  }

  getLeaderboards(tournamentId: string): Observable<TournamentLeaderboards> {
    return this.http
      .get<BackendLeaderboardDto>(
        API_ENDPOINTS.CRICKET_HISTORY.TOURNAMENT_LEADERBOARDS(tournamentId)
      )
      .pipe(
        map((lb) => ({
          mostRuns: (lb.topRunScorers || []).map((p) => ({
            playerId: p.playerId,
            playerName: p.playerName,
            teamName: p.teamName,
            statValue: p.value,
            matches: p.matches,
            extraInfo: p.display,
          })),
          mostWickets: (lb.topWicketTakers || []).map((p) => ({
            playerId: p.playerId,
            playerName: p.playerName,
            teamName: p.teamName,
            statValue: p.value,
            matches: p.matches,
            extraInfo: p.display,
          })),
          highestScore: [],
          bestEconomy: (lb.bestEconomies || []).map((p) => ({
            playerId: p.playerId,
            playerName: p.playerName,
            teamName: p.teamName,
            statValue: p.value,
            matches: p.matches,
            extraInfo: p.display,
          })),
          mostSixes: (lb.mostSixes || []).map((p) => ({
            playerId: p.playerId,
            playerName: p.playerName,
            teamName: p.teamName,
            statValue: p.value,
            matches: p.matches,
            extraInfo: p.display,
          })),
          mostFours: [],
          mostCatches: [],
        })),
        catchError(() =>
          of({
            mostRuns: [],
            mostWickets: [],
            highestScore: [],
            bestEconomy: [],
            mostSixes: [],
            mostFours: [],
            mostCatches: [],
          })
        )
      );
  }
}
