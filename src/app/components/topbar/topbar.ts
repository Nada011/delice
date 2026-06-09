import { Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../auth.service';
import { userProfileFromAuth } from '../../user-profile';

/**
 * Barre superieure commune a tous les roles : titre, profil connecte, deconnexion.
 */
@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './topbar.html',
  styleUrl: './topbar.css'
})
export class Topbar {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  @Input() title = '';

  userName = '';
  userEmail = '';
  userInitial = '?';

  constructor() {
    this.refreshUserChip();
  }

  logout(): void {
    this.auth.logout();
    void this.router.navigate(['/login']);
  }

  private refreshUserChip(): void {
    const p = userProfileFromAuth(this.auth);
    this.userName = p.displayName;
    this.userEmail = p.email;
    this.userInitial = p.initial;
  }
}
