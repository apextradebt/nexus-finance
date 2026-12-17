import { isAxiosError, type AxiosResponse } from 'axios';
import { defaultinstance } from '../axios';
import * as methods from '../http-methods.utils';
import type { LoginRequestPayload } from '../types/auth.payload.types';
import { type SavedSessionObject, type SessionDto } from '../types/auth.types';

const SESSION_STORAGE_KEY = 'nexus_finance_session_v1';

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
      apiUrl: defaultinstance.defaults.baseURL!,
    };
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } catch {
      throw new AuthenticationError('Unable to save authentication details.');
    }
    return data.utilisateur;
  };
  onLoginFail = (error: unknown): string => {
    if (error instanceof AuthenticationError) {
      return error.message;
    }

    if (isAxiosError(error)) {
      if (!error.response) return 'Server unreachable, please try again later.';

      switch (error.response.status) {
        case 401:
          return 'Invalid credentials';
        case 423:
          return 'Your account is locked.';
        case 429:
          return 'Too many attempts, please wait a moment.';
      }
    }
    return 'An unexpected error occurred during login.';
  };
}
