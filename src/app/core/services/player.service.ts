import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, of } from 'rxjs';
import { catchError, map, switchMap, tap } from 'rxjs/operators';
import { StorageService } from './storage.service';
import { Player, PlayerRole, BattingStyle, BowlingStyle } from '../models/player.model';
import { API_ENDPOINTS } from '../constants/api-endpoints';
import { BackendTeamPlayerDto } from './team.service';

export interface BackendPlayerDto {
  id: string;
  playerName: string;
  shortName?: string | null;
  profileImage?: string | null;
  dateOfBirth?: string | null;
  gender?: string | null;
  mobile?: string | null;
  email?: string | null;
  city?: string | null;
  battingStyle?: string | null;
  bowlingStyle?: string | null;
  playerRole?: string | null;
  isActive: boolean;
}

export interface PlayerCareerStatisticsDto {
  playerId: string;
  playerName: string;
  matchesPlayed: number;
  inningsBatted: number;
  totalRuns: number;
  ballsFaced: number;
  highestScore: number;
  battingAverage: number;
  strikeRate: number;
  fifties: number;
  hundreds: number;
  fours: number;
  sixes: number;
  notOuts: number;
  oversBowled: number;
  runsConceded: number;
  wicketsTaken: number;
  bowlingAverage: number;
  economyRate: number;
  bestBowling: string;
  fourWicketHauls: number;
  fiveWicketHauls: number;
  catches: number;
  runOuts: number;
  stumpings: number;
  awardsCount: number;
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
export class PlayerService {
  private readonly http = inject(HttpClient);
  private readonly storage = inject(StorageService);

  readonly players = this.storage.players;

  private normalizeRole(raw?: string | null): PlayerRole {
    const r = (raw || '').toLowerCase();
    if (r.includes('wicket')) return 'Wicketkeeper';
    if (r.includes('all')) return 'All-rounder';
    if (r.includes('bowl')) return 'Bowler';
    return 'Batter';
  }

  private normalizeBattingStyle(raw?: string | null): BattingStyle {
    return (raw || '').toLowerCase().includes('left') ? 'Left-handed' : 'Right-handed';
  }

  private normalizeBowlingStyle(raw?: string | null): BowlingStyle {
    const b = (raw || '').toLowerCase();
    if (b.includes('left') && b.includes('fast')) return 'Left-arm fast';
    if (b.includes('left') && b.includes('spin')) return 'Left-arm spin';
    if (b.includes('left')) return 'Left-arm medium';
    if (b.includes('leg') || b.includes('off') || b.includes('spin')) return 'Right-arm spin';
    if (b.includes('fast')) return 'Right-arm fast';
    if (b.includes('none')) return 'None';
    return 'Right-arm medium';
  }

  private mapPlayer(
    dto: BackendPlayerDto,
    roster: BackendTeamPlayerDto[] = [],
    career?: PlayerCareerStatisticsDto | null
  ): Player {
    const membership = roster.find((r) => r.playerId === dto.id && r.isActive);
    return {
      id: dto.id,
      fullName: dto.playerName,
      photoUrl:
        dto.profileImage ||
        'https://ui-avatars.com/api/?background=0f172a&color=fff&bold=true&name=' +
          encodeURIComponent(dto.playerName),
      dateOfBirth: dto.dateOfBirth || undefined,
      gender: (dto.gender as 'Male' | 'Female' | 'Other') || 'Male',
      city: dto.city || 'Chennai',
      state: '',
      country: 'India',
      role: this.normalizeRole(dto.playerRole),
      battingStyle: this.normalizeBattingStyle(dto.battingStyle),
      bowlingStyle: this.normalizeBowlingStyle(dto.bowlingStyle),
      jerseyNumber: membership?.jerseyNumber || 0,
      experienceLevel: 'Club',
      teamId: membership?.teamId,
      teamName: membership?.teamName,
      isCaptain: membership?.isCaptain || false,
      isViceCaptain: false,
      isWicketKeeper: membership?.isWicketKeeper || false,
      battingStats: {
        matches: career?.matchesPlayed || 0,
        innings: career?.inningsBatted || 0,
        runs: career?.totalRuns || 0,
        highestScore: career?.highestScore || 0,
        average: Number((career?.battingAverage || 0).toFixed(2)),
        strikeRate: Number((career?.strikeRate || 0).toFixed(2)),
        fifties: career?.fifties || 0,
        hundreds: career?.hundreds || 0,
        fours: career?.fours || 0,
        sixes: career?.sixes || 0,
        notOuts: career?.notOuts || 0,
        ballsFaced: career?.ballsFaced || 0,
      },
      bowlingStats: {
        matches: career?.matchesPlayed || 0,
        overs: career?.oversBowled || 0,
        maidens: 0,
        wickets: career?.wicketsTaken || 0,
        runsConceded: career?.runsConceded || 0,
        economy: Number((career?.economyRate || 0).toFixed(2)),
        average: Number((career?.bowlingAverage || 0).toFixed(2)),
        bestBowling: career?.bestBowling || '0/0',
        fiveWicketHauls: career?.fiveWicketHauls || 0,
      },
      fieldingStats: {
        catches: career?.catches || 0,
        runOuts: career?.runOuts || 0,
        stumpings: career?.stumpings || 0,
      },
      createdAt: new Date().toISOString(),
    };
  }

