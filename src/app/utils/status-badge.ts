/** Classes CSS globales (budget.css) pour les pastilles de statut / role. */

export function maintenanceStatusClass(statut?: string, withPill = true): string {
  const base = withPill ? 'statut-pill ' : '';
  const v = (statut ?? '').toUpperCase();
  if (v === 'SIGNALEE') return `${base}st-signalee`.trim();
  if (v === 'EN_COURS') return `${base}st-encours`.trim();
  if (v === 'TERMINEE') return `${base}st-terminee`.trim();
  if (v === 'ANNULEE') return `${base}st-annulee`.trim();
  return `${base}st-default`.trim();
}

export function affectationStatusClass(statut?: string): string {
  const v = (statut ?? '').toUpperCase();
  if (v === 'EN_COURS') return 'statut-pill st-af-encours';
  if (v === 'TERMINEE') return 'statut-pill st-af-terminee';
  return 'statut-pill st-af-default';
}

export function equipementStatusClass(statut?: string): string {
  const v = (statut ?? '').toUpperCase();
  if (v === 'ACTIF') return 'statut-pill st-eq-actif';
  if (v === 'EN_MAINTENANCE') return 'statut-pill st-eq-maintenance';
  if (v === 'HORS_SERVICE') return 'statut-pill st-eq-hors';
  return 'statut-pill st-eq-default';
}

export function roleBadgeClass(role?: string): string {
  const v = (role ?? '').toUpperCase();
  if (v === 'ADMIN') return 'role-badge role-admin';
  if (v === 'TECHNICIEN') return 'role-badge role-technicien';
  return 'role-badge role-user';
}

export function userActiveBadgeClass(actif?: boolean): string {
  return actif !== false ? 'badge badge-ok' : 'badge badge-warn';
}

export function archivedBadgeClass(archived?: boolean): string {
  return archived ? 'badge badge-warn' : 'badge badge-muted';
}
