import { Injectable, inject } from '@angular/core';
import { StorageService } from './storage.service';
import { Team, TeamCategory } from '../models/team.model';
import { Observable, of } from 'rxjs';
import { delay, map } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class TeamService {
  private readonly storage = inject(StorageService);

  readonly teams = this.storage.teams;

  getTeams(filter?: { search?: string; city?: string; category?: TeamCategory }): Observable<Team[]> {
    return of(this.teams()).pipe(
      delay(150),
      map((allTeams) => {
        let result = [...allTeams];
        if (filter?.search) {
          const s = filter.search.toLowerCase();
          result = result.filter(
            (t) =>
              t.name.toLowerCase().includes(s) ||
              t.shortName.toLowerCase().includes(s) ||
              t.city.toLowerCase().includes(s)
          );
        }
        if (filter?.city) {
          result = result.filter((t) => t.city.toLowerCase() === filter.city!.toLowerCase());
        }
        if (filter?.category) {
          result = result.filter((t) => t.category === filter.category);
        }
        return result;
      })
    );
  }

  getTeamById(id: string): Observable<Team | undefined> {
    return of(this.teams().find((t) => t.id === id)).pipe(delay(100));
  }

  createTeam(payload: Partial<Team>): Observable<Team> {
    const all = this.teams();
    const newTeam: Team = {
      id: 'team_' + Date.now(),
      name: payload.name || 'New Team',
      shortName: payload.shortName?.toUpperCase() || 'NT',
      logoUrl: payload.logoUrl || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&q=80&w=150',
      city: payload.city || 'Mumbai',
      state: payload.state || '',
      country: payload.country || 'India',
      category: payload.category || 'Club',
      description: payload.description || '',
      captainId: payload.captainId,
      captainName: payload.captainName,
      viceCaptainId: payload.viceCaptainId,
      viceCaptainName: payload.viceCaptainName,
      coachName: payload.coachName || '',
      contactNumber: payload.contactNumber || '',
      teamColor: payload.teamColor || '#16A34A',
      homeGround: payload.homeGround || '',
      playerIds: payload.playerIds || [],
      stats: {
        matches: 0,
        wins: 0,
        losses: 0,
        ties: 0,
        noResults: 0,
        highestScore: 0,
        lowestScore: 0,
        averageRuns: 0,
        winPercentage: 0
      },
      createdAt: new Date().toISOString()
    };

    const updated = [newTeam, ...all];
    this.storage.saveTeams(updated);
    return of(newTeam).pipe(delay(200));
  }

  updateTeam(id: string, updates: Partial<Team>): Observable<Team> {
    const all = this.teams();
    const index = all.findIndex((t) => t.id === id);
    if (index === -1) throw new Error('Team not found');

    const updatedTeam: Team = {
      ...all[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };

    const updatedList = [...all];
    updatedList[index] = updatedTeam;
    this.storage.saveTeams(updatedList);
    return of(updatedTeam).pipe(delay(200));
  }

  deleteTeam(id: string): Observable<boolean> {
    const all = this.teams();
    const updated = all.filter((t) => t.id !== id);
    this.storage.saveTeams(updated);
    return of(true).pipe(delay(150));
  }

  addPlayerToTeam(teamId: string, playerId: string): Observable<Team> {
    const all = this.teams();
    const team = all.find((t) => t.id === teamId);
    if (!team) throw new Error('Team not found');

    if (!team.playerIds.includes(playerId)) {
      const updatedTeam = {
        ...team,
        playerIds: [...team.playerIds, playerId]
      };
      return this.updateTeam(teamId, updatedTeam);
    }
    return of(team);
  }

  removePlayerFromTeam(teamId: string, playerId: string): Observable<Team> {
    const all = this.teams();
    const team = all.find((t) => t.id === teamId);
    if (!team) throw new Error('Team not found');

    const updatedTeam = {
      ...team,
      playerIds: team.playerIds.filter((id) => id !== playerId),
      captainId: team.captainId === playerId ? undefined : team.captainId,
      viceCaptainId: team.viceCaptainId === playerId ? undefined : team.viceCaptainId
    };
    return this.updateTeam(teamId, updatedTeam);
  }
}

