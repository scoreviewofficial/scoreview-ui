import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { NotificationService } from '../../core/services/notification.service';
import { AppNotification } from '../../core/models/notification.model';
import { IconComponent } from '../../shared/components/icon/icon.component';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [CommonModule, RouterModule, IconComponent],
  template: `
    <div class="max-w-3xl mx-auto space-y-6 pb-12">
      <!-- Header -->
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Notifications</h1>
          <p class="text-xs sm:text-sm text-slate-500 font-medium">Match alerts, tournament updates and team registrations</p>
        </div>

        <button
          *ngIf="unreadCount() > 0"
          (click)="markAllAsRead()"
          class="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors"
        >
          Mark all as read
        </button>
      </div>

      <!-- Notifications List -->
      <div class="bg-white rounded-3xl border border-slate-200/90 shadow-xs divide-y divide-slate-100 overflow-hidden">
        <div
          *ngFor="let notif of notifications()"
          (click)="onNotificationClick(notif)"
          class="p-4 sm:p-5 flex items-start gap-4 hover:bg-slate-50/80 transition-colors cursor-pointer"
          [ngClass]="{ 'bg-green-50/20': !notif.read }"
        >
          <div
            class="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
            [ngClass]="getBadgeColor(notif.type)"
          >
            <app-icon [name]="getIconName(notif.type)" [size]="20"></app-icon>
          </div>

          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between gap-2">
              <h4 class="font-extrabold text-xs sm:text-sm text-slate-900 truncate">
                {{ notif.title }}
              </h4>
              <span class="text-[10px] text-slate-400 font-medium whitespace-nowrap">
                {{ notif.createdAt | date:'shortTime' }}
              </span>
            </div>

            <p class="text-xs text-slate-600 mt-1 leading-relaxed">
              {{ notif.message }}
            </p>

            <div class="mt-2 flex items-center gap-2" *ngIf="notif.linkUrl">
              <a [routerLink]="notif.linkUrl" class="text-xs font-bold text-green-600 hover:text-green-700 inline-flex items-center gap-1">
                View Details &rarr;
              </a>
            </div>
          </div>

          <span *ngIf="!notif.read" class="w-2.5 h-2.5 rounded-full bg-green-500 mt-1.5 shrink-0"></span>
        </div>

        <div *ngIf="notifications().length === 0" class="p-12 text-center text-xs text-slate-400">
          No notifications yet. You're completely up to date!
        </div>
      </div>
    </div>
  `
})
export class NotificationsComponent {
  private readonly notifService = inject(NotificationService);

  readonly notifications = this.notifService.notifications;
  readonly unreadCount = this.notifService.unreadCount;

  markAllAsRead(): void {
    this.notifService.markAllAsRead();
  }

  onNotificationClick(notif: AppNotification): void {
    this.notifService.markAsRead(notif.id);
  }

  getIconName(type: string): string {
    switch (type) {
      case 'live_match_started':
        return 'activity';
      case 'match_completed':
        return 'trophy';
      case 'tournament_registration':
        return 'trophy';
      default:
        return 'bell';
    }
  }

  getBadgeColor(type: string): string {
    switch (type) {
      case 'live_match_started':
        return 'bg-red-50 text-red-600';
      case 'match_completed':
        return 'bg-green-50 text-green-600';
      case 'tournament_registration':
        return 'bg-blue-50 text-blue-600';
      default:
        return 'bg-amber-50 text-amber-600';
    }
  }
}

