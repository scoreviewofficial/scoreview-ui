import { Injectable, inject } from '@angular/core';
import { StorageService } from './storage.service';
import { Match, MatchStatus, Toss, MatchResult } from '../models/match.model';
import { Observable, of } from 'rxjs';
import { delay, map } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class MatchService {
  private readonly storage = inject(StorageService);

  readonly matches = this.storage.matches;

  getMatches(filter?: {
    tournamentId?: string;
    teamId?: string;
    status?: MatchStatus;
    search?: string;
  }): Observable<Match[]> {
    return of(this.matches()).pipe(
      delay(150),
      map((all) => {
        let result = [...all];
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
      })
    );
  }

  getMatchById(id: string): Observable<Match | undefined> {
    return of(this.matches().find((m) => m.id === id)).pipe(delay(100));
  }

  createMatch(payload: Partial<Match>): Observable<Match> {
    const all = this.matches();
    const teamA = this.storage.teams().find((t) => t.id === payload.teamAId);
    const teamB = this.storage.teams().find((t) => t.id === payload.teamBId);

    const matchId = 'mat_' + Date.now();
    const newMatch: Match = {
      id: matchId,
      title: payload.title || `${teamA?.name || 'Team A'} vs ${teamB?.name || 'Team B'}`,
      tournamentId: payload.tournamentId,
      tournamentName: payload.tournamentName,
      teamAId: payload.teamAId || '',
      teamAName: teamA?.name || payload.teamAName || 'Team A',
      teamAShortName: teamA?.shortName || payload.teamAShortName || 'TA',
      teamALogoUrl: teamA?.logoUrl,
      teamBId: payload.teamBId || '',
      teamBName: teamB?.name || payload.teamBName || 'Team B',
      teamBShortName: teamB?.shortName || payload.teamBShortName || 'TB',
      teamBLogoUrl: teamB?.logoUrl,
      status: payload.status || 'Upcoming',
      scheduledDate: payload.scheduledDate || new Date().toISOString().split('T')[0],
      scheduledTime: payload.scheduledTime || '19:30',
      venue: payload.venue || 'Sports Ground',
      groundName: payload.groundName || '',
      format: payload.format || 'T20',
      totalOvers: payload.totalOvers || 20,
      maxOversPerBowler: payload.maxOversPerBowler || Math.ceil((payload.totalOvers || 20) / 5),
      ballType: payload.ballType || 'Leather',
      pitchType: payload.pitchType || 'Turf',
      officials: payload.officials || { scorer: 'Official Scorer' },
      toss: payload.toss,
      playingXI: payload.playingXI || {
        teamA: teamA?.playerIds.slice(0, 11) || [],
        teamB: teamB?.playerIds.slice(0, 11) || [],
        teamACaptainId: teamA?.captainId,
        teamBCaptainId: teamB?.captainId,
        teamAKeeperId: teamA?.playerIds[4],
        teamBKeeperId: teamB?.playerIds[4]
      },
      currentInningsNumber: 1,
      innings: [
        {
          inningsNumber: 1,
          battingTeamId: payload.teamAId || '',
          battingTeamName: teamA?.name || 'Team A',
          bowlingTeamId: payload.teamBId || '',
          bowlingTeamName: teamB?.name || 'Team B',
          totalRuns: 0,
          wickets: 0,
          overs: 0,
          legalBalls: 0,
          extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalty: 0, total: 0 },
          isCompleted: false,
          battingScores: [],
          bowlingScores: [],
          fallOfWickets: [],
          ballEvents: []
        },
        {
          inningsNumber: 2,
          battingTeamId: payload.teamBId || '',
          battingTeamName: teamB?.name || 'Team B',
          bowlingTeamId: payload.teamAId || '',
          bowlingTeamName: teamA?.name || 'Team A',
          totalRuns: 0,
          wickets: 0,
          overs: 0,
          legalBalls: 0,
          extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalty: 0, total: 0 },
          isCompleted: false,
          battingScores: [],
          bowlingScores: [],
          fallOfWickets: [],
          ballEvents: []
        }
      ],
      createdAt: new Date().toISOString()
    };

    const updated = [newMatch, ...all];
    this.storage.saveMatches(updated);
    return of(newMatch).pipe(delay(200));
  }

  updateMatch(id: string, updates: Partial<Match>): Observable<Match> {
    const all = this.matches();
    const index = all.findIndex((m) => m.id === id);
    if (index === -1) throw new Error('Match not found');

    const updatedMatch: Match = {
      ...all[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };

    const updatedList = [...all];
    updatedList[index] = updatedMatch;
    this.storage.saveMatches(updatedList);
    return of(updatedMatch).pipe(delay(200));
  }

  deleteMatch(id: string): Observable<boolean> {
    const all = this.matches();
    const updated = all.filter((m) => m.id !== id);
    this.storage.saveMatches(updated);
    return of(true).pipe(delay(150));
  }
}

