import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, of } from 'rxjs';
import { catchError, map, switchMap, tap } from 'rxjs/operators';
import { StorageService } from './storage.service';
import { Team, TeamCategory } from '../models/team.model';
import { API_ENDPOINTS } from '../constants/api-endpoints';
import { getAvatarDataUrl } from '../../shared/utils/avatar.util';

export interface BackendTeamDto {
  id: string;
  name: string;
  shortName?: string | null;
  description?: string | null;
  logo?: string | null;
  city: string;
  contactPerson: string;
  contactMobile: string;
  contactEmail?: string | null;
  teamColor?: string | null;
  jerseyColor?: string | null;
  isActive: boolean;
}

export interface BackendTeamPlayerDto {
  id: string;
  teamId: string;
  teamName: string;
  playerId: string;
  playerName: string;
  playerShortName?: string | null;
  playerProfileImage?: string | null;
  jerseyNumber: number;
  isCaptain: boolean;
  isWicketKeeper: boolean;
  isActive: boolean;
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
export class TeamService {
  private readonly http = inject(HttpClient);
  private readonly storage = inject(StorageService);

  readonly teams = this.storage.teams;

  private readonly colorsStorageKey = 'cricket_team_colors';

  private readSavedColors(): Record<string, string> {
    if (typeof localStorage === 'undefined') return {};
    try {
      return JSON.parse(localStorage.getItem(this.colorsStorageKey) || '{}');
    } catch {
      return {};
    }
  }

  private saveTeamColor(teamId: string, color?: string | null): void {
    if (!teamId || !color || typeof localStorage === 'undefined') return;
    try {
      const mapColors = this.readSavedColors();
      mapColors[teamId] = color;
      localStorage.setItem(this.colorsStorageKey, JSON.stringify(mapColors));
    } catch {
      // ignore storage errors
    }
  }

  private mapTeam(dto: BackendTeamDto, roster: BackendTeamPlayerDto[] = []): Team {
    const teamRoster = roster.filter((r) => r.teamId === dto.id && r.isActive);
    const captain = teamRoster.find((r) => r.isCaptain);
    const shortName =
      dto.shortName ||
      dto.name
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 4) ||
      'TM';

    const savedColor = this.readSavedColors()[dto.id];
    const teamColor = dto.teamColor || dto.jerseyColor || savedColor || '#16a34a';

    return {
      id: dto.id,
      name: dto.name,
      shortName,
      logoUrl: dto.logo || getAvatarDataUrl(shortName, teamColor),
      city: dto.city || 'Chennai',
      state: '',
      country: 'India',
      category: 'Club',
      description: dto.description || '',
      captainId: captain?.playerId,
      captainName: captain?.playerName,
      coachName: dto.contactPerson || '',
      contactNumber: dto.contactMobile || '',
      teamColor,
      homeGround: '',
      playerIds: teamRoster.map((r) => r.playerId),
      stats: {
        matches: 0,
        wins: 0,
        losses: 0,
        ties: 0,
        noResults: 0,
        highestScore: 0,
        lowestScore: 0,
        averageRuns: 0,
        winPercentage: 0,
      },
      createdAt: new Date().toISOString(),
    };
  }

  getTeams(filter?: {
    search?: string;
    city?: string;
    category?: TeamCategory;
  }): Observable<Team[]> {
    return forkJoin({
      teamsRes: this.http.post<PagedResponse<BackendTeamDto>>(API_ENDPOINTS.TEAMS.SEARCH, {
        pageNumber: 1,
        pageSize: 100,
        keyword: filter?.search || undefined,
      }),
      rosterRes: this.http
        .post<PagedResponse<BackendTeamPlayerDto>>(API_ENDPOINTS.TEAM_PLAYERS.SEARCH, {
          pageNumber: 1,
          pageSize: 500,
        })
        .pipe(catchError(() => of({ data: [] as BackendTeamPlayerDto[], currentPage: 1, totalPages: 0, totalCount: 0, pageSize: 500 }))),
    }).pipe(
      map(({ teamsRes, rosterRes }) => {
        let mapped = (teamsRes.data || []).map((dto) => this.mapTeam(dto, rosterRes.data || []));
        if (filter?.city) {
          mapped = mapped.filter((t) => t.city.toLowerCase() === filter.city!.toLowerCase());
        }
        if (filter?.search) {
          const s = filter.search.toLowerCase();
          mapped = mapped.filter(
            (t) =>
              t.name.toLowerCase().includes(s) ||
              t.shortName.toLowerCase().includes(s) ||
              t.city.toLowerCase().includes(s)
          );
        }
        return mapped;
      }),
      tap((list) => this.storage.saveTeams(list))
    );
  }

