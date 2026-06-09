export interface MaintenanceWorkflowStep {
  id: string;
  label: string;
  shortLabel: string;
}

/** Etapes du suivi maintenance (flux nominal). */
export const MAINTENANCE_WORKFLOW_STEPS: MaintenanceWorkflowStep[] = [
  { id: 'SIGNALEE', label: 'Panne signalee', shortLabel: 'Signalee' },
  { id: 'EN_COURS', label: 'Prise en charge', shortLabel: 'En cours' },
  { id: 'TERMINEE', label: 'Intervention terminee', shortLabel: 'Terminee' }
];

/** Index de l'etape active (une seule en couleur ; les autres restent grises). */
export function maintenanceActiveStepIndex(statut?: string | null): number {
  switch ((statut ?? '').toUpperCase()) {
    case 'SIGNALEE':
      return 0;
    case 'EN_COURS':
      return 1;
    case 'TERMINEE':
      return 2;
    case 'ANNULEE':
      return -1;
    default:
      return 0;
  }
}

export function maintenanceStatutLabel(statut?: string | null): string {
  const s = (statut ?? '').toUpperCase();
  if (s === 'ANNULEE') return 'Annulee';
  const step = MAINTENANCE_WORKFLOW_STEPS.find((x) => x.id === s);
  return step?.label ?? statut ?? '—';
}
