import { UtilisateurDto } from '../api/models';

/** Valeur compatible avec input[type=date]. */
export function dateNaissanceForInput(value?: string | null): string {
  if (!value) return '';
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }
  return parsed.toISOString().slice(0, 10);
}

export function utilisateurFormValues(u: UtilisateurDto) {
  return {
    matricule: u.matricule ?? '',
    prenom: u.prenom ?? '',
    nom: u.nom ?? '',
    dateNaissance: dateNaissanceForInput(u.dateNaissance),
    departement: u.departement ?? '',
    poste: u.poste ?? '',
    email: u.email ?? '',
    role: u.role ?? 'UTILISATEUR',
    motDePasse: '',
    confirmationMotDePasse: ''
  };
}

export type UtilisateurWritePayload = UtilisateurDto & {
  motDePasse?: string;
  confirmationMotDePasse?: string;
};

/** Corps API complet pour creation / mise a jour. */
export function utilisateurApiPayload(
  raw: ReturnType<typeof utilisateurFormValues>,
  options: { isEdit: boolean; emailReadonly?: string; matriculeReadonly?: string }
): UtilisateurWritePayload {
  const profile = {
    matricule: options.isEdit
      ? (options.matriculeReadonly ?? raw.matricule.trim())
      : raw.matricule.trim(),
    prenom: raw.prenom.trim() || undefined,
    nom: raw.nom.trim() || undefined,
    dateNaissance: raw.dateNaissance.trim() || undefined,
    departement: raw.departement.trim() || undefined,
    poste: raw.poste.trim() || undefined,
    role: raw.role,
    email: options.isEdit ? (options.emailReadonly ?? raw.email.trim()) : raw.email.trim()
  };
  if (options.isEdit) {
    return profile;
  }
  return {
    ...profile,
    motDePasse: raw.motDePasse,
    confirmationMotDePasse: raw.confirmationMotDePasse
  };
}
