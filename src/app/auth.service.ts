import { Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { Api } from './api/api';
import { forgotPassword } from './api/fn/auth-controller/forgot-password';
import { login } from './api/fn/auth-controller/login';
import { resetPassword as resetPasswordApi } from './api/fn/auth-controller/reset-password';
import { AuthResponse } from './api/models';

type LoginResponse = AuthResponse;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly tokenKey = 'delice_token';
  private readonly roleKey = 'delice_role';

  constructor(private readonly api: Api) {}

  login(matriculeOrEmail: string, password: string): Observable<LoginResponse> {
    return this.api.invoke(login, { body: { matriculeOrEmail, usernameOrEmail: matriculeOrEmail, password } }).pipe(
      tap(({ token, role }) => {
        localStorage.setItem(this.tokenKey, token ?? '');
        localStorage.setItem(this.roleKey, role ?? '');
      })
    );
  }

  forgotPassword(email: string): Observable<void> {
    return this.api.invoke(forgotPassword, { body: { email } });
  }

  resetPassword(token: string, newPassword: string): Observable<void> {
    return this.api.invoke(resetPasswordApi, { body: { token, newPassword } });
  }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.roleKey);
  }

  getToken(): string {
    return localStorage.getItem(this.tokenKey) ?? '';
  }

  getRole(): string {
    return localStorage.getItem(this.roleKey) ?? '';
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }
}
