import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../auth.service';

/**
 * Menu lateral unique : droits d'acces selon le role (ADMIN, TECHNICIEN, UTILISATEUR).
 */
@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css'
})
export class Sidebar {
  private readonly auth = inject(AuthService);

  role(): string {
    return this.auth.getRole();
  }

  isAdmin(): boolean {
    return this.role() === 'ADMIN';
  }

  isTechnicien(): boolean {
    return this.role() === 'TECHNICIEN';
  }

  isUtilisateur(): boolean {
    return this.role() === 'UTILISATEUR';
  }

  /** Parc : admin, technicien et utilisateur (gestion reservee a l'admin). */
  canAccessEquipements(): boolean {
    return this.isAdmin() || this.isUtilisateur() || this.isTechnicien();
  }

  dashboardLabel(): string {
    if (this.isAdmin()) return 'Dashboard admin';
    if (this.isTechnicien()) return 'Dashboard technicien';
    return 'Mon espace';
  }

  dashboardLink(): string {
    if (this.isAdmin()) return '/dashboard/admin';
    if (this.isTechnicien()) return '/dashboard/tech';
    return '/equipements/mes';
  }

  roleLabel(): string {
    const r = this.role();
    if (r === 'ADMIN') return 'Administrateur';
    if (r === 'TECHNICIEN') return 'Technicien';
    if (r === 'UTILISATEUR') return 'Utilisateur';
    return r || 'Connecte';
  }
}
