export type NotificationType =
  | 'match_scheduled'
  | 'match_rescheduled'
  | 'match_starting_soon'
  | 'live_match_started'
  | 'match_completed'
  | 'tournament_registration'
  | 'team_added'
  | 'player_added';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  linkUrl?: string;
  entityId?: string;
  entityType?: 'match' | 'tournament' | 'team' | 'player';
}

