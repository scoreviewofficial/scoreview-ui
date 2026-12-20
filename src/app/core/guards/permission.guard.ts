import { inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../../shared/components/toast/toast-notification.component';

export function permissionGuard(requiredPermissions: string | string[]): CanActivateFn {
  return () => {
    const platformId = inject(PLATFORM_ID);
    if (!isPlatformBrowser(platformId)) {
      return true;
    }

    const authService = inject(AuthService);
    const router = inject(Router);
    const toast = inject(ToastService);

    if (!authService.isAuthenticated()) {
      return router.createUrlTree(['/login']);
    }

    if (authService.isSuperAdmin()) {
      return true;
    }

    const perms = Array.isArray(requiredPermissions)
      ? requiredPermissions
      : [requiredPermissions];

    if (authService.hasAnyPermission(perms)) {
      return true;
    }

    toast.show('You do not have permission to access this screen.', 'error');
    return router.createUrlTree(['/dashboard']);
  };
}

