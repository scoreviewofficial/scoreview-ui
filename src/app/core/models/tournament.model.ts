export type TournamentStatus = 'Upcoming' | 'Registration Open' | 'Ongoing' | 'Completed' | 'Cancelled';
export type TournamentFormat = 'League' | 'Knockout' | 'League + Knockout' | 'Round Robin' | 'Group Stage + Knockout';
export type BallType = 'Leather' | 'Tennis' | 'Synthetic' | 'Tape Ball';
export type PitchType = 'Turf' | 'Matting' | 'Astro Turf' | 'Cement' | 'Clay';

export interface TournamentRules {
  oversPerInnings: number;
  maxOversPerBowler: number;
  playersPerTeam: number;
  minimumPlayers: number;
  pointsForWin: number;
  pointsForTie: number;
  pointsForNoResult: number;
  pointsForLoss: number;
  powerplayOvers?: number;
}

export interface PointsTableEntry {
  teamId: string;
  teamName: string;
  teamShortName?: string;
  teamLogoUrl?: string;
  matchesPlayed: number;
  wins: number;
  losses: number;
  ties: number;
  noResult: number;
  points: number;
  netRunRate: number;
  runsFor: number;
  oversFor: number;
  runsAgainst: number;
  oversAgainst: number;
  form?: ('W' | 'L' | 'T' | 'NR')[];
}

export interface LeaderboardItem {
  playerId: string;
  playerName: string;
  teamName: string;
  photoUrl?: string;
  statValue: number | string;
  matches: number;
  extraInfo?: string;
}

export interface TournamentLeaderboards {
  mostRuns: LeaderboardItem[];
  mostWickets: LeaderboardItem[];
  highestScore: LeaderboardItem[];
  bestEconomy: LeaderboardItem[];
  mostSixes: LeaderboardItem[];
  mostFours: LeaderboardItem[];
  mostCatches: LeaderboardItem[];
}

export interface Tournament {
  id: string;
  name: string;
  logoUrl?: string;
  bannerUrl?: string;
  description?: string;
  organizerName: string;
  organizerContact?: string;
  category: string;
  format: TournamentFormat;
  status: TournamentStatus;
  startDate: string;
  endDate: string;
  registrationDeadline?: string;
  venue: string;
  city: string;
  state?: string;
  country?: string;
  ballType: BallType;
  pitchType: PitchType;
  entryFee?: number;
  rules: TournamentRules;
  participatingTeamIds: string[];
  groups?: { name: string; teamIds: string[] }[];
  pointsTable: PointsTableEntry[];
  totalMatches: number;
  completedMatches: number;
  createdAt: string;
  updatedAt?: string;
}

