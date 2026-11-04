import { Routes } from '@angular/router';
import { adminGuard } from './core/guards/admin.guard';

export const routes: Routes = [
  // Auth routes
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login.component').then((m) => m.LoginComponent)
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/auth/register/register.component').then((m) => m.RegisterComponent)
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./features/auth/forgot-password/forgot-password.component').then(
        (m) => m.ForgotPasswordComponent
      )
  },

  // Dashboard
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent)
  },

  // Teams
  {
    path: 'teams',
    loadComponent: () =>
      import('./features/teams/team-list/team-list.component').then((m) => m.TeamListComponent)
  },
  {
    path: 'teams/create',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/teams/team-create/team-create.component').then(
        (m) => m.TeamCreateComponent
      )
  },
  {
    path: 'teams/:id',
    loadComponent: () =>
      import('./features/teams/team-detail/team-detail.component').then(
        (m) => m.TeamDetailComponent
      )
  },
  {
    path: 'teams/:id/edit',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/teams/team-create/team-create.component').then(
        (m) => m.TeamCreateComponent
      )
  },

  // Players
  {
    path: 'players',
    loadComponent: () =>
      import('./features/players/player-list/player-list.component').then(
        (m) => m.PlayerListComponent
      )
  },
  {
    path: 'players/create',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/players/player-create/player-create.component').then(
        (m) => m.PlayerCreateComponent
      )
  },
  {
    path: 'players/:id',
    loadComponent: () =>
      import('./features/players/player-detail/player-detail.component').then(
        (m) => m.PlayerDetailComponent
      )
  },
  {
    path: 'players/:id/edit',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/players/player-create/player-create.component').then(
        (m) => m.PlayerCreateComponent
      )
  },

  // Tournaments
  {
    path: 'tournaments',
    loadComponent: () =>
      import('./features/tournaments/tournament-list/tournament-list.component').then(
        (m) => m.TournamentListComponent
      )
  },
  {
    path: 'tournaments/create',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/tournaments/tournament-create/tournament-create.component').then(
        (m) => m.TournamentCreateComponent
      )
  },
  {
    path: 'tournaments/:id',
    loadComponent: () =>
      import('./features/tournaments/tournament-detail/tournament-detail.component').then(
        (m) => m.TournamentDetailComponent
      )
  },
  {
    path: 'tournaments/:id/edit',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/tournaments/tournament-create/tournament-create.component').then(
        (m) => m.TournamentCreateComponent
      )
  },
  {
    path: 'tournaments/:id/teams',
    loadComponent: () =>
      import('./features/tournaments/tournament-detail/tournament-detail.component').then(
        (m) => m.TournamentDetailComponent
      )
  },
  {
    path: 'tournaments/:id/fixtures',
    loadComponent: () =>
      import('./features/tournaments/tournament-detail/tournament-detail.component').then(
        (m) => m.TournamentDetailComponent
      )
  },
  {
    path: 'tournaments/:id/points-table',
    loadComponent: () =>
      import('./features/tournaments/tournament-detail/tournament-detail.component').then(
        (m) => m.TournamentDetailComponent
      )
  },
  {
    path: 'tournaments/:id/leaderboard',
    loadComponent: () =>
      import('./features/tournaments/tournament-detail/tournament-detail.component').then(
        (m) => m.TournamentDetailComponent
      )
  },

  // Matches
  {
    path: 'matches',
    loadComponent: () =>
      import('./features/matches/match-list/match-list.component').then(
        (m) => m.MatchListComponent
      )
  },
  {
    path: 'matches/create',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/matches/match-create/match-create.component').then(
        (m) => m.MatchCreateComponent
      )
  },
  {
    path: 'matches/:id',
    loadComponent: () =>
      import('./features/matches/match-detail/match-detail.component').then(
        (m) => m.MatchDetailComponent
      )
  },
  {
    path: 'matches/:id/scorecard',
    loadComponent: () =>
      import('./features/matches/match-detail/match-detail.component').then(
        (m) => m.MatchDetailComponent
      )
  },
  {
    path: 'matches/:id/commentary',
    loadComponent: () =>
      import('./features/matches/match-detail/match-detail.component').then(
        (m) => m.MatchDetailComponent
      )
  },
  {
    path: 'matches/:id/playing-xi',
    loadComponent: () =>
      import('./features/matches/match-detail/match-detail.component').then(
        (m) => m.MatchDetailComponent
      )
  },
  {
    path: 'matches/:id/live-scoring',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/matches/match-live-scoring/match-live-scoring.component').then(
        (m) => m.MatchLiveScoringComponent
      )
  },
  {
    path: 'matches/:id/result',
    loadComponent: () =>
      import('./features/matches/match-detail/match-detail.component').then(
        (m) => m.MatchDetailComponent
      )
  },

  // Statistics, Notifications, Profile, Settings
  {
    path: 'statistics',
    loadComponent: () =>
      import('./features/statistics/statistics.component').then((m) => m.StatisticsComponent)
  },
  {
    path: 'notifications',
    loadComponent: () =>
      import('./features/notifications/notifications.component').then(
        (m) => m.NotificationsComponent
      )
  },
  {
    path: 'profile',
    loadComponent: () =>
      import('./features/profile/profile.component').then((m) => m.ProfileComponent)
  },
  {
    path: 'settings',
    loadComponent: () =>
      import('./features/settings/settings.component').then((m) => m.SettingsComponent)
  },

  // Redirects
  { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
  { path: '**', redirectTo: '/dashboard' }
];
