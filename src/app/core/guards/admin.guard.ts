import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../../shared/components/toast/toast-notification.component';

export const adminGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  if (authService.isSuperAdmin()) {
    return true;
  }

  toast.show('Access restricted: Super Admin privileges are required to perform this action.', 'error');
  router.navigate(['/dashboard']);
  return false;
};

