import { UtilisateurDto } from '../api/models';

export function utilisateurDisplayName(u?: UtilisateurDto | null): string {
  if (!u) return '—';
  const full = [u.prenom, u.nom].filter((p) => !!p?.trim()).join(' ').trim();
  if (full) return full;
  return u.matricule ?? (u.id != null ? `#${u.id}` : '—');
}

export function utilisateurMatricule(u?: UtilisateurDto | null): string {
  if (!u) return '—';
  return u.matricule?.trim() || '—';
}

/** Initiales affichees dans l'avatar (ex. Fatma Bouazizi → FB). */
export function nameInitials(
  prenom?: string | null,
  nom?: string | null,
  fallback = '?'
): string {
  const p = (prenom ?? '').trim();
  const n = (nom ?? '').trim();
  if (p && n) {
    return (p.charAt(0) + n.charAt(0)).toUpperCase();
  }
  const single = p || n;
  if (single.length >= 2) {
    return single.substring(0, 2).toUpperCase();
  }
  if (single.length === 1) {
    return single.charAt(0).toUpperCase();
  }
  return fallback;
}

export function utilisateurInitials(u?: UtilisateurDto | null, fallback = '?'): string {
  if (!u) return fallback;
  return nameInitials(u.prenom, u.nom, fallback);
}

export function utilisateurSubtitle(u?: UtilisateurDto | null): string {
  if (!u) return '';
  const parts: string[] = [];
  if (u.matricule) parts.push(u.matricule);
  if (u.poste) parts.push(u.poste);
  if (u.departement) parts.push(u.departement);
  return parts.join(' · ');
}
