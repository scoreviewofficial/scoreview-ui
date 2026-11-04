import { Player } from './player.model';

export type TeamCategory = 'Club' | 'Corporate' | 'Academy' | 'College' | 'School' | 'Open';

export interface TeamMember {
  playerId: string;
  player?: Player;
  jerseyNumber?: number;
  role: 'Captain' | 'Vice-Captain' | 'Wicketkeeper' | 'Player';
  joinedAt: string;
}

export interface TeamStats {
  matches: number;
  wins: number;
  losses: number;
  ties: number;
  noResults: number;
  highestScore: number;
  lowestScore: number;
  averageRuns: number;
  winPercentage: number;
}

export interface Team {
  id: string;
  name: string;
  shortName: string;
  logoUrl?: string;
  city: string;
  state?: string;
  country?: string;
  category: TeamCategory;
  description?: string;
  captainId?: string;
  captainName?: string;
  viceCaptainId?: string;
  viceCaptainName?: string;
  coachName?: string;
  contactNumber?: string;
  teamColor?: string;
  homeGround?: string;
  playerIds: string[];
  members?: TeamMember[];
  stats: TeamStats;
  createdAt: string;
  updatedAt?: string;
}

