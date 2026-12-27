import { Component, inject, computed, signal } from '@angular/core';
import { RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AppSidebarComponent } from './shared/components/sidebar/app-sidebar.component';
import { AppHeaderComponent } from './shared/components/header/app-header.component';
import { MobileBottomNavigationComponent } from './shared/components/mobile-nav/mobile-bottom-nav.component';
import { ToastNotificationComponent } from './shared/components/toast/toast-notification.component';
import { OfflineOverlayComponent } from './shared/components/offline-overlay/offline-overlay.component';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    AppSidebarComponent,
    AppHeaderComponent,
    MobileBottomNavigationComponent,
    ToastNotificationComponent,
    OfflineOverlayComponent
  ],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  private readonly router = inject(Router);

  readonly sidebarCollapsed = signal(false);
  readonly mobileSidebarOpen = signal(false);
  readonly currentUrl = signal(this.router.url);

  readonly isAuthRoute = computed(() => {
    const url = this.currentUrl();
    return url.startsWith('/login') || url.startsWith('/register') || url.startsWith('/forgot-password');
  });

  constructor() {
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.currentUrl.set(event.urlAfterRedirects || event.url);
        this.mobileSidebarOpen.set(false); // Close mobile sidebar on navigate
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
  }
}
