import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    path: 'teams/:id',
    renderMode: RenderMode.Client
  },
  {
    path: 'teams/:id/edit',
    renderMode: RenderMode.Client
  },
  {
    path: 'players/:id',
    renderMode: RenderMode.Client
  },
  {
    path: 'players/:id/edit',
    renderMode: RenderMode.Client
  },
  {
    path: 'tournaments/:id',
    renderMode: RenderMode.Client
  },
  {
    path: 'tournaments/:id/edit',
    renderMode: RenderMode.Client
  },
  {
    path: 'tournaments/:id/teams',
    renderMode: RenderMode.Client
  },
  {
    path: 'tournaments/:id/fixtures',
    renderMode: RenderMode.Client
  },
  {
    path: 'tournaments/:id/points-table',
    renderMode: RenderMode.Client
  },
  {
    path: 'tournaments/:id/leaderboard',
    renderMode: RenderMode.Client
  },
  {
    path: 'matches/:id',
    renderMode: RenderMode.Client
  },
  {
    path: 'matches/:id/scorecard',
    renderMode: RenderMode.Client
  },
  {
    path: 'matches/:id/commentary',
    renderMode: RenderMode.Client
  },
  {
    path: 'matches/:id/playing-xi',
    renderMode: RenderMode.Client
  },
  {
    path: 'matches/:id/live-scoring',
    renderMode: RenderMode.Client
  },
  {
    path: 'matches/:id/result',
    renderMode: RenderMode.Client
  },
  {
    path: '**',
    renderMode: RenderMode.Prerender
  }
];
