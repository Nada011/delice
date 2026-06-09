import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const token = authService.getToken();
  const shouldRedirectOn403 = req.method === 'GET';

  if (!token) {
    return next(req).pipe(
      catchError((err) => {
        if (err?.status === 401) {
          authService.logout();
          router.navigate(['/login'], { queryParams: { reason: 'expired' } });
        }
        if (err?.status === 403 && shouldRedirectOn403) {
          router.navigate(['/non-authorise']);
        }
        return throwError(() => err);
      })
    );
  }

  const authReq = req.clone({
    setHeaders: { Authorization: `Bearer ${token}` }
  });

  return next(authReq).pipe(
    catchError((err) => {
      // Session expirée / token invalide
      if (err?.status === 401) {
        const returnUrl = router.url;
        authService.logout();
        router.navigate(['/login'], { queryParams: { reason: 'expired', returnUrl } });
      }
      // Auth OK, mais accès refusé (rôle)
      if (err?.status === 403 && shouldRedirectOn403) {
        router.navigate(['/non-authorise']);
      }
      return throwError(() => err);
    })
  );
};
