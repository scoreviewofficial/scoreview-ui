import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { API_ENDPOINTS } from '../constants/api-endpoints';

export interface GroundDto {
  id: string;
  name: string;
  code?: string | null;
  city: string;
  state?: string | null;
  country?: string | null;
  address?: string | null;
  landmark?: string | null;
  seatingCapacity?: number | null;
  hasFloodLights: boolean;
  pitchCount: number;
  pitchTypeId?: string | null;
  contactPerson?: string | null;
  contactMobile?: string | null;
  imageUrl?: string | null;
  description?: string | null;
  isActive: boolean;
}

export interface BallTypeDto {
  id: string;
  name: string;
  code?: string | null;
  color?: string | null;
  weightGrams?: number | null;
  description?: string | null;
  displayOrder: number;
  isActive: boolean;
}

export interface PitchTypeDto {
  id: string;
  name: string;
  code?: string | null;
  surface?: string | null;
  description?: string | null;
  displayOrder: number;
  isActive: boolean;
}

export interface MatchTypeDto {
  id: string;
  name: string;
  code?: string | null;
  defaultOvers: number;
  maxOversPerBowler: number;
  powerplayOvers: number;
  ballsPerOver: number;
  description?: string | null;
  displayOrder: number;
  isActive: boolean;
}

export interface TournamentCategoryDto {
  id: string;
  name: string;
  code?: string | null;
  description?: string | null;
  displayOrder: number;
  isActive: boolean;
}

export interface MasterLookupDto {
  id: string;
  masterType?: string;
  name: string;
  code?: string | null;
  description?: string | null;
  displayOrder?: number;
  isActive: boolean;
}

export interface AllCricketMastersDto {
  grounds: GroundDto[];
  tournamentCategories: TournamentCategoryDto[];
  ballTypes: BallTypeDto[];
  pitchTypes: PitchTypeDto[];
  matchTypes: MatchTypeDto[];
  cities?: MasterLookupDto[];
  extraTypes?: MasterLookupDto[];
  wicketTypes?: MasterLookupDto[];
  [key: string]: unknown;
}

@Injectable({
  providedIn: 'root',
})
export class CricketMastersService {
  private readonly http = inject(HttpClient);

  readonly grounds = signal<GroundDto[]>([]);
  readonly ballTypes = signal<BallTypeDto[]>([]);
  readonly pitchTypes = signal<PitchTypeDto[]>([]);
  readonly matchTypes = signal<MatchTypeDto[]>([]);
  readonly tournamentCategories = signal<TournamentCategoryDto[]>([]);
  readonly cities = signal<MasterLookupDto[]>([]);
  readonly extraTypes = signal<MasterLookupDto[]>([]);
  readonly wicketTypes = signal<MasterLookupDto[]>([]);

  loadAll(): Observable<AllCricketMastersDto> {
    return this.http.get<AllCricketMastersDto>(API_ENDPOINTS.CRICKET_MASTERS.ALL).pipe(
      tap((res) => {
        this.grounds.set(res.grounds || []);
        this.ballTypes.set(res.ballTypes || []);
        this.pitchTypes.set(res.pitchTypes || []);
        this.matchTypes.set(res.matchTypes || []);
        this.tournamentCategories.set(res.tournamentCategories || []);
        this.cities.set((res.cities as MasterLookupDto[]) || []);
        this.extraTypes.set((res.extraTypes as MasterLookupDto[]) || []);
        this.wicketTypes.set((res.wicketTypes as MasterLookupDto[]) || []);
      })
    );
  }

  // --- Grounds ---
  getGrounds(): Observable<GroundDto[]> {
    return this.http
      .get<GroundDto[]>(API_ENDPOINTS.GROUNDS.BASE)
      .pipe(tap((list) => this.grounds.set(list)));
  }

  createGround(payload: Partial<GroundDto>): Observable<string> {
    return this.http.post(API_ENDPOINTS.GROUNDS.BASE, payload, { responseType: 'text' });
  }

  updateGround(id: string, payload: Partial<GroundDto>): Observable<string> {
    return this.http.put(API_ENDPOINTS.GROUNDS.BY_ID(id), { ...payload, id }, { responseType: 'text' });
  }

  deleteGround(id: string): Observable<string> {
    return this.http.delete(API_ENDPOINTS.GROUNDS.BY_ID(id), { responseType: 'text' });
  }

  // --- Ball Types ---
  getBallTypes(): Observable<BallTypeDto[]> {
    return this.http
      .get<BallTypeDto[]>(API_ENDPOINTS.BALL_TYPES.BASE)
      .pipe(tap((list) => this.ballTypes.set(list)));
  }

