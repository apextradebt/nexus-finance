import { getApiBaseUrl } from '../lib/api/apiConfig';
import type { CreateUserPayload, UpdateUserPayload, User } from '../types/user';
import { apiFetch } from './session';

export class UsersApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function parseErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const body = (await response.json()) as { message?: string | string[] };
    if (body?.message) {
      return Array.isArray(body.message) ? body.message.join(', ') : body.message;
    }
  } catch {
    // Non-JSON response
  }
  return fallback;
}

async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    ...(init.headers as Record<string, string> | undefined),
  };

  let response: Response;
  try {
    response = await apiFetch(`${baseUrl}${path}`, { ...init, headers });
  } catch {
    throw new UsersApiError(`Impossible de joindre le serveur API (${baseUrl}).`, 0);
  }

  if (!response.ok) {
    const fallback =
      response.status === 403
        ? 'Accès refusé : seuls les administrateurs peuvent effectuer cette action.'
        : response.status === 401
          ? 'Session expirée : veuillez vous reconnecter.'
          : `Erreur API (${response.status}).`;
    const message = await parseErrorMessage(response, fallback);
    throw new UsersApiError(message, response.status);
  }

  return (await response.json()) as T;
}

export const usersApi = {
  list: () => requestJson<User[]>('/users'),
  get: (id: string) => requestJson<User>(`/users/${encodeURIComponent(id)}`),
  create: (payload: CreateUserPayload) =>
    requestJson<User>('/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id: string, payload: UpdateUserPayload) =>
    requestJson<User>(`/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  remove: (id: string) =>
    requestJson<{ deleted: true; id: string }>(`/users/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};
