/** Départements et postes proposés pour les fiches utilisateur. */
export const DEPARTEMENTS = [
  'Direction',
  'Informatique',
  'Ressources humaines',
  'Production',
  'Logistique',
  'Commercial',
  'Qualite',
  'Maintenance'
] as const;

export const POSTES_PAR_DEPARTEMENT: Record<string, readonly string[]> = {
  Direction: ['Directeur general', 'Directeur adjoint', 'Assistant de direction'],
  Informatique: ['Responsable IT', 'Technicien support', 'Developpeur', 'Administrateur systeme'],
  'Ressources humaines': ['Responsable RH', 'Charge RH', 'Gestionnaire paie'],
  Production: ['Chef de ligne', 'Operateur production', 'Superviseur atelier'],
  Logistique: ['Responsable logistique', 'Magasinier', 'Preparateur commandes'],
  Commercial: ['Responsable commercial', 'Commercial terrain', 'Charge clientele'],
  Qualite: ['Responsable qualite', 'Controleur qualite', 'Technicien laboratoire'],
  Maintenance: ['Responsable maintenance', 'Technicien maintenance', 'Electricien']
};

export function getPostesForDepartement(departement: string): string[] {
  const key = departement?.trim();
  if (!key) return [];
  return [...(POSTES_PAR_DEPARTEMENT[key] ?? [])];
}
