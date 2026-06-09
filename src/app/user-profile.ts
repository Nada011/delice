import { AuthService } from './auth.service';
import { nameInitials } from './utils/utilisateur-display';

export interface UserProfileChip {
  displayName: string;
  email: string;
  initial: string;
}

export function userProfileFromAuth(auth: AuthService): UserProfileChip {
  const payload = decodeJwtPayload(auth.getToken());
  const prenom = (payload?.['prenom'] as string) ?? '';
  const nom = (payload?.['nom'] as string) ?? '';
  const matricule = (payload?.['sub'] as string) ?? '';
  const candidateEmail = (payload?.['email'] as string) ?? `${auth.getRole().toLowerCase()}@delice.tn`;

  const displayName =
    [prenom, nom].filter((p) => !!p?.trim()).join(' ').trim() ||
    (payload?.['name'] as string) ||
    matricule ||
    'Utilisateur';

  const initial = nameInitials(prenom, nom, matricule.trim().charAt(0).toUpperCase() || '?');

  return {
    displayName,
    email: String(candidateEmail),
    initial
  };
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length < 2) return null;
  try {
    const base64Url = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64Url.padEnd(Math.ceil(base64Url.length / 4) * 4, '=');
    return JSON.parse(atob(padded)) as Record<string, unknown>;
  } catch {
    return null;
  }
}
