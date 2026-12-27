import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Injectable({
  providedIn: 'root',
})
export class NetworkStatusService {
  private readonly platformId = inject(PLATFORM_ID);

  readonly isOnline = signal<boolean>(true);
  readonly networkError = signal<boolean>(false);

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      this.isOnline.set(navigator.onLine);

      window.addEventListener('online', () => {
        this.isOnline.set(true);
        this.networkError.set(false);
      });

      window.addEventListener('offline', () => {
        this.isOnline.set(false);
      });
    }
  }

  setNetworkError(hasError: boolean): void {
    this.networkError.set(hasError);
  }

  retry(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    if (navigator.onLine) {
      this.isOnline.set(true);
      this.networkError.set(false);
      window.location.reload();
    } else {
      this.isOnline.set(false);
    }
  }
}
