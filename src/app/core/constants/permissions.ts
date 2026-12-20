/**
 * Backend Permission Constants matching FSHPermissions.cs exactly.
 */

export const PERMISSIONS = {
  DASHBOARD: {
    VIEW: 'Permissions.Dashboard.View',
  },
  USERS: {
    VIEW: 'Permissions.Users.View',
    SEARCH: 'Permissions.Users.Search',
    CREATE: 'Permissions.Users.Create',
    UPDATE: 'Permissions.Users.Update',
    DELETE: 'Permissions.Users.Delete',
    EXPORT: 'Permissions.Users.Export',
  },
  USER_ROLES: {
    VIEW: 'Permissions.UserRoles.View',
    UPDATE: 'Permissions.UserRoles.Update',
  },
  ROLES: {
    VIEW: 'Permissions.Roles.View',
    CREATE: 'Permissions.Roles.Create',
    UPDATE: 'Permissions.Roles.Update',
    DELETE: 'Permissions.Roles.Delete',
  },
  ROLE_CLAIMS: {
    VIEW: 'Permissions.RoleClaims.View',
    UPDATE: 'Permissions.RoleClaims.Update',
  },
  TENANTS: {
    VIEW: 'Permissions.Tenants.View',
    CREATE: 'Permissions.Tenants.Create',
    UPDATE: 'Permissions.Tenants.Update',
    UPGRADE: 'Permissions.Tenants.UpgradeSubscription',
  },
  TOURNAMENTS: {
    VIEW: 'Permissions.Tournaments.View',
    SEARCH: 'Permissions.Tournaments.Search',
    CREATE: 'Permissions.Tournaments.Create',
    UPDATE: 'Permissions.Tournaments.Update',
    DELETE: 'Permissions.Tournaments.Delete',
  },
  TEAMS: {
    VIEW: 'Permissions.Teams.View',
    SEARCH: 'Permissions.Teams.Search',
    CREATE: 'Permissions.Teams.Create',
    UPDATE: 'Permissions.Teams.Update',
    DELETE: 'Permissions.Teams.Delete',
  },
  TOURNAMENT_TEAMS: {
    VIEW: 'Permissions.TournamentTeams.View',
    SEARCH: 'Permissions.TournamentTeams.Search',
    CREATE: 'Permissions.TournamentTeams.Create',
    UPDATE: 'Permissions.TournamentTeams.Update',
    DELETE: 'Permissions.TournamentTeams.Delete',
  },
  PLAYERS: {
    VIEW: 'Permissions.Players.View',
    SEARCH: 'Permissions.Players.Search',
    CREATE: 'Permissions.Players.Create',
    UPDATE: 'Permissions.Players.Update',
    DELETE: 'Permissions.Players.Delete',
  },
  TEAM_PLAYERS: {
    VIEW: 'Permissions.TeamPlayers.View',
    SEARCH: 'Permissions.TeamPlayers.Search',
    CREATE: 'Permissions.TeamPlayers.Create',
    UPDATE: 'Permissions.TeamPlayers.Update',
    DELETE: 'Permissions.TeamPlayers.Delete',
  },
  MATCHES: {
    VIEW: 'Permissions.Matches.View',
    SEARCH: 'Permissions.Matches.Search',
    CREATE: 'Permissions.Matches.Create',
    UPDATE: 'Permissions.Matches.Update',
    DELETE: 'Permissions.Matches.Delete',
  },
  MATCH_PLAYING_XI: {
    VIEW: 'Permissions.MatchPlayingXI.View',
    SEARCH: 'Permissions.MatchPlayingXI.Search',
    CREATE: 'Permissions.MatchPlayingXI.Create',
    UPDATE: 'Permissions.MatchPlayingXI.Update',
    DELETE: 'Permissions.MatchPlayingXI.Delete',
  },
  BALL_BY_BALL: {
    VIEW: 'Permissions.BallByBall.View',
    SEARCH: 'Permissions.BallByBall.Search',
    CREATE: 'Permissions.BallByBall.Create',
    UPDATE: 'Permissions.BallByBall.Update',
    DELETE: 'Permissions.BallByBall.Delete',
  },
  MATCH_INNINGS: {
    VIEW: 'Permissions.MatchInnings.View',
    SEARCH: 'Permissions.MatchInnings.Search',
    CREATE: 'Permissions.MatchInnings.Create',
    UPDATE: 'Permissions.MatchInnings.Update',
    DELETE: 'Permissions.MatchInnings.Delete',
  },
  MATCH_RESULT: {
    VIEW: 'Permissions.MatchResult.View',
    SEARCH: 'Permissions.MatchResult.Search',
    CREATE: 'Permissions.MatchResult.Create',
    UPDATE: 'Permissions.MatchResult.Update',
    DELETE: 'Permissions.MatchResult.Delete',
  },
  MATCH_OFFICIAL: {
    VIEW: 'Permissions.MatchOfficial.View',
    SEARCH: 'Permissions.MatchOfficial.Search',
    CREATE: 'Permissions.MatchOfficial.Create',
    UPDATE: 'Permissions.MatchOfficial.Update',
    DELETE: 'Permissions.MatchOfficial.Delete',
  },
  TOURNAMENT_REGISTRATIONS: {
    VIEW: 'Permissions.TournamentRegistrations.View',
    SEARCH: 'Permissions.TournamentRegistrations.Search',
    CREATE: 'Permissions.TournamentRegistrations.Create',
    UPDATE: 'Permissions.TournamentRegistrations.Update',
    DELETE: 'Permissions.TournamentRegistrations.Delete',
  },
  TEAM_SLOTS: {
    VIEW: 'Permissions.TeamSlots.View',
    SEARCH: 'Permissions.TeamSlots.Search',
    CREATE: 'Permissions.TeamSlots.Create',
    UPDATE: 'Permissions.TeamSlots.Update',
    DELETE: 'Permissions.TeamSlots.Delete',
  },
  TEAM_SLOT_BOOKINGS: {
    VIEW: 'Permissions.TeamSlotBookings.View',
    SEARCH: 'Permissions.TeamSlotBookings.Search',
    CREATE: 'Permissions.TeamSlotBookings.Create',
    UPDATE: 'Permissions.TeamSlotBookings.Update',
    DELETE: 'Permissions.TeamSlotBookings.Delete',
  },
  MATCH_FIXTURES: {
    VIEW: 'Permissions.MatchFixtures.View',
    SEARCH: 'Permissions.MatchFixtures.Search',
    CREATE: 'Permissions.MatchFixtures.Create',
    UPDATE: 'Permissions.MatchFixtures.Update',
    DELETE: 'Permissions.MatchFixtures.Delete',
    GENERATE: 'Permissions.MatchFixtures.Generate',
  },
  MATCH_TOSS: {
    VIEW: 'Permissions.MatchToss.View',
    CREATE: 'Permissions.MatchToss.Create',
    UPDATE: 'Permissions.MatchToss.Update',
    DELETE: 'Permissions.MatchToss.Delete',
  },
  MATCH_COMMENTARY: {
    VIEW: 'Permissions.MatchCommentary.View',
    CREATE: 'Permissions.MatchCommentary.Create',
    UPDATE: 'Permissions.MatchCommentary.Update',
    DELETE: 'Permissions.MatchCommentary.Delete',
  },
  LIVE_SCORE: {
    VIEW: 'Permissions.LiveMatchScore.View',
    SEARCH: 'Permissions.LiveMatchScore.Search',
    CREATE: 'Permissions.LiveMatchScore.Create',
    UPDATE: 'Permissions.LiveMatchScore.Update',
    DELETE: 'Permissions.LiveMatchScore.Delete',
  },
  POINTS_TABLE: {
    VIEW: 'Permissions.TournamentPointsTable.View',
    GENERATE: 'Permissions.TournamentPointsTable.Generate',
  },
  QUALIFICATION: {
    VIEW: 'Permissions.TournamentQualification.View',
    GENERATE: 'Permissions.TournamentQualification.Generate',
  },
  AWARDS: {
    VIEW: 'Permissions.PlayerAwards.View',
    CREATE: 'Permissions.PlayerAwards.Create',
    UPDATE: 'Permissions.PlayerAwards.Update',
    DELETE: 'Permissions.PlayerAwards.Delete',
  },
  HISTORY: {
    VIEW: 'Permissions.CricketHistory.View',
  },
  RANKINGS: {
    VIEW: 'Permissions.CricketRankings.View',
    GENERATE: 'Permissions.CricketRankings.Generate',
    CONFIG_VIEW: 'Permissions.RankingPointsConfig.View',
    CONFIG_CREATE: 'Permissions.RankingPointsConfig.Create',
    CONFIG_UPDATE: 'Permissions.RankingPointsConfig.Update',
    CONFIG_DELETE: 'Permissions.RankingPointsConfig.Delete',
  },
  GROUNDS: {
    VIEW: 'Permissions.Grounds.View',
    CREATE: 'Permissions.Grounds.Create',
    UPDATE: 'Permissions.Grounds.Update',
    DELETE: 'Permissions.Grounds.Delete',
  },
  BALL_TYPES: {
    VIEW: 'Permissions.BallTypes.View',
    CREATE: 'Permissions.BallTypes.Create',
    UPDATE: 'Permissions.BallTypes.Update',
    DELETE: 'Permissions.BallTypes.Delete',
  },
  PITCH_TYPES: {
    VIEW: 'Permissions.PitchTypes.View',
    CREATE: 'Permissions.PitchTypes.Create',
    UPDATE: 'Permissions.PitchTypes.Update',
    DELETE: 'Permissions.PitchTypes.Delete',
  },
  MATCH_TYPES: {
    VIEW: 'Permissions.MatchTypes.View',
    CREATE: 'Permissions.MatchTypes.Create',
    UPDATE: 'Permissions.MatchTypes.Update',
    DELETE: 'Permissions.MatchTypes.Delete',
  },
  TOURNAMENT_CATEGORIES: {
    VIEW: 'Permissions.TournamentCategories.View',
    CREATE: 'Permissions.TournamentCategories.Create',
    UPDATE: 'Permissions.TournamentCategories.Update',
    DELETE: 'Permissions.TournamentCategories.Delete',
  },
  CRICKET_MASTERS: {
    VIEW: 'Permissions.CricketMasters.View',
    CREATE: 'Permissions.CricketMasters.Create',
    UPDATE: 'Permissions.CricketMasters.Update',
    DELETE: 'Permissions.CricketMasters.Delete',
  },
} as const;

