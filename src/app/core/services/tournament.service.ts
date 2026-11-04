import { Injectable, inject } from '@angular/core';
import { StorageService } from './storage.service';
import {
  Tournament,
  TournamentStatus,
  TournamentFormat,
  PointsTableEntry,
  TournamentLeaderboards
} from '../models/tournament.model';
import { Match } from '../models/match.model';
import { Observable, of } from 'rxjs';
import { delay, map } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class TournamentService {
  private readonly storage = inject(StorageService);

  readonly tournaments = this.storage.tournaments;

  getTournaments(filter?: {
    search?: string;
    status?: TournamentStatus;
    format?: TournamentFormat;
  }): Observable<Tournament[]> {
    return of(this.tournaments()).pipe(
      delay(150),
      map((all) => {
        let result = [...all];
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
      })
    );
  }

  getTournamentById(id: string): Observable<Tournament | undefined> {
    return of(this.tournaments().find((t) => t.id === id)).pipe(delay(100));
  }

  createTournament(payload: Partial<Tournament>): Observable<Tournament> {
    const all = this.tournaments();
    const newTour: Tournament = {
      id: 'tour_' + Date.now(),
      name: payload.name || 'New Tournament',
      logoUrl: payload.logoUrl || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&q=80&w=200',
      bannerUrl: payload.bannerUrl || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&q=80&w=1000',
      description: payload.description || '',
      organizerName: payload.organizerName || 'Cricket Board',
      organizerContact: payload.organizerContact || '',
      category: payload.category || 'Club',
      format: payload.format || 'League + Knockout',
      status: payload.status || 'Upcoming',
      startDate: payload.startDate || new Date().toISOString().split('T')[0],
      endDate: payload.endDate || new Date().toISOString().split('T')[0],
      registrationDeadline: payload.registrationDeadline,
      venue: payload.venue || 'City Sports Complex',
      city: payload.city || 'Mumbai',
      state: payload.state || '',
      country: payload.country || 'India',
      ballType: payload.ballType || 'Leather',
      pitchType: payload.pitchType || 'Turf',
      entryFee: payload.entryFee || 0,
      rules: payload.rules || {
        oversPerInnings: 20,
        maxOversPerBowler: 4,
        playersPerTeam: 11,
        minimumPlayers: 8,
        pointsForWin: 2,
        pointsForTie: 1,
        pointsForNoResult: 1,
        pointsForLoss: 0,
        powerplayOvers: 6
      },
      participatingTeamIds: payload.participatingTeamIds || [],
      pointsTable: [],
      totalMatches: 0,
      completedMatches: 0,
      createdAt: new Date().toISOString()
    };

    // Initialize points table for participating teams
    this.initPointsTableForTeams(newTour);

    const updated = [newTour, ...all];
    this.storage.saveTournaments(updated);
    return of(newTour).pipe(delay(200));
  }

  private initPointsTableForTeams(tour: Tournament): void {
    const teams = this.storage.teams();
    tour.pointsTable = tour.participatingTeamIds.map((teamId) => {
      const team = teams.find((t) => t.id === teamId);
      return {
        teamId,
        teamName: team?.name || 'Team',
        teamShortName: team?.shortName || 'TM',
        teamLogoUrl: team?.logoUrl,
        matchesPlayed: 0,
        wins: 0,
        losses: 0,
        ties: 0,
        noResult: 0,
        points: 0,
        netRunRate: 0.0,
        runsFor: 0,
        oversFor: 0,
        runsAgainst: 0,
        oversAgainst: 0,
        form: []
      };
    });
  }

  updateTournament(id: string, updates: Partial<Tournament>): Observable<Tournament> {
    const all = this.tournaments();
    const index = all.findIndex((t) => t.id === id);
    if (index === -1) throw new Error('Tournament not found');

    const updatedTour: Tournament = {
      ...all[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };

    const updatedList = [...all];
    updatedList[index] = updatedTour;
    this.storage.saveTournaments(updatedList);
    return of(updatedTour).pipe(delay(200));
  }

  deleteTournament(id: string): Observable<boolean> {
    const all = this.tournaments();
    const updated = all.filter((t) => t.id !== id);
    this.storage.saveTournaments(updated);
    return of(true).pipe(delay(150));
  }

  addTeamToTournament(tournamentId: string, teamId: string): Observable<Tournament> {
    const tour = this.tournaments().find((t) => t.id === tournamentId);
    if (!tour) throw new Error('Tournament not found');

    if (!tour.participatingTeamIds.includes(teamId)) {
      const team = this.storage.teams().find((t) => t.id === teamId);
      const newEntry: PointsTableEntry = {
        teamId,
        teamName: team?.name || 'Team',
        teamShortName: team?.shortName || 'TM',
        teamLogoUrl: team?.logoUrl,
        matchesPlayed: 0,
        wins: 0,
        losses: 0,
        ties: 0,
        noResult: 0,
        points: 0,
        netRunRate: 0.0,
        runsFor: 0,
        oversFor: 0,
        runsAgainst: 0,
        oversAgainst: 0,
        form: []
      };

      const updatedTour: Tournament = {
        ...tour,
        participatingTeamIds: [...tour.participatingTeamIds, teamId],
        pointsTable: [...tour.pointsTable, newEntry]
      };
      return this.updateTournament(tournamentId, updatedTour);
    }
    return of(tour);
  }

  removeTeamFromTournament(tournamentId: string, teamId: string): Observable<Tournament> {
    const tour = this.tournaments().find((t) => t.id === tournamentId);
    if (!tour) throw new Error('Tournament not found');

    const updatedTour: Tournament = {
      ...tour,
      participatingTeamIds: tour.participatingTeamIds.filter((id) => id !== teamId),
      pointsTable: tour.pointsTable.filter((e) => e.teamId !== teamId)
    };
    return this.updateTournament(tournamentId, updatedTour);
  }

  generateFixtures(tournamentId: string): Observable<Match[]> {
    const tour = this.tournaments().find((t) => t.id === tournamentId);
    if (!tour) throw new Error('Tournament not found');
    const teams = this.storage.teams().filter((t) => tour.participatingTeamIds.includes(t.id));

    if (teams.length < 2) {
      throw new Error('Need at least 2 teams to generate fixtures');
    }

    const createdMatches: Match[] = [];
    const allMatches = this.storage.matches();
    let matchCount = allMatches.filter((m) => m.tournamentId === tournamentId).length;

    // Round Robin pairs
    for (let i = 0; i < teams.length; i++) {
      for (let j = i + 1; j < teams.length; j++) {
        matchCount++;
        const teamA = teams[i];
        const teamB = teams[j];

        const match: Match = {
          id: 'mat_' + Date.now() + '_' + matchCount,
          title: `Match ${matchCount}: ${teamA.name} vs ${teamB.name}`,
          tournamentId: tour.id,
          tournamentName: tour.name,
          teamAId: teamA.id,
          teamAName: teamA.name,
          teamAShortName: teamA.shortName,
          teamALogoUrl: teamA.logoUrl,
          teamBId: teamB.id,
          teamBName: teamB.name,
          teamBShortName: teamB.shortName,
          teamBLogoUrl: teamB.logoUrl,
          status: 'Upcoming',
          scheduledDate: tour.startDate,
          scheduledTime: '19:30',
          venue: tour.venue,
          format: 'T20',
          totalOvers: tour.rules.oversPerInnings,
          maxOversPerBowler: tour.rules.maxOversPerBowler,
          ballType: tour.ballType,
          pitchType: tour.pitchType,
          officials: { scorer: 'Official Scorer' },
          playingXI: {
            teamA: teamA.playerIds.slice(0, 11),
            teamB: teamB.playerIds.slice(0, 11),
            teamACaptainId: teamA.captainId,
            teamBCaptainId: teamB.captainId
          },
          currentInningsNumber: 1,
          innings: [
            {
              inningsNumber: 1,
              battingTeamId: teamA.id,
              battingTeamName: teamA.name,
              bowlingTeamId: teamB.id,
              bowlingTeamName: teamB.name,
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
              battingTeamId: teamB.id,
              battingTeamName: teamB.name,
              bowlingTeamId: teamA.id,
              bowlingTeamName: teamA.name,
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
        createdMatches.push(match);
      }
    }

    this.storage.saveMatches([...createdMatches, ...allMatches]);
    return of(createdMatches).pipe(delay(200));
  }

  getLeaderboards(tournamentId: string): Observable<TournamentLeaderboards> {
    const players = this.storage.players();
    const sortedBatters = [...players].sort((a, b) => b.battingStats.runs - a.battingStats.runs);
    const sortedBowlers = [...players].sort((a, b) => b.bowlingStats.wickets - a.bowlingStats.wickets);
    const sortedSixes = [...players].sort((a, b) => b.battingStats.sixes - a.battingStats.sixes);
    const sortedFours = [...players].sort((a, b) => b.battingStats.fours - a.battingStats.fours);
    const sortedFielders = [...players].sort((a, b) => b.fieldingStats.catches - a.fieldingStats.catches);
    const sortedHS = [...players].sort((a, b) => b.battingStats.highestScore - a.battingStats.highestScore);
    const sortedEcon = [...players]
      .filter((p) => p.bowlingStats.overs >= 4)
      .sort((a, b) => a.bowlingStats.economy - b.bowlingStats.economy);

    const leaderboards: TournamentLeaderboards = {
      mostRuns: sortedBatters.slice(0, 5).map((p) => ({
        playerId: p.id,
        playerName: p.fullName,
        teamName: p.teamName || 'Team',
        photoUrl: p.photoUrl,
        statValue: p.battingStats.runs,
        matches: p.battingStats.matches,
        extraInfo: `Avg: ${p.battingStats.average} | SR: ${p.battingStats.strikeRate}`
      })),
      mostWickets: sortedBowlers.slice(0, 5).map((p) => ({
        playerId: p.id,
        playerName: p.fullName,
        teamName: p.teamName || 'Team',
        photoUrl: p.photoUrl,
        statValue: p.bowlingStats.wickets,
        matches: p.bowlingStats.matches,
        extraInfo: `Econ: ${p.bowlingStats.economy} | BBI: ${p.bowlingStats.bestBowling}`
      })),
      highestScore: sortedHS.slice(0, 5).map((p) => ({
        playerId: p.id,
        playerName: p.fullName,
        teamName: p.teamName || 'Team',
        photoUrl: p.photoUrl,
        statValue: p.battingStats.highestScore,
        matches: p.battingStats.matches,
        extraInfo: `Runs: ${p.battingStats.runs}`
      })),
      bestEconomy: sortedEcon.slice(0, 5).map((p) => ({
        playerId: p.id,
        playerName: p.fullName,
        teamName: p.teamName || 'Team',
        photoUrl: p.photoUrl,
        statValue: p.bowlingStats.economy.toFixed(2),
        matches: p.bowlingStats.matches,
        extraInfo: `Overs: ${p.bowlingStats.overs} | Wkts: ${p.bowlingStats.wickets}`
      })),
      mostSixes: sortedSixes.slice(0, 5).map((p) => ({
        playerId: p.id,
        playerName: p.fullName,
        teamName: p.teamName || 'Team',
        photoUrl: p.photoUrl,
        statValue: p.battingStats.sixes,
        matches: p.battingStats.matches,
        extraInfo: `Fours: ${p.battingStats.fours}`
      })),
      mostFours: sortedFours.slice(0, 5).map((p) => ({
        playerId: p.id,
        playerName: p.fullName,
        teamName: p.teamName || 'Team',
        photoUrl: p.photoUrl,
        statValue: p.battingStats.fours,
        matches: p.battingStats.matches,
        extraInfo: `Sixes: ${p.battingStats.sixes}`
      })),
      mostCatches: sortedFielders.slice(0, 5).map((p) => ({
        playerId: p.id,
        playerName: p.fullName,
        teamName: p.teamName || 'Team',
        photoUrl: p.photoUrl,
        statValue: p.fieldingStats.catches,
        matches: p.battingStats.matches,
        extraInfo: `Run-outs: ${p.fieldingStats.runOuts}`
      }))
    };

    return of(leaderboards).pipe(delay(100));
  }
}

