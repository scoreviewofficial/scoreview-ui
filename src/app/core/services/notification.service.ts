import { Injectable, inject, computed } from '@angular/core';
import { StorageService } from './storage.service';
import { AppNotification } from '../models/notification.model';
import { Observable, of } from 'rxjs';
import { delay } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private readonly storage = inject(StorageService);

  readonly notifications = this.storage.notifications;
  readonly unreadCount = computed(() => this.notifications().filter((n) => !n.read).length);

  getNotifications(): Observable<AppNotification[]> {
    return of(this.notifications()).pipe(delay(100));
  }

  markAsRead(id: string): void {
    const list = this.notifications();
    const updated = list.map((n) => (n.id === id ? { ...n, read: true } : n));
    this.storage.saveNotifications(updated);
  }

  markAllAsRead(): void {
    const list = this.notifications();
    const updated = list.map((n) => ({ ...n, read: true }));
    this.storage.saveNotifications(updated);
  }

  addNotification(data: Omit<AppNotification, 'id' | 'createdAt' | 'read'>): void {
    const newNotif: AppNotification = {
      ...data,
      id: 'notif_' + Date.now(),
      read: false,
      createdAt: new Date().toISOString()
    };
    this.storage.saveNotifications([newNotif, ...this.notifications()]);
  }
}

