import { HttpErrorResponse } from '@angular/common/http';

/** Message lisible depuis une erreur API Spring / Angular. */
export function apiErrorMessage(err: unknown, fallback: string): string {
  if (!(err instanceof HttpErrorResponse)) {
    return fallback;
  }
  const body = err.error;
  if (body && typeof body === 'object' && 'message' in body) {
    const msg = (body as { message?: unknown }).message;
    if (typeof msg === 'string' && msg.trim()) {
      return msg;
    }
  }
  if (typeof body === 'string' && body.trim()) {
    return body;
  }
  if (err.status === 0) {
    return 'Serveur injoignable. Verifiez que le backend est demarre.';
  }
  if (err.status === 403) {
    return 'Action non autorisee pour votre role.';
  }
  if (err.status === 404) {
    return 'Element introuvable (deja supprime ?).';
  }
  if (err.status === 409) {
    return fallback;
  }
  return fallback;
}