export interface RoleTemplate {
  name: string;
  description: string;
  permissions: string[];
}

/**
 * Quick role templates that Admin can create in Role Management
 * matching real-world cricket operations.
 */
export const CRICKET_ROLE_TEMPLATES: RoleTemplate[] = [
  {
    name: 'Captain',
    description: 'Team Captain - manage squad, register for tournaments, book slots, set Playing XI & view all stats.',
    permissions: [
      PERMISSIONS.TOURNAMENTS.VIEW, PERMISSIONS.TOURNAMENTS.SEARCH,
      PERMISSIONS.TEAMS.VIEW, PERMISSIONS.TEAMS.SEARCH, PERMISSIONS.TEAMS.CREATE, PERMISSIONS.TEAMS.UPDATE,
      PERMISSIONS.TOURNAMENT_TEAMS.VIEW, PERMISSIONS.TOURNAMENT_TEAMS.SEARCH,
      PERMISSIONS.PLAYERS.VIEW, PERMISSIONS.PLAYERS.SEARCH, PERMISSIONS.PLAYERS.CREATE, PERMISSIONS.PLAYERS.UPDATE,
      PERMISSIONS.TEAM_PLAYERS.VIEW, PERMISSIONS.TEAM_PLAYERS.SEARCH, PERMISSIONS.TEAM_PLAYERS.CREATE, PERMISSIONS.TEAM_PLAYERS.UPDATE,
      PERMISSIONS.MATCHES.VIEW, PERMISSIONS.MATCHES.SEARCH,
      PERMISSIONS.MATCH_PLAYING_XI.VIEW, PERMISSIONS.MATCH_PLAYING_XI.SEARCH, PERMISSIONS.MATCH_PLAYING_XI.CREATE, PERMISSIONS.MATCH_PLAYING_XI.UPDATE,
      PERMISSIONS.TOURNAMENT_REGISTRATIONS.VIEW, PERMISSIONS.TOURNAMENT_REGISTRATIONS.SEARCH, PERMISSIONS.TOURNAMENT_REGISTRATIONS.CREATE,
      PERMISSIONS.TEAM_SLOTS.VIEW, PERMISSIONS.TEAM_SLOTS.SEARCH,
      PERMISSIONS.TEAM_SLOT_BOOKINGS.VIEW, PERMISSIONS.TEAM_SLOT_BOOKINGS.SEARCH, PERMISSIONS.TEAM_SLOT_BOOKINGS.CREATE,
      PERMISSIONS.BALL_BY_BALL.VIEW, PERMISSIONS.BALL_BY_BALL.SEARCH,
      PERMISSIONS.MATCH_INNINGS.VIEW, PERMISSIONS.MATCH_INNINGS.SEARCH,
      PERMISSIONS.MATCH_RESULT.VIEW, PERMISSIONS.MATCH_RESULT.SEARCH,
      PERMISSIONS.MATCH_TOSS.VIEW, PERMISSIONS.MATCH_COMMENTARY.VIEW,
      PERMISSIONS.LIVE_SCORE.VIEW, PERMISSIONS.LIVE_SCORE.SEARCH,
      PERMISSIONS.POINTS_TABLE.VIEW, PERMISSIONS.AWARDS.VIEW, PERMISSIONS.HISTORY.VIEW, PERMISSIONS.RANKINGS.VIEW,
      PERMISSIONS.GROUNDS.VIEW, PERMISSIONS.BALL_TYPES.VIEW, PERMISSIONS.PITCH_TYPES.VIEW, PERMISSIONS.MATCH_TYPES.VIEW,
      PERMISSIONS.TOURNAMENT_CATEGORIES.VIEW, PERMISSIONS.CRICKET_MASTERS.VIEW,
    ],
  },
  {
    name: 'Scorer',
    description: 'Official Match Scorer - record live ball-by-ball scores, toss, innings, commentary, Playing XI & results.',
    permissions: [
      PERMISSIONS.TOURNAMENTS.VIEW, PERMISSIONS.TOURNAMENTS.SEARCH,
      PERMISSIONS.TEAMS.VIEW, PERMISSIONS.TEAMS.SEARCH,
      PERMISSIONS.PLAYERS.VIEW, PERMISSIONS.PLAYERS.SEARCH,
      PERMISSIONS.TEAM_PLAYERS.VIEW, PERMISSIONS.TEAM_PLAYERS.SEARCH,
      PERMISSIONS.MATCHES.VIEW, PERMISSIONS.MATCHES.SEARCH, PERMISSIONS.MATCHES.UPDATE,
      PERMISSIONS.MATCH_PLAYING_XI.VIEW, PERMISSIONS.MATCH_PLAYING_XI.SEARCH, PERMISSIONS.MATCH_PLAYING_XI.CREATE, PERMISSIONS.MATCH_PLAYING_XI.UPDATE,
      PERMISSIONS.BALL_BY_BALL.VIEW, PERMISSIONS.BALL_BY_BALL.SEARCH, PERMISSIONS.BALL_BY_BALL.CREATE, PERMISSIONS.BALL_BY_BALL.UPDATE, PERMISSIONS.BALL_BY_BALL.DELETE,
      PERMISSIONS.MATCH_INNINGS.VIEW, PERMISSIONS.MATCH_INNINGS.SEARCH, PERMISSIONS.MATCH_INNINGS.CREATE, PERMISSIONS.MATCH_INNINGS.UPDATE,
      PERMISSIONS.MATCH_RESULT.VIEW, PERMISSIONS.MATCH_RESULT.SEARCH, PERMISSIONS.MATCH_RESULT.CREATE, PERMISSIONS.MATCH_RESULT.UPDATE,
      PERMISSIONS.MATCH_TOSS.VIEW, PERMISSIONS.MATCH_TOSS.CREATE, PERMISSIONS.MATCH_TOSS.UPDATE,
      PERMISSIONS.MATCH_COMMENTARY.VIEW, PERMISSIONS.MATCH_COMMENTARY.CREATE, PERMISSIONS.MATCH_COMMENTARY.UPDATE,
      PERMISSIONS.LIVE_SCORE.VIEW, PERMISSIONS.LIVE_SCORE.SEARCH, PERMISSIONS.LIVE_SCORE.CREATE, PERMISSIONS.LIVE_SCORE.UPDATE,
      PERMISSIONS.POINTS_TABLE.VIEW, PERMISSIONS.POINTS_TABLE.GENERATE,
      PERMISSIONS.AWARDS.VIEW, PERMISSIONS.AWARDS.CREATE,
      PERMISSIONS.HISTORY.VIEW, PERMISSIONS.RANKINGS.VIEW,
      PERMISSIONS.GROUNDS.VIEW, PERMISSIONS.BALL_TYPES.VIEW, PERMISSIONS.PITCH_TYPES.VIEW, PERMISSIONS.MATCH_TYPES.VIEW,
      PERMISSIONS.TOURNAMENT_CATEGORIES.VIEW, PERMISSIONS.CRICKET_MASTERS.VIEW,
    ],
  },
  {
    name: 'Player',
    description: 'Cricket Player - view matches, live scores, leaderboards, career stats and rankings.',
    permissions: [
      PERMISSIONS.TOURNAMENTS.VIEW, PERMISSIONS.TOURNAMENTS.SEARCH,
      PERMISSIONS.TEAMS.VIEW, PERMISSIONS.TEAMS.SEARCH,
      PERMISSIONS.PLAYERS.VIEW, PERMISSIONS.PLAYERS.SEARCH,
      PERMISSIONS.MATCHES.VIEW, PERMISSIONS.MATCHES.SEARCH,
      PERMISSIONS.BALL_BY_BALL.VIEW, PERMISSIONS.BALL_BY_BALL.SEARCH,
      PERMISSIONS.MATCH_INNINGS.VIEW, PERMISSIONS.MATCH_RESULT.VIEW,
      PERMISSIONS.MATCH_TOSS.VIEW, PERMISSIONS.MATCH_COMMENTARY.VIEW,
      PERMISSIONS.LIVE_SCORE.VIEW, PERMISSIONS.LIVE_SCORE.SEARCH,
      PERMISSIONS.POINTS_TABLE.VIEW, PERMISSIONS.AWARDS.VIEW, PERMISSIONS.HISTORY.VIEW, PERMISSIONS.RANKINGS.VIEW,
      PERMISSIONS.GROUNDS.VIEW, PERMISSIONS.BALL_TYPES.VIEW, PERMISSIONS.PITCH_TYPES.VIEW, PERMISSIONS.MATCH_TYPES.VIEW,
      PERMISSIONS.TOURNAMENT_CATEGORIES.VIEW, PERMISSIONS.CRICKET_MASTERS.VIEW,
    ],
  },
];

