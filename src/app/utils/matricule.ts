/** Matricule : exactement 8 chiffres. */
export const MATRICULE_PATTERN = /^\d{8}$/;

export function isValidMatricule(value: string | null | undefined): boolean {
  return MATRICULE_PATTERN.test((value ?? '').trim());
}

export const MATRICULE_ERROR_MSG = 'Le matricule doit contenir exactement 8 chiffres.';
