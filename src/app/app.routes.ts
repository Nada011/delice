import { Routes } from '@angular/router';
import { authGuard } from './auth.guard';
import { roleGuard } from './role.guard';
import { Login } from './pages/login/login';
import { ResetPassword } from './pages/reset-password/reset-password';
import { DashboardRedirect } from './pages/dashboard/dashboard-redirect';
import { DashAdmin } from './pages/dashboard/dash-admin/dash-admin';
import { DashTech } from './pages/dashboard/dash-tech/dash-tech';
import { Maintenances } from './pages/maintenances/maintenances';
import { Users } from './pages/users/users';
import { Categories } from './pages/categories/categories';
import { Equipements } from './pages/equipements/equipements';
import { Affectations } from './pages/affectations/affectations';
import { DemandesEquipement } from './pages/demandes-equipement/demandes-equipement';
import { Unauthorized } from './pages/unauthorized/unauthorized';
import { NotFound } from './pages/not-found/not-found';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', component: Login },
  { path: 'reset-password', component: ResetPassword },
  {
    path: 'dashboard',
    component: DashboardRedirect,
    canActivate: [authGuard]
  },
  {
    path: 'dashboard/admin',
    component: DashAdmin,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] }
  },
  {
    path: 'dashboard/tech',
    component: DashTech,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['TECHNICIEN'] }
  },
  {
    path: 'maintenances',
    component: Maintenances,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['TECHNICIEN', 'UTILISATEUR'] }
  },
  {
    path: 'admin/users',
    component: Users,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] }
  },
  {
    path: 'admin/categories',
    component: Categories,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] }
  },
  { path: 'admin/demandes-equipement', pathMatch: 'full', redirectTo: 'equipements/demandes-admin' },
  { path: 'equipements', pathMatch: 'full', redirectTo: 'equipements/mes' },
  {
    path: 'equipements/demandes-admin',
    component: DemandesEquipement,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] }
  },
  {
    path: 'equipements/:section',
    component: Equipements,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN', 'UTILISATEUR', 'TECHNICIEN'] }
  },
  { path: 'admin/equipements', pathMatch: 'full', redirectTo: 'equipements/gestion' },
  { path: 'admin/affectations', pathMatch: 'full', redirectTo: 'admin/affectations/gestion' },
  {
    path: 'admin/affectations/:section',
    component: Affectations,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] }
  },
  { path: 'non-authorise', component: Unauthorized },
  { path: '404', component: NotFound },
  { path: '**', redirectTo: '404' }
];
