export interface TeamComparison {
  teamAId: string;
  teamAName: string;
  teamBId: string;
  teamBName: string;
  headToHeadMatches: number;
  teamAWins: number;
  teamBWins: number;
  ties: number;
}

export interface OverviewDashboardStats {
  totalTeams: number;
  totalPlayers: number;
  totalTournaments: number;
  totalMatches: number;
  liveMatches: number;
  upcomingMatches: number;
  completedMatches: number;
}

export interface PlayerStatLeader {
  rank: number;
  playerId: string;
  playerName: string;
  teamName: string;
  avatarUrl?: string;
  metricLabel: string;
  metricValue: number | string;
  secondaryLabel?: string;
  secondaryValue?: number | string;
}

