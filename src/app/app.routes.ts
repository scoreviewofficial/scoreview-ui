import { Routes } from '@angular/router';
import { adminGuard } from './core/guards/admin.guard';
import { authGuard } from './core/guards/auth.guard';
import { permissionGuard } from './core/guards/permission.guard';
import { PERMISSIONS } from './core/constants/permissions';

export const routes: Routes = [
  // Auth routes
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/auth/register/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./features/auth/forgot-password/forgot-password.component').then(
        (m) => m.ForgotPasswordComponent
      ),
  },

  // Dashboard
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
  },

  // Admin: Users, Roles & Permissions, Cricket Masters
  {
    path: 'admin/users',
    canActivate: [authGuard, permissionGuard(PERMISSIONS.USERS.VIEW)],
    loadComponent: () =>
      import('./features/admin/users/users-management.component').then(
        (m) => m.UsersManagementComponent
      ),
  },
  {
    path: 'admin/roles',
    canActivate: [authGuard, permissionGuard(PERMISSIONS.ROLES.VIEW)],
    loadComponent: () =>
      import('./features/admin/roles/roles-permissions.component').then(
        (m) => m.RolesPermissionsComponent
      ),
  },
  {
    path: 'admin/masters',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/admin/masters/cricket-masters.component').then(
        (m) => m.CricketMastersComponent
      ),
  },

  // Teams
  {
    path: 'teams',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/teams/team-list/team-list.component').then((m) => m.TeamListComponent),
  },
  {
    path: 'teams/create',
    canActivate: [authGuard, permissionGuard(PERMISSIONS.TEAMS.CREATE)],
    loadComponent: () =>
      import('./features/teams/team-create/team-create.component').then(
        (m) => m.TeamCreateComponent
      ),
  },
  {
    path: 'teams/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/teams/team-detail/team-detail.component').then(
        (m) => m.TeamDetailComponent
      ),
  },
  {
    path: 'teams/:id/edit',
    canActivate: [authGuard, permissionGuard(PERMISSIONS.TEAMS.UPDATE)],
    loadComponent: () =>
      import('./features/teams/team-create/team-create.component').then(
        (m) => m.TeamCreateComponent
      ),
  },

  // Players
  {
    path: 'players',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/players/player-list/player-list.component').then(
        (m) => m.PlayerListComponent
      ),
  },
  {
    path: 'players/create',
    canActivate: [authGuard, permissionGuard(PERMISSIONS.PLAYERS.CREATE)],
    loadComponent: () =>
      import('./features/players/player-create/player-create.component').then(
        (m) => m.PlayerCreateComponent
      ),
  },
  {
    path: 'players/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/players/player-detail/player-detail.component').then(
        (m) => m.PlayerDetailComponent
      ),
  },
  {
    path: 'players/:id/edit',
    canActivate: [authGuard, permissionGuard(PERMISSIONS.PLAYERS.UPDATE)],
    loadComponent: () =>
      import('./features/players/player-create/player-create.component').then(
        (m) => m.PlayerCreateComponent
      ),
  },

  // Tournaments
  {
    path: 'tournaments',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/tournaments/tournament-list/tournament-list.component').then(
        (m) => m.TournamentListComponent
      ),
  },
  {
    path: 'tournaments/create',
    canActivate: [authGuard, permissionGuard(PERMISSIONS.TOURNAMENTS.CREATE)],
    loadComponent: () =>
      import('./features/tournaments/tournament-create/tournament-create.component').then(
        (m) => m.TournamentCreateComponent
      ),
  },
  {
    path: 'tournaments/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/tournaments/tournament-detail/tournament-detail.component').then(
        (m) => m.TournamentDetailComponent
      ),
  },
  {
    path: 'tournaments/:id/edit',
    canActivate: [authGuard, permissionGuard(PERMISSIONS.TOURNAMENTS.UPDATE)],
    loadComponent: () =>
      import('./features/tournaments/tournament-create/tournament-create.component').then(
        (m) => m.TournamentCreateComponent
      ),
  },
  {
    path: 'tournaments/:id/teams',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/tournaments/tournament-detail/tournament-detail.component').then(
        (m) => m.TournamentDetailComponent
      ),
  },
  {
    path: 'tournaments/:id/fixtures',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/tournaments/tournament-detail/tournament-detail.component').then(
        (m) => m.TournamentDetailComponent
      ),
  },
  {
    path: 'tournaments/:id/points-table',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/tournaments/tournament-detail/tournament-detail.component').then(
        (m) => m.TournamentDetailComponent
      ),
  },
  {
    path: 'tournaments/:id/leaderboard',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/tournaments/tournament-detail/tournament-detail.component').then(
        (m) => m.TournamentDetailComponent
      ),
  },

  // Matches
  {
    path: 'matches',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/matches/match-list/match-list.component').then(
        (m) => m.MatchListComponent
      ),
  },
  {
    path: 'matches/create',
    canActivate: [authGuard, permissionGuard(PERMISSIONS.MATCHES.CREATE)],
    loadComponent: () =>
      import('./features/matches/match-create/match-create.component').then(
        (m) => m.MatchCreateComponent
      ),
  },
  {
    path: 'matches/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/matches/match-detail/match-detail.component').then(
        (m) => m.MatchDetailComponent
      ),
  },
  {
    path: 'matches/:id/scorecard',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/matches/match-detail/match-detail.component').then(
        (m) => m.MatchDetailComponent
      ),
  },
  {
    path: 'matches/:id/commentary',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/matches/match-detail/match-detail.component').then(
        (m) => m.MatchDetailComponent
      ),
  },
  {
    path: 'matches/:id/playing-xi',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/matches/match-detail/match-detail.component').then(
        (m) => m.MatchDetailComponent
      ),
  },
  {
    path: 'matches/:id/live-scoring',
    canActivate: [
      authGuard,
      permissionGuard([PERMISSIONS.LIVE_SCORE.CREATE, PERMISSIONS.BALL_BY_BALL.CREATE]),
    ],
    loadComponent: () =>
      import('./features/matches/match-live-scoring/match-live-scoring.component').then(
        (m) => m.MatchLiveScoringComponent
      ),
  },
  {
    path: 'matches/:id/result',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/matches/match-detail/match-detail.component').then(
        (m) => m.MatchDetailComponent
      ),
  },

  // Statistics, Notifications, Profile, Settings
  {
    path: 'statistics',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/statistics/statistics.component').then((m) => m.StatisticsComponent),
  },
  {
    path: 'notifications',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/notifications/notifications.component').then(
        (m) => m.NotificationsComponent
      ),
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/profile/profile.component').then((m) => m.ProfileComponent),
  },
  {
    path: 'settings',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/settings/settings.component').then((m) => m.SettingsComponent),
  },

  // Redirects — send users directly to Matches for the simplest flow
  { path: '', redirectTo: '/matches', pathMatch: 'full' },
  { path: '**', redirectTo: '/matches' },
];
