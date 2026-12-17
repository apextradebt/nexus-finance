import { isAxiosError, type AxiosResponse } from 'axios';
import { getApiBaseUrl } from '../apiConfig';
import { defaultinstance } from '../axios';
import * as methods from '../http-methods.utils';
import type { LoginRequestPayload } from '../types/auth.payload.types';
import { type SavedSessionObject, type SessionDto } from '../types/auth.types';

const SESSION_STORAGE_KEY = 'nexus_finance_session_v1';
const SESSION_CHANGED_EVENT = 'nexus:session-changed';

export class AuthenticationError extends Error {}

export class AuthLoginService {
  loginRequest = (payload: LoginRequestPayload) => {
    return methods.post<SessionDto, LoginRequestPayload>(defaultinstance, '/auth/login', payload);
  };
  onLoginSuccess = ({ data }: AxiosResponse<SessionDto>) => {
    const session: SavedSessionObject = {
      jeton: data.jeton,
      utilisateur: data.utilisateur,
      expireLe: Date.now() + data.expireDans * 1000,
      apiUrl: getApiBaseUrl(),
    };
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } catch {
      throw new AuthenticationError("Impossible d'enregistrer la session locale.");
    }
    window.dispatchEvent(new CustomEvent(SESSION_CHANGED_EVENT));
    return data.utilisateur;
  };
  onLoginFail = (error: unknown): string => {
    if (error instanceof AuthenticationError) {
      return error.message;
    }

    if (isAxiosError(error)) {
      if (!error.response) {
        return `Serveur injoignable (${getApiBaseUrl()}). Vérifiez l'adresse et que l'API est démarrée.`;
      }

      const data = error.response.data as { message?: string | string[] } | undefined;
      if (data?.message) {
        return Array.isArray(data.message) ? data.message.join(', ') : data.message;
      }

      switch (error.response.status) {
        case 401:
          return 'Identifiant ou mot de passe incorrect.';
        case 423:
          return 'Votre compte est verrouillé.';
        case 429:
          return 'Trop de tentatives, veuillez patienter.';
      }
    }
    return 'Connexion impossible.';
  };
}
