export type PlayerRole = 'Batter' | 'Bowler' | 'All-rounder' | 'Wicketkeeper';
export type BattingStyle = 'Right-handed' | 'Left-handed';
export type BowlingStyle =
  | 'Right-arm fast'
  | 'Right-arm medium'
  | 'Right-arm spin'
  | 'Left-arm fast'
  | 'Left-arm medium'
  | 'Left-arm spin'
  | 'None';

export interface BattingStats {
  matches: number;
  innings: number;
  runs: number;
  highestScore: number;
  isNotOutHighest?: boolean;
  average: number;
  strikeRate: number;
  fifties: number;
  hundreds: number;
  fours: number;
  sixes: number;
  notOuts: number;
  ballsFaced: number;
}

export interface BowlingStats {
  matches: number;
  overs: number;
  maidens: number;
  wickets: number;
  runsConceded: number;
  economy: number;
  average: number;
  bestBowling: string; // e.g. "4/18"
  fiveWicketHauls: number;
}

export interface FieldingStats {
  catches: number;
  runOuts: number;
  stumpings: number;
}

export interface Player {
  id: string;
  fullName: string;
  photoUrl?: string;
  dateOfBirth?: string;
  gender?: 'Male' | 'Female' | 'Other';
  mobile?: string;
  email?: string;
  city: string;
  state?: string;
  country?: string;
  role: PlayerRole;
  battingStyle: BattingStyle;
  bowlingStyle: BowlingStyle;
  jerseyNumber?: number;
  experienceLevel?: 'Beginner' | 'Club' | 'Semi-Pro' | 'Professional';
  teamId?: string;
  teamName?: string;
  isCaptain?: boolean;
  isViceCaptain?: boolean;
  isWicketKeeper?: boolean;
  battingStats: BattingStats;
  bowlingStats: BowlingStats;
  fieldingStats: FieldingStats;
  createdAt: string;
  updatedAt?: string;
}

