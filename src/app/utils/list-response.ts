/** Normalise la réponse API (tableau direct ou enveloppe pageable) pour éviter listes vides / plantages. */
export function normalizeListResponse<T>(data: unknown): T[] {
  if (Array.isArray(data)) {
    return data as T[];
  }
  if (data && typeof data === 'object') {
    const o = data as Record<string, unknown>;
    if (Array.isArray(o['content'])) {
      return o['content'] as T[];
    }
    if (Array.isArray(o['data'])) {
      return o['data'] as T[];
    }
    if (Array.isArray(o['items'])) {
      return o['items'] as T[];
    }
  }
  return [];
}
