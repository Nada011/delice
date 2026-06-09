import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../auth.service';

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const pwd = group.get('newPassword')?.value;
  const confirm = group.get('confirmPassword')?.value;
  if (!pwd || !confirm) return null;
  return pwd === confirm ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './reset-password.html',
  styleUrl: './reset-password.css'
})
export class ResetPassword implements OnInit {
  token = '';
  showPassword = false;
  showConfirm = false;
  isSubmitting = false;
  successMessage = '';
  modalTitle = '';
  modalMessage = '';

  readonly form;

  constructor(
    private readonly fb: FormBuilder,
    private readonly authService: AuthService,
    private readonly route: ActivatedRoute,
    private readonly router: Router
  ) {
    this.form = this.fb.nonNullable.group(
      {
        newPassword: ['', [Validators.required, Validators.minLength(8)]],
        confirmPassword: ['', [Validators.required]]
      },
      { validators: passwordsMatch }
    );
  }

  ngOnInit(): void {
    this.token = (this.route.snapshot.queryParamMap.get('token') ?? '').trim();
    if (!this.token) {
      this.openModal('Lien invalide', 'Le lien de reinitialisation est incomplet ou expire. Demandez un nouveau lien.');
    }
  }

  submit(): void {
    if (!this.token) {
      this.openModal('Lien invalide', 'Token manquant. Utilisez le lien recu par e-mail.');
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { newPassword } = this.form.getRawValue();
    this.isSubmitting = true;
    this.authService.resetPassword(this.token, newPassword).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.successMessage =
          'Mot de passe mis a jour. Vous pouvez vous connecter avec votre nouveau mot de passe.';
        this.form.disable();
      },
      error: (err) => {
        this.isSubmitting = false;
        if (err?.status === 0) {
          this.openModal(
            'Erreur',
            'Backend indisponible. Verifiez que le serveur tourne sur http://localhost:8080.'
          );
          return;
        }
        const msg =
          err?.error?.message || err?.error?.error || err?.message || 'Reinitialisation impossible.';
        this.openModal('Erreur', msg);
      }
    });
  }

  isInvalid(field: 'newPassword' | 'confirmPassword'): boolean {
    const c = this.form.get(field);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  hasPasswordMismatch(): boolean {
    return this.form.hasError('passwordMismatch') && (this.form.touched || this.form.dirty);
  }

  goLogin(): void {
    this.router.navigate(['/login']);
  }

  closeModal(): void {
    this.modalTitle = '';
    this.modalMessage = '';
  }

  private openModal(title: string, message: string): void {
    this.modalTitle = title;
    this.modalMessage = message;
  }
}
