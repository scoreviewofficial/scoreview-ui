export type ExtraType = 'none' | 'wide' | 'no-ball' | 'bye' | 'leg-bye' | 'penalty';

export type DismissalType =
  | 'bowled'
  | 'caught'
  | 'lbw'
  | 'run-out'
  | 'stumped'
  | 'hit-wicket'
  | 'retired-out'
  | 'retired-hurt'
  | 'obstructing-the-field';

export interface WicketDetails {
  type: DismissalType;
  playerOutId: string;
  playerOutName: string;
  bowlerId?: string;
  bowlerName?: string;
  fielderId?: string;
  fielderName?: string;
  commentary?: string;
}

export interface BallEvent {
  id: string;
  matchId: string;
  inningsNumber: 1 | 2;
  overNumber: number; // 0-based or 1-based (e.g. over 0, ball 1 => 0.1)
  ballInOver: number; // 1 to 6 (for legal balls)
  strikerId: string;
  strikerName: string;
  nonStrikerId: string;
  nonStrikerName: string;
  bowlerId: string;
  bowlerName: string;
  runsBat: number;
  runsExtra: number;
  extraType: ExtraType;
  isLegalBall: boolean;
  isBoundaryFour: boolean;
  isBoundarySix: boolean;
  isWicket: boolean;
  wicket?: WicketDetails;
  commentary: string;
  displayBall: string; // e.g. "0", "1", "4", "6", "Wd", "Nb", "W", "1+Wd"
  timestamp: string;
  stateSnapshot?: string; // serialized snapshot for bulletproof undo
}

export interface BattingScorecardItem {
  playerId: string;
  playerName: string;
  isCaptain?: boolean;
  isWicketKeeper?: boolean;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  isOut: boolean;
  isCurrentlyBatting: boolean;
  isStriker?: boolean;
  dismissal?: string; // e.g., "b Bumrah", "c Rohit b Shami", "not out"
  order: number;
}

export interface BowlingScorecardItem {
  playerId: string;
  playerName: string;
  overs: number; // e.g. 3.4
  balls: number; // total legal balls bowled
  maidens: number;
  runs: number;
  wickets: number;
  economy: number;
  wides: number;
  noBalls: number;
  dots: number;
  isCurrentlyBowling?: boolean;
}

export interface FallOfWicket {
  wicketNumber: number;
  runs: number;
  overs: string; // e.g. "4.2"
  playerOutName: string;
  playerId: string;
}

export interface ExtrasSummary {
  wides: number;
  noBalls: number;
  byes: number;
  legByes: number;
  penalty: number;
  total: number;
}

export interface Innings {
  inningsNumber: 1 | 2;
  battingTeamId: string;
  battingTeamName: string;
  bowlingTeamId: string;
  bowlingTeamName: string;
  totalRuns: number;
  wickets: number;
  overs: number; // decimal notation: e.g. 14.3
  legalBalls: number;
  extras: ExtrasSummary;
  target?: number;
  isCompleted: boolean;
  declared?: boolean;
  battingScores: BattingScorecardItem[];
  bowlingScores: BowlingScorecardItem[];
  fallOfWickets: FallOfWicket[];
  ballEvents: BallEvent[];
}