  getPlayers(filter?: {
    search?: string;
    teamId?: string;
    role?: PlayerRole;
    battingStyle?: BattingStyle;
    bowlingStyle?: BowlingStyle;
    city?: string;
  }): Observable<Player[]> {
    return forkJoin({
      playersRes: this.http.post<PagedResponse<BackendPlayerDto>>(API_ENDPOINTS.PLAYERS.SEARCH, {
        pageNumber: 1,
        pageSize: 200,
        keyword: filter?.search || undefined,
      }),
      rosterRes: this.http
        .post<PagedResponse<BackendTeamPlayerDto>>(API_ENDPOINTS.TEAM_PLAYERS.SEARCH, {
          pageNumber: 1,
          pageSize: 500,
        })
        .pipe(catchError(() => of({ data: [] as BackendTeamPlayerDto[], currentPage: 1, totalPages: 0, totalCount: 0, pageSize: 500 }))),
    }).pipe(
      map(({ playersRes, rosterRes }) => {
        let result = (playersRes.data || []).map((dto) =>
          this.mapPlayer(dto, rosterRes.data || [])
        );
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
      }),
      tap((list) => this.storage.savePlayers(list))
    );
  }

  getPlayerById(id: string): Observable<Player | undefined> {
    return forkJoin({
      dto: this.http.get<BackendPlayerDto>(API_ENDPOINTS.PLAYERS.BY_ID(id)),
      rosterRes: this.http
        .post<PagedResponse<BackendTeamPlayerDto>>(API_ENDPOINTS.TEAM_PLAYERS.SEARCH, {
          pageNumber: 1,
          pageSize: 100,
          playerId: id,
        })
        .pipe(catchError(() => of({ data: [] as BackendTeamPlayerDto[], currentPage: 1, totalPages: 0, totalCount: 0, pageSize: 100 }))),
      career: this.http
        .get<PlayerCareerStatisticsDto>(API_ENDPOINTS.CRICKET_HISTORY.PLAYER_CAREER(id))
        .pipe(catchError(() => of(null))),
    }).pipe(
      map(({ dto, rosterRes, career }) =>
        dto ? this.mapPlayer(dto, rosterRes.data || [], career) : undefined
      ),
      catchError(() => of(this.players().find((p) => p.id === id)))
    );
  }

  getPlayersByTeamId(teamId: string): Observable<Player[]> {
    return this.getPlayers({ teamId });
  }

  createPlayer(payload: Partial<Player>): Observable<Player> {
    const shortName =
      payload.fullName
        ?.split(/\s+/)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 4) || 'PL';

    const req = {
      playerName: payload.fullName || 'New Player',
      shortName,
      profileImage: payload.photoUrl || null,
      dateOfBirth: payload.dateOfBirth ? new Date(payload.dateOfBirth).toISOString() : null,
      gender: payload.gender || 'Male',
      mobile: null,
      email: null,
      city: payload.city || 'Chennai',
      battingStyle: payload.battingStyle || 'Right-handed',
      bowlingStyle: payload.bowlingStyle || 'Right-arm medium',
      playerRole: payload.role || 'Batter',
    };

    return this.http.post(API_ENDPOINTS.PLAYERS.BASE, req, { responseType: 'text' }).pipe(
      map((idText) => idText.replace(/"/g, '').trim()),
      switchMap((id) => {
        if (payload.teamId) {
          return this.http
            .post(
              API_ENDPOINTS.TEAM_PLAYERS.BASE,
              {
                teamId: payload.teamId,
                playerId: id,
                jerseyNumber: payload.jerseyNumber || 0,
                isCaptain: !!payload.isCaptain,
                isWicketKeeper: !!payload.isWicketKeeper,
              },
              { responseType: 'text' }
            )
            .pipe(
              catchError(() => of('')),
              switchMap(() => this.getPlayerById(id))
            );
        }
        return this.getPlayerById(id);
      }),
      map(
        (player) =>
          player ||
          this.mapPlayer({
            id: '',
            playerName: req.playerName,
            shortName: req.shortName,
            city: req.city,
            isActive: true,
          })
      ),
      tap((newPlayer) => {
        if (newPlayer.id) {
          this.storage.savePlayers([
            newPlayer,
            ...this.players().filter((p) => p.id !== newPlayer.id),
          ]);
        }
      })
    );
  }

  updatePlayer(id: string, updates: Partial<Player>): Observable<Player> {
    const existing = this.players().find((p) => p.id === id);
    const req = {
      id,
      playerName: updates.fullName ?? existing?.fullName ?? 'Player',
      shortName: null,
      profileImage: updates.photoUrl ?? existing?.photoUrl ?? null,
      dateOfBirth: updates.dateOfBirth
        ? new Date(updates.dateOfBirth).toISOString()
        : existing?.dateOfBirth || null,
      gender: updates.gender ?? existing?.gender ?? 'Male',
      mobile: null,
      email: null,
      city: updates.city ?? existing?.city ?? 'Chennai',
      battingStyle: updates.battingStyle ?? existing?.battingStyle ?? 'Right-handed',
      bowlingStyle: updates.bowlingStyle ?? existing?.bowlingStyle ?? 'Right-arm medium',
      playerRole: updates.role ?? existing?.role ?? 'Batter',
    };

    return this.http.put(API_ENDPOINTS.PLAYERS.BY_ID(id), req, { responseType: 'text' }).pipe(
      switchMap(() => this.getPlayerById(id)),
      map((player) => player || ({ ...(existing || {}), ...updates, id } as Player)),
      tap((updated) => {
        this.storage.savePlayers(this.players().map((p) => (p.id === id ? updated : p)));
      })
    );
  }

  deletePlayer(id: string): Observable<boolean> {
    return this.http.delete(API_ENDPOINTS.PLAYERS.BY_ID(id), { responseType: 'text' }).pipe(
      map(() => true),
      tap(() => {
        this.storage.savePlayers(this.players().filter((p) => p.id !== id));
      })
    );
  }
}
