import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, catchError, filter, switchMap, take, throwError } from 'rxjs';
import { TokenService } from '../services/token.service';
import { StorageService } from '../services/storage.service';
import { API_ENDPOINTS, DEFAULT_TENANT } from '../constants/api-endpoints';

let isRefreshing = false;
const refreshTokenSubject = new BehaviorSubject<string | null>(null);

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const tokenService = inject(TokenService);
  const storage = inject(StorageService);
  const router = inject(Router);

  const isApiRequest =
    req.url.startsWith(API_ENDPOINTS.BASE_URL) ||
    req.url.startsWith('/api/');

  if (!isApiRequest) {
    return next(req);
  }

  let headers = req.headers;

  // Always send tenant: root header
  if (!headers.has('tenant')) {
    headers = headers.set('tenant', DEFAULT_TENANT);
  }

  if (!headers.has('accept')) {
    headers = headers.set('accept', 'application/json');
  }

  const isAuthEndpoint =
    req.url === API_ENDPOINTS.AUTH.TOKEN ||
    req.url === API_ENDPOINTS.AUTH.REFRESH ||
    req.url.endsWith('/api/tokens') ||
    req.url.endsWith('/api/tokens/refresh') ||
    req.url.endsWith('/api/users/self-register') ||
    req.url.endsWith('/api/users/forgot-password') ||
    req.url.endsWith('/api/users/reset-password');

  const token = tokenService.getAccessToken();
  if (token && !isAuthEndpoint && !headers.has('Authorization')) {
    headers = headers.set('Authorization', `Bearer ${token}`);
  }

  const clonedReq = req.clone({ headers });

  return next(clonedReq).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401 && !isAuthEndpoint) {
        const refreshToken = tokenService.getRefreshToken();
        if (!refreshToken) {
          tokenService.clearTokens();
          storage.saveUser(null);
          router.navigate(['/login']);
          return throwError(() => error);
        }

        if (!isRefreshing) {
          isRefreshing = true;
          refreshTokenSubject.next(null);

          return tokenService.refreshToken().pipe(
            switchMap((newTokenResponse) => {
              isRefreshing = false;
              refreshTokenSubject.next(newTokenResponse.token);
              const retryReq = req.clone({
                headers: req.headers
                  .set('tenant', DEFAULT_TENANT)
                  .set('Authorization', `Bearer ${newTokenResponse.token}`)
              });
              return next(retryReq);
            }),
            catchError((refreshErr) => {
              isRefreshing = false;
              refreshTokenSubject.next(null);
              tokenService.clearTokens();
              storage.saveUser(null);
              router.navigate(['/login']);
              return throwError(() => refreshErr);
            })
          );
        }

        // Wait for ongoing refresh to complete, then retry queued request
        return refreshTokenSubject.pipe(
          filter((newToken): newToken is string => !!newToken),
          take(1),
          switchMap((newToken) => {
            const retryReq = req.clone({
              headers: req.headers
                .set('tenant', DEFAULT_TENANT)
                .set('Authorization', `Bearer ${newToken}`)
            });
            return next(retryReq);
          })
        );
      }

      return throwError(() => error);
    })
  );
};
