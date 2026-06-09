import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';

export const roleGuard: CanActivateFn = (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const expectedRoles = (route.data?.['roles'] as string[]) ?? [];

  if (!authService.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }

  const currentRole = authService.getRole();
  if (expectedRoles.length > 0 && !expectedRoles.includes(currentRole)) {
    // User is authenticated but does not have the role -> 403 page (or change to redirectTo '/dashboard')
    return router.createUrlTree(['/non-authorise']);
  }

  return true;
};
