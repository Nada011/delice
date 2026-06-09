import { EquipementDto } from '../api/models';

export function equipementLabel(e?: EquipementDto | null): string {
  if (!e) return '—';
  const idf = e.identifiant?.trim();
  const nom = e.nom?.trim() ?? '';
  if (idf && nom) {
    return `${idf} — ${nom}`;
  }
  return idf || nom || (e.id != null ? `#${e.id}` : '—');
}

export function equipementAffectationLabel(e?: EquipementDto | null): string {
  if (!e) return '—';
  if (e.utilisateurAffecteMatricule || e.utilisateurAffecteNom) {
    const mat = e.utilisateurAffecteMatricule ?? '';
    const nom = e.utilisateurAffecteNom ?? '';
    return [mat, nom].filter(Boolean).join(' — ');
  }
  if (e.statut === 'EN_MAINTENANCE') {
    return 'En maintenance';
  }
  return 'Libre';
}
