import { BallType, PitchType } from './tournament.model';
import { Innings } from './scoring.model';

export type MatchStatus = 'Upcoming' | 'Live' | 'Innings Break' | 'Completed' | 'Abandoned';
export type MatchFormat = 'T10' | 'T20' | 'T30' | 'T40' | 'T50' | 'Custom' | 'Test';
export type TossDecision = 'bat' | 'bowl';

export interface MatchOfficials {
  umpire1?: string;
  umpire2?: string;
  scorer?: string;
  referee?: string;
}

export interface Toss {
  winnerId: string;
  winnerName: string;
  decision: TossDecision;
}

export interface PlayingXISquad {
  teamId: string;
  playerIds: string[];
  captainId?: string;
  wicketKeeperId?: string;
}

export interface MatchResult {
  winnerId?: string;
  winnerName?: string;
  isTie?: boolean;
  isNoResult?: boolean;
  margin?: string; // e.g. "Won by 18 runs" or "Won by 6 wickets"
  summary?: string;
  manOfTheMatchId?: string;
  manOfTheMatchName?: string;
  completedAt?: string;
}

export interface Match {
  id: string;
  title: string;
  tournamentId?: string;
  tournamentName?: string;
  teamAId: string;
  teamAName: string;
  teamAShortName: string;
  teamALogoUrl?: string;
  teamBId: string;
  teamBName: string;
  teamBShortName: string;
  teamBLogoUrl?: string;
  status: MatchStatus;
  scheduledDate: string;
  scheduledTime: string;
  venue: string;
  groundName?: string;
  format: MatchFormat;
  totalOvers: number;
  maxOversPerBowler: number;
  ballType: BallType;
  pitchType: PitchType;
  officials: MatchOfficials;
  toss?: Toss;
  playingXI: {
    teamA: string[];
    teamB: string[];
    teamACaptainId?: string;
    teamBCaptainId?: string;
    teamAKeeperId?: string;
    teamBKeeperId?: string;
  };
  currentInningsNumber: 1 | 2;
  innings: [Innings, Innings];
  currentStrikerId?: string;
  currentNonStrikerId?: string;
  currentBowlerId?: string;
  result?: MatchResult;
  createdAt: string;
  updatedAt?: string;
}

