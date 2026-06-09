import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../auth.service';

@Component({
  selector: 'app-dashboard-redirect',
  standalone: true,
  template: '<p class="list-loading">Redirection...</p>'
})
export class DashboardRedirect implements OnInit {
  constructor(
    private readonly auth: AuthService,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    const role = this.auth.getRole();
    if (role === 'ADMIN') {
      void this.router.navigate(['/dashboard/admin'], { replaceUrl: true });
      return;
    }
    if (role === 'TECHNICIEN') {
      void this.router.navigate(['/dashboard/tech'], { replaceUrl: true });
      return;
    }
    void this.router.navigate(['/equipements/mes'], { replaceUrl: true });
  }
}
