/** Categories du parc informatique Delice (seed + UI). */
export const CATEGORIES_CATALOG = [
  {
    nom: 'Informatique',
    description: 'Ordinateurs, portables et peripheriques',
    icon: 'bi-pc-display'
  },
  {
    nom: 'Réseau & télécommunications',
    description: 'Routeurs, switches, Wi-Fi et câblage',
    icon: 'bi-hdd-network'
  },
  {
    nom: 'Bureautique',
    description: 'Imprimantes, scanners et multifonctions',
    icon: 'bi-printer'
  }
] as const;

export function isParcInformatiqueCategorie(nom?: string | null): boolean {
  const key = (nom ?? '').trim().toLowerCase();
  if (!key) return true;
  return !key.includes('mobilier') && !key.includes('climat');
}

export function categorieIcon(nom?: string | null): string {
  const key = (nom ?? '').trim().toLowerCase();
  const found = CATEGORIES_CATALOG.find((c) => c.nom.toLowerCase() === key);
  if (found) return found.icon;
  if (key.includes('info') || key.includes('ordinateur')) return 'bi-pc-display';
  if (key.includes('reseau') || key.includes('réseau')) return 'bi-hdd-network';
  if (key.includes('bureau') || key.includes('imprim')) return 'bi-printer';
  return 'bi-tag';
}
