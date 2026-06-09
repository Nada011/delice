import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class Login {
  showPassword = false;
  isLoading = false;

  isSubmittingForgot = false;
  showForgotModal = false;
  forgotPhase: 'form' | 'confirmation' = 'form';

  modalTitle = '';
  modalMessage = '';

  readonly loginForm;
  readonly forgotForm;

  constructor(
    private readonly fb: FormBuilder,
    private readonly authService: AuthService,
    private readonly router: Router,
    private readonly route: ActivatedRoute
  ) {
    this.loginForm = this.fb.nonNullable.group({
      matriculeOrEmail: ['', [Validators.required]],
      password: ['', [Validators.required]]
    });
    this.forgotForm = this.fb.nonNullable.group({
      email: ['', [Validators.required, Validators.email]]
    });
  }

  login(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.openModal('Validation', 'Veuillez remplir les champs obligatoires.');
      return;
    }

    const { matriculeOrEmail, password } = this.loginForm.getRawValue();
    this.isLoading = true;
    this.authService.login(matriculeOrEmail, password).subscribe({
      next: (response) => {
        this.isLoading = false;
        const effectiveRole = this.resolveRole(response?.role, response?.token);
        if (effectiveRole) {
          localStorage.setItem('delice_role', effectiveRole);
        }
        const allowed = ['ADMIN', 'TECHNICIEN', 'UTILISATEUR'];
        if (!effectiveRole || !allowed.includes(effectiveRole)) {
          this.authService.logout();
          this.openModal('Acces refuse', 'Role non autorise pour cette application.');
          return;
        }
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        if (returnUrl) {
          this.router.navigateByUrl(returnUrl);
          return;
        }
        if (effectiveRole === 'UTILISATEUR') {
          this.router.navigate(['/equipements', 'mes']);
          return;
        }
        if (effectiveRole === 'TECHNICIEN') {
          this.router.navigate(['/dashboard/tech']);
          return;
        }
        if (effectiveRole === 'ADMIN') {
          this.router.navigate(['/dashboard/admin']);
          return;
        }
        this.router.navigate(['/dashboard']);
      },
      error: (error) => {
        this.isLoading = false;
        if (error?.status === 0) {
          this.openModal(
            'Connexion impossible',
            'Backend indisponible. Verifiez que Delice backend tourne sur http://localhost:8080.'
          );
          return;
        }
        if (error?.status === 401 || error?.status === 403) {
          this.openModal('Connexion refusee', "Nom d'utilisateur/email ou mot de passe incorrect.");
          return;
        }
        if (error?.status === 429) {
          const msg = error?.error?.message || 'Trop de tentatives. Reessayez plus tard.';
          this.openModal('Trop de tentatives', msg);
          return;
        }
        const backendMessage =
          error?.error?.message || error?.error?.error || error?.message || 'Erreur inconnue.';
        this.openModal('Erreur', `Echec de connexion: ${backendMessage}`);
      }
    });
  }

  requestPasswordReset(): void {
    this.showForgotModal = true;
    this.forgotForm.reset();
    this.forgotPhase = 'form';
    this.isSubmittingForgot = false;
  }

  submitForgotPassword(): void {
    if (this.forgotForm.invalid) {
      this.forgotForm.markAllAsTouched();
      return;
    }

    const { email } = this.forgotForm.getRawValue();
    this.isSubmittingForgot = true;
    this.forgotPhase = 'form';

    this.authService.forgotPassword(email.trim()).subscribe({
      next: () => {
        this.isSubmittingForgot = false;
        if (!this.showForgotModal) return;
        this.forgotPhase = 'confirmation';
      },
      error: (error) => {
        this.isSubmittingForgot = false;
        if (error?.status === 0) {
          this.openModal(
            'Envoi impossible',
            'Backend indisponible. Verifiez que Delice backend tourne sur http://localhost:8080.'
          );
          return;
        }
        if (error?.status === 429) {
          const msg = error?.error?.message || 'Trop de tentatives. Reessayez plus tard.';
          this.openModal('Trop de tentatives', msg);
          return;
        }
        const backendMessage =
          error?.error?.message || error?.error?.error || error?.message || 'Erreur inconnue.';
        this.openModal('Erreur', `Echec de l'envoi: ${backendMessage}`);
      }
    });
  }

  isFieldInvalid(fieldName: 'matriculeOrEmail' | 'password'): boolean {
    const field = this.loginForm.get(fieldName);
    return !!field && field.invalid && (field.touched || field.dirty);
  }

  isForgotEmailInvalid(): boolean {
    const field = this.forgotForm.get('email');
    return !!field && field.invalid && (field.touched || field.dirty);
  }
// close modal
  closeModal(): void {
    this.modalTitle = '';
    this.modalMessage = '';
  }

  closeForgotModal(): void {
    this.showForgotModal = false;
    this.isSubmittingForgot = false;
    this.forgotPhase = 'form';
  }

  private openModal(title: string, message: string): void {
    this.modalTitle = title;
    this.modalMessage = message;
  }

  private resolveRole(role?: string, token?: string): string {
    const directRole = this.normalizeRole(role);
    if (directRole) {
      return directRole;
    }
    if (!token) {
      return '';
    }

    try {
      const payloadPart = token.split('.')[1];
      if (!payloadPart) {
        return '';
      }
      const normalizedBase64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
      const paddedBase64 = normalizedBase64.padEnd(Math.ceil(normalizedBase64.length / 4) * 4, '=');
      const payload = JSON.parse(atob(paddedBase64)) as { roles?: string[] | string };
      const claimRoles = Array.isArray(payload.roles) ? payload.roles : payload.roles ? [payload.roles] : [];
      for (const claimRole of claimRoles) {
        const parsed = this.normalizeRole(claimRole);
        if (parsed) {
          return parsed;
        }
      }
      return '';
    } catch {
      return '';
    }
  }

  private normalizeRole(role?: string): string {
    if (!role) {
      return '';
    }
    const cleaned = role.replace(/^ROLE_/i, '').trim().toUpperCase();
    if (cleaned === 'USER') {
      return 'UTILISATEUR';
    }
    return cleaned;
  }
}