  getTeamById(id: string): Observable<Team | undefined> {
    return forkJoin({
      dto: this.http.get<BackendTeamDto>(API_ENDPOINTS.TEAMS.BY_ID(id)),
      rosterRes: this.http
        .post<PagedResponse<BackendTeamPlayerDto>>(API_ENDPOINTS.TEAM_PLAYERS.SEARCH, {
          pageNumber: 1,
          pageSize: 200,
          teamId: id,
        })
        .pipe(catchError(() => of({ data: [] as BackendTeamPlayerDto[], currentPage: 1, totalPages: 0, totalCount: 0, pageSize: 200 }))),
      stats: this.http
        .get<{
          matchesPlayed: number;
          won: number;
          lost: number;
          tied: number;
          noResult: number;
          highestTotal: number;
          lowestTotal: number;
          winPercentage: number;
          totalRunsScored: number;
        }>(API_ENDPOINTS.CRICKET_HISTORY.TEAM_STATS(id))
        .pipe(catchError(() => of(null))),
    }).pipe(
      map(({ dto, rosterRes, stats }) => {
        if (!dto) return undefined;
        const team = this.mapTeam(dto, rosterRes.data || []);
        if (stats) {
          team.stats = {
            matches: stats.matchesPlayed || 0,
            wins: stats.won || 0,
            losses: stats.lost || 0,
            ties: stats.tied || 0,
            noResults: stats.noResult || 0,
            highestScore: stats.highestTotal || 0,
            lowestScore: stats.lowestTotal || 0,
            averageRuns:
              stats.matchesPlayed > 0
                ? Math.round((stats.totalRunsScored || 0) / stats.matchesPlayed)
                : 0,
            winPercentage: Math.round(stats.winPercentage || 0),
          };
        }
        return team;
      }),
      catchError(() => of(this.teams().find((t) => t.id === id)))
    );
  }

  getTeamRoster(teamId: string): Observable<BackendTeamPlayerDto[]> {
    return this.http
      .post<PagedResponse<BackendTeamPlayerDto>>(API_ENDPOINTS.TEAM_PLAYERS.SEARCH, {
        pageNumber: 1,
        pageSize: 200,
        teamId,
      })
      .pipe(map((r) => r.data || []));
  }

  createTeam(payload: Partial<Team>): Observable<Team> {
    const req = {
      name: payload.name || 'New Team',
      shortName: payload.shortName?.toUpperCase() || null,
      description: payload.description || null,
      logo: payload.logoUrl || null,
      city: payload.city || 'Chennai',
      contactPerson: payload.coachName || payload.captainName || payload.name || 'Manager',
      contactMobile: payload.contactNumber || '9876543210',
      contactEmail: null,
      teamColor: payload.teamColor || '#16a34a',
    };

    return this.http.post(API_ENDPOINTS.TEAMS.BASE, req, { responseType: 'text' }).pipe(
      map((idText) => idText.replace(/"/g, '').trim()),
      tap((id) => this.saveTeamColor(id, req.teamColor)),
      switchMap((id) =>
        this.getTeamById(id).pipe(
          map(
            (team) =>
              team ||
              this.mapTeam({
                id,
                name: req.name,
                shortName: req.shortName,
                description: req.description,
                logo: req.logo,
                city: req.city,
                contactPerson: req.contactPerson,
                contactMobile: req.contactMobile,
                teamColor: req.teamColor,
                isActive: true,
              })
          )
        )
      ),
      tap((newTeam) => {
        this.storage.saveTeams([newTeam, ...this.teams().filter((t) => t.id !== newTeam.id)]);
      })
    );
  }

  updateTeam(id: string, updates: Partial<Team>): Observable<Team> {
    const existing = this.teams().find((t) => t.id === id);
    const req = {
      id,
      name: updates.name ?? existing?.name ?? 'Team',
      shortName: updates.shortName?.toUpperCase() ?? existing?.shortName ?? null,
      description: updates.description ?? existing?.description ?? null,
      logo: updates.logoUrl ?? existing?.logoUrl ?? null,
      city: updates.city ?? existing?.city ?? 'Chennai',
      contactPerson: updates.coachName ?? existing?.coachName ?? 'Manager',
      contactMobile: updates.contactNumber ?? existing?.contactNumber ?? '9876543210',
      teamColor: updates.teamColor ?? existing?.teamColor ?? '#16a34a',
      contactEmail: null,
    };

    this.saveTeamColor(id, req.teamColor);
    return this.http.put(API_ENDPOINTS.TEAMS.BY_ID(id), req, { responseType: 'text' }).pipe(
      switchMap(() =>
        this.getTeamById(id).pipe(
          map((team) => team || ({ ...(existing || {}), ...updates, id } as Team))
        )
      ),
      tap((updated) => {
        this.storage.saveTeams(this.teams().map((t) => (t.id === id ? updated : t)));
      })
    );
  }

  deleteTeam(id: string): Observable<boolean> {
    return this.http.delete(API_ENDPOINTS.TEAMS.BY_ID(id), { responseType: 'text' }).pipe(
      map(() => true),
      tap(() => {
        this.storage.saveTeams(this.teams().filter((t) => t.id !== id));
      })
    );
  }

  addPlayerToTeam(
    teamId: string,
    playerId: string,
    jerseyNumber = 0,
    isCaptain = false,
    isWicketKeeper = false
  ): Observable<Team> {
    return this.http
      .post(
        API_ENDPOINTS.TEAM_PLAYERS.BASE,
        { teamId, playerId, jerseyNumber, isCaptain, isWicketKeeper },
        { responseType: 'text' }
      )
      .pipe(
        switchMap(() => this.getTeamById(teamId)),
        map((team) => {
          if (!team) throw new Error('Team not found');
          return team;
        })
      );
  }

  removePlayerFromTeam(teamId: string, playerId: string): Observable<Team> {
    return this.getTeamRoster(teamId).pipe(
      switchMap((roster) => {
        const entry = roster.find((r) => r.playerId === playerId);
        if (!entry) return of(null);
        return this.http.delete(API_ENDPOINTS.TEAM_PLAYERS.BY_ID(entry.id), {
          responseType: 'text',
        });
      }),
      switchMap(() => this.getTeamById(teamId)),
      map((team) => {
        if (!team) throw new Error('Team not found');
        return team;
      })
    );
  }
}
