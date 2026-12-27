/**
 * Centralized API Endpoints Configuration
 * Single source of truth for all backend Web API endpoints (dotnet-starter-kit).
 * Tenant is always defaulted to 'root' and never exposed on the login screen.
 */

export const API_BASE_URL = 'http://localhost:5050';
export const DEFAULT_TENANT = 'root';

export const API_ENDPOINTS = {
  BASE_URL: API_BASE_URL,
  DEFAULT_TENANT,

  // Authentication & Tokens
  AUTH: {
    TOKEN: `${API_BASE_URL}/api/tokens`,
    REFRESH: `${API_BASE_URL}/api/tokens/refresh`,
    SEND_OTP: `${API_BASE_URL}/api/tokens/send-otp`,
    VERIFY_OTP: `${API_BASE_URL}/api/tokens/verify-otp`,
  },

  // Personal Account
  PERSONAL: {
    PROFILE: `${API_BASE_URL}/api/personal/profile`,
    PERMISSIONS: `${API_BASE_URL}/api/personal/permissions`,
    LOGS: `${API_BASE_URL}/api/personal/logs`,
    CHANGE_PASSWORD: `${API_BASE_URL}/api/personal/change-password`,
  },

  // Identity: Roles
  ROLES: {
    BASE: `${API_BASE_URL}/api/roles`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/roles/${id}`,
    PERMISSIONS: (id: string) => `${API_BASE_URL}/api/roles/${id}/permissions`,
  },

  // Identity: Users
  USERS: {
    BASE: `${API_BASE_URL}/api/users`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/users/${id}`,
    ROLES: (id: string) => `${API_BASE_URL}/api/users/${id}/roles`,
    TOGGLE_STATUS: (id: string) => `${API_BASE_URL}/api/users/${id}/toggle-status`,
    SELF_REGISTER: `${API_BASE_URL}/api/users/self-register`,
    FORGOT_PASSWORD: `${API_BASE_URL}/api/users/forgot-password`,
    RESET_PASSWORD: `${API_BASE_URL}/api/users/reset-password`,
    CONFIRM_EMAIL: `${API_BASE_URL}/api/users/confirm-email`,
    CONFIRM_PHONE: `${API_BASE_URL}/api/users/confirm-phone-number`,
  },

  // Tenants (root-only management)
  TENANTS: {
    BASE: `${API_BASE_URL}/api/tenants`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/tenants/${id}`,
    ACTIVATE: (id: string) => `${API_BASE_URL}/api/tenants/${id}/activate`,
    DEACTIVATE: (id: string) => `${API_BASE_URL}/api/tenants/${id}/deactivate`,
    UPGRADE: (id: string) => `${API_BASE_URL}/api/tenants/${id}/upgrade`,
  },

  // Dashboard
  DASHBOARD: {
    STATS: `${API_BASE_URL}/api/v1/dashboard`,
  },

  // Tournaments & Related
  TOURNAMENTS: {
    BASE: `${API_BASE_URL}/api/v1/tournaments`,
    SEARCH: `${API_BASE_URL}/api/v1/tournaments/search`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/tournaments/${id}`,
    OVERVIEW: (id: string) => `${API_BASE_URL}/api/v1/tournaments/${id}/overview`,
    TEAMS_WITH_PLAYERS: (id: string) => `${API_BASE_URL}/api/v1/tournaments/${id}/teams-with-players`,
  },

  TOURNAMENT_TEAMS: {
    BASE: `${API_BASE_URL}/api/v1/tournamentteams`,
    SEARCH: `${API_BASE_URL}/api/v1/tournamentteams/search`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/tournamentteams/${id}`,
  },

  TOURNAMENT_REGISTRATIONS: {
    BASE: `${API_BASE_URL}/api/v1/tournamentregistrations`,
    SEARCH: `${API_BASE_URL}/api/v1/tournamentregistrations/search`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/tournamentregistrations/${id}`,
    APPROVE: (id: string) => `${API_BASE_URL}/api/v1/tournamentregistrations/${id}/approve`,
    REJECT: (id: string) => `${API_BASE_URL}/api/v1/tournamentregistrations/${id}/reject`,
  },

  TEAM_SLOTS: {
    BASE: `${API_BASE_URL}/api/v1/teamslots`,
    SEARCH: `${API_BASE_URL}/api/v1/teamslots/search`,
    BY_TOURNAMENT: (tournamentId: string) => `${API_BASE_URL}/api/v1/teamslots/tournament/${tournamentId}`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/teamslots/${id}`,
  },

  TEAM_SLOT_BOOKINGS: {
    BASE: `${API_BASE_URL}/api/v1/teamslotbookings`,
    SEARCH: `${API_BASE_URL}/api/v1/teamslotbookings/search`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/teamslotbookings/${id}`,
    CONFIRM: (id: string) => `${API_BASE_URL}/api/v1/teamslotbookings/${id}/confirm`,
    CANCEL: (id: string) => `${API_BASE_URL}/api/v1/teamslotbookings/${id}/cancel`,
  },

  TOURNAMENT_ROUNDS: {
    BASE: `${API_BASE_URL}/api/v1/tournamentrounds`,
    SEARCH: `${API_BASE_URL}/api/v1/tournamentrounds/search`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/tournamentrounds/${id}`,
  },

  TOURNAMENT_GROUPS: {
    BASE: `${API_BASE_URL}/api/v1/tournamentgroups`,
    SEARCH: `${API_BASE_URL}/api/v1/tournamentgroups/search`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/tournamentgroups/${id}`,
  },

  TOURNAMENT_GROUP_TEAMS: {
    BASE: `${API_BASE_URL}/api/v1/tournamentgroupteams`,
    SEARCH: `${API_BASE_URL}/api/v1/tournamentgroupteams/search`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/tournamentgroupteams/${id}`,
  },

  TOURNAMENT_RULES: {
    BASE: `${API_BASE_URL}/api/v1/tournamentrules`,
    SEARCH: `${API_BASE_URL}/api/v1/tournamentrules/search`,
    BY_TOURNAMENT: (tournamentId: string) => `${API_BASE_URL}/api/v1/tournamentrules/tournament/${tournamentId}`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/tournamentrules/${id}`,
  },

  TOURNAMENT_POINTS_CONFIG: {
    BASE: `${API_BASE_URL}/api/v1/tournamentpointsconfig`,
    SEARCH: `${API_BASE_URL}/api/v1/tournamentpointsconfig/search`,
    BY_TOURNAMENT: (tournamentId: string) => `${API_BASE_URL}/api/v1/tournamentpointsconfig/tournament/${tournamentId}`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/tournamentpointsconfig/${id}`,
  },

  TOURNAMENT_POINTS_TABLE: {
    SEARCH: `${API_BASE_URL}/api/v1/tournamentpointstable/search`,
    BY_TOURNAMENT: (tournamentId: string) => `${API_BASE_URL}/api/v1/tournamentpointstable/tournament/${tournamentId}`,
    STANDINGS: (tournamentId: string) => `${API_BASE_URL}/api/v1/tournamentpointstable/tournament/${tournamentId}/standings`,
    RECALCULATE: (tournamentId: string) => `${API_BASE_URL}/api/v1/tournamentpointstable/tournament/${tournamentId}/recalculate`,
  },

  TOURNAMENT_QUALIFICATION: {
    BASE: `${API_BASE_URL}/api/v1/tournamentqualification`,
    SEARCH: `${API_BASE_URL}/api/v1/tournamentqualification/search`,
    GENERATE: `${API_BASE_URL}/api/v1/tournamentqualification/generate`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/tournamentqualification/${id}`,
  },

  // Teams & Team Players
  TEAMS: {
    BASE: `${API_BASE_URL}/api/v1/teams`,
    SEARCH: `${API_BASE_URL}/api/v1/teams/search`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/teams/${id}`,
  },

  TEAM_PLAYERS: {
    BASE: `${API_BASE_URL}/api/v1/teamplayers`,
    SEARCH: `${API_BASE_URL}/api/v1/teamplayers/search`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/teamplayers/${id}`,
  },

  // Players & Awards
  PLAYERS: {
    BASE: `${API_BASE_URL}/api/v1/players`,
    SEARCH: `${API_BASE_URL}/api/v1/players/search`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/players/${id}`,
  },

  PLAYER_AWARDS: {
    BASE: `${API_BASE_URL}/api/v1/playerawards`,
    SEARCH: `${API_BASE_URL}/api/v1/playerawards/search`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/playerawards/${id}`,
  },

  // Matches & Operations
  MATCHES: {
    BASE: `${API_BASE_URL}/api/v1/matches`,
    SEARCH: `${API_BASE_URL}/api/v1/matches/search`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/matches/${id}`,
  },

  MATCH_FIXTURES: {
    BASE: `${API_BASE_URL}/api/v1/matchfixtures`,
    SEARCH: `${API_BASE_URL}/api/v1/matchfixtures/search`,
    GENERATE_GROUP: `${API_BASE_URL}/api/v1/matchfixtures/generate-group-fixtures`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/matchfixtures/${id}`,
  },

  MATCH_SCHEDULES: {
    BASE: `${API_BASE_URL}/api/v1/matchschedules`,
    SEARCH: `${API_BASE_URL}/api/v1/matchschedules/search`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/matchschedules/${id}`,
    RESCHEDULE: (id: string) => `${API_BASE_URL}/api/v1/matchschedules/${id}/reschedule`,
  },

  MATCH_PLAYING_XI: {
    BASE: `${API_BASE_URL}/api/v1/matchplayingxi`,
    SEARCH: `${API_BASE_URL}/api/v1/matchplayingxi/search`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/matchplayingxi/${id}`,
  },

  MATCH_TOSS: {
    BASE: `${API_BASE_URL}/api/v1/matchtoss`,
    SEARCH: `${API_BASE_URL}/api/v1/matchtoss/search`,
    BY_MATCH: (matchId: string) => `${API_BASE_URL}/api/v1/matchtoss/match/${matchId}`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/matchtoss/${id}`,
  },

  MATCH_INNINGS: {
    BASE: `${API_BASE_URL}/api/v1/matchinnings`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/matchinnings/${id}`,
  },

  MATCH_OFFICIAL: {
    BASE: `${API_BASE_URL}/api/v1/matchofficial`,
    SEARCH: `${API_BASE_URL}/api/v1/matchofficial/search`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/matchofficial/${id}`,
  },

  MATCH_RESULT: {
    BASE: `${API_BASE_URL}/api/v1/matchresult`,
    SEARCH: `${API_BASE_URL}/api/v1/matchresult/search`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/matchresult/${id}`,
  },

  MATCH_COMMENTARY: {
    BASE: `${API_BASE_URL}/api/v1/matchcommentary`,
    SEARCH: `${API_BASE_URL}/api/v1/matchcommentary/search`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/matchcommentary/${id}`,
  },

  // Ball by Ball & Live Score
  BALL_BY_BALL: {
    BASE: `${API_BASE_URL}/api/v1/ballbyball`,
    SEARCH: `${API_BASE_URL}/api/v1/ballbyball/search`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/ballbyball/${id}`,
  },

  LIVE_SCORE: {
    SEARCH: `${API_BASE_URL}/api/v1/livescore/search`,
    RECORD_BALL: `${API_BASE_URL}/api/v1/livescore/record-ball`,
    SCOREBOARD: (matchId: string) => `${API_BASE_URL}/api/v1/livescore/match/${matchId}/scoreboard`,
    SCORECARD: (matchId: string) => `${API_BASE_URL}/api/v1/livescore/match/${matchId}/scorecard`,
    RECALCULATE: (matchId: string) => `${API_BASE_URL}/api/v1/livescore/match/${matchId}/recalculate`,
    PLAYER_STATS_SEARCH: `${API_BASE_URL}/api/v1/livescore/player-stats/search`,
    TEAM_STATS_SEARCH: `${API_BASE_URL}/api/v1/livescore/team-stats/search`,
  },

  // History & Statistics
  CRICKET_HISTORY: {
    PLAYER_CAREER: (playerId: string) => `${API_BASE_URL}/api/v1/crickethistory/players/${playerId}/career`,
    PLAYER_MATCHES: (playerId: string) => `${API_BASE_URL}/api/v1/crickethistory/players/${playerId}/matches`,
    TEAM_STATS: (teamId: string) => `${API_BASE_URL}/api/v1/crickethistory/teams/${teamId}/stats`,
    TEAM_MATCHES: (teamId: string) => `${API_BASE_URL}/api/v1/crickethistory/teams/${teamId}/matches`,
    TOURNAMENT_LEADERBOARDS: (tournamentId: string) => `${API_BASE_URL}/api/v1/crickethistory/tournaments/${tournamentId}/leaderboards`,
  },

  // Rankings
  CRICKET_RANKINGS: {
    CONFIG: `${API_BASE_URL}/api/v1/cricketrankings/config`,
    CONFIG_BY_ID: (id: string) => `${API_BASE_URL}/api/v1/cricketrankings/config/${id}`,
    PLAYERS: `${API_BASE_URL}/api/v1/cricketrankings/players`,
    TEAMS: `${API_BASE_URL}/api/v1/cricketrankings/teams`,
    MATCH: (matchId: string) => `${API_BASE_URL}/api/v1/cricketrankings/matches/${matchId}`,
    MATCH_RECALCULATE: (matchId: string) => `${API_BASE_URL}/api/v1/cricketrankings/matches/${matchId}/recalculate`,
    TOURNAMENT: (tournamentId: string) => `${API_BASE_URL}/api/v1/cricketrankings/tournaments/${tournamentId}`,
    TOURNAMENT_RECALCULATE: (tournamentId: string) => `${API_BASE_URL}/api/v1/cricketrankings/tournaments/${tournamentId}/recalculate`,
  },

  // Cricket Masters & Lookups
  GROUNDS: {
    BASE: `${API_BASE_URL}/api/v1/grounds`,
    SEARCH: `${API_BASE_URL}/api/v1/grounds/search`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/grounds/${id}`,
  },

  BALL_TYPES: {
    BASE: `${API_BASE_URL}/api/v1/balltypes`,
    SEARCH: `${API_BASE_URL}/api/v1/balltypes/search`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/balltypes/${id}`,
  },

  PITCH_TYPES: {
    BASE: `${API_BASE_URL}/api/v1/pitchtypes`,
    SEARCH: `${API_BASE_URL}/api/v1/pitchtypes/search`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/pitchtypes/${id}`,
  },

  MATCH_TYPES: {
    BASE: `${API_BASE_URL}/api/v1/matchtypes`,
    SEARCH: `${API_BASE_URL}/api/v1/matchtypes/search`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/matchtypes/${id}`,
  },

  TOURNAMENT_CATEGORIES: {
    BASE: `${API_BASE_URL}/api/v1/tournamentcategories`,
    SEARCH: `${API_BASE_URL}/api/v1/tournamentcategories/search`,
    BY_ID: (id: string) => `${API_BASE_URL}/api/v1/tournamentcategories/${id}`,
  },

  CRICKET_MASTERS: {
    ALL: `${API_BASE_URL}/api/v1/cricketmasters/all`,
    CITIES: `${API_BASE_URL}/api/v1/cricketmasters/cities`,
    CITY_BY_ID: (id: string) => `${API_BASE_URL}/api/v1/cricketmasters/cities/${id}`,
    EXTRA_TYPES: `${API_BASE_URL}/api/v1/cricketmasters/extra-types`,
    EXTRA_TYPE_BY_ID: (id: string) => `${API_BASE_URL}/api/v1/cricketmasters/extra-types/${id}`,
    WICKET_TYPES: `${API_BASE_URL}/api/v1/cricketmasters/wicket-types`,
    WICKET_TYPE_BY_ID: (id: string) => `${API_BASE_URL}/api/v1/cricketmasters/wicket-types/${id}`,
    BY_TYPE: (masterType: string) => `${API_BASE_URL}/api/v1/cricketmasters/${masterType}`,
    BY_TYPE_AND_ID: (masterType: string, id: string) => `${API_BASE_URL}/api/v1/cricketmasters/${masterType}/${id}`,
  },
} as const;

export type ApiEndpoints = typeof API_ENDPOINTS;