  createBallType(payload: Partial<BallTypeDto>): Observable<string> {
    return this.http.post(API_ENDPOINTS.BALL_TYPES.BASE, payload, { responseType: 'text' });
  }

  updateBallType(id: string, payload: Partial<BallTypeDto>): Observable<string> {
    return this.http.put(API_ENDPOINTS.BALL_TYPES.BY_ID(id), { ...payload, id }, { responseType: 'text' });
  }

  deleteBallType(id: string): Observable<string> {
    return this.http.delete(API_ENDPOINTS.BALL_TYPES.BY_ID(id), { responseType: 'text' });
  }

  // --- Pitch Types ---
  getPitchTypes(): Observable<PitchTypeDto[]> {
    return this.http
      .get<PitchTypeDto[]>(API_ENDPOINTS.PITCH_TYPES.BASE)
      .pipe(tap((list) => this.pitchTypes.set(list)));
  }

  createPitchType(payload: Partial<PitchTypeDto>): Observable<string> {
    return this.http.post(API_ENDPOINTS.PITCH_TYPES.BASE, payload, { responseType: 'text' });
  }

  updatePitchType(id: string, payload: Partial<PitchTypeDto>): Observable<string> {
    return this.http.put(API_ENDPOINTS.PITCH_TYPES.BY_ID(id), { ...payload, id }, { responseType: 'text' });
  }

  deletePitchType(id: string): Observable<string> {
    return this.http.delete(API_ENDPOINTS.PITCH_TYPES.BY_ID(id), { responseType: 'text' });
  }

  // --- Match Types ---
  getMatchTypes(): Observable<MatchTypeDto[]> {
    return this.http
      .get<MatchTypeDto[]>(API_ENDPOINTS.MATCH_TYPES.BASE)
      .pipe(tap((list) => this.matchTypes.set(list)));
  }

  createMatchType(payload: Partial<MatchTypeDto>): Observable<string> {
    return this.http.post(API_ENDPOINTS.MATCH_TYPES.BASE, payload, { responseType: 'text' });
  }

  updateMatchType(id: string, payload: Partial<MatchTypeDto>): Observable<string> {
    return this.http.put(API_ENDPOINTS.MATCH_TYPES.BY_ID(id), { ...payload, id }, { responseType: 'text' });
  }

  deleteMatchType(id: string): Observable<string> {
    return this.http.delete(API_ENDPOINTS.MATCH_TYPES.BY_ID(id), { responseType: 'text' });
  }

  // --- Tournament Categories ---
  getTournamentCategories(): Observable<TournamentCategoryDto[]> {
    return this.http
      .get<TournamentCategoryDto[]>(API_ENDPOINTS.TOURNAMENT_CATEGORIES.BASE)
      .pipe(tap((list) => this.tournamentCategories.set(list)));
  }

  createTournamentCategory(payload: Partial<TournamentCategoryDto>): Observable<string> {
    return this.http.post(API_ENDPOINTS.TOURNAMENT_CATEGORIES.BASE, payload, { responseType: 'text' });
  }

  updateTournamentCategory(id: string, payload: Partial<TournamentCategoryDto>): Observable<string> {
    return this.http.put(
      API_ENDPOINTS.TOURNAMENT_CATEGORIES.BY_ID(id),
      { ...payload, id },
      { responseType: 'text' }
    );
  }

  deleteTournamentCategory(id: string): Observable<string> {
    return this.http.delete(API_ENDPOINTS.TOURNAMENT_CATEGORIES.BY_ID(id), { responseType: 'text' });
  }

  // --- Generic Masters (Cities, Extra Types, Wicket Types) ---
  getMastersByType(masterType: string): Observable<MasterLookupDto[]> {
    return this.http.get<MasterLookupDto[]>(API_ENDPOINTS.CRICKET_MASTERS.BY_TYPE(masterType));
  }

  createMaster(masterType: string, payload: Partial<MasterLookupDto>): Observable<string> {
    return this.http.post(API_ENDPOINTS.CRICKET_MASTERS.BY_TYPE(masterType), payload, {
      responseType: 'text',
    });
  }

  updateMaster(
    masterType: string,
    id: string,
    payload: Partial<MasterLookupDto>
  ): Observable<string> {
    return this.http.put(
      API_ENDPOINTS.CRICKET_MASTERS.BY_TYPE_AND_ID(masterType, id),
      { ...payload, id },
      { responseType: 'text' }
    );
  }

  deleteMaster(masterType: string, id: string): Observable<string> {
    return this.http.delete(API_ENDPOINTS.CRICKET_MASTERS.BY_TYPE_AND_ID(masterType, id), {
      responseType: 'text',
    });
  }
}

