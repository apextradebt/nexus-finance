export interface LoggedUserDto {
  sub: string;
  nom: string;
  admin: boolean;
  doitChangerMotDePasse?: boolean;
  role?: 'admin' | 'manager' | 'user' | 'viewer' | string;
  prenom?: string;
  nomFamille?: string;
  email?: string;
  numero?: string;
  entreprises?: string[];
  heuresParSemaine?: number;
  maxTachesParalleles?: number;
  horairesTravail?: string;
  joursTravail?: number;
  photoProfil?: string;
}

export interface SessionDto {
  jeton: string;
  expireDans: number;
  utilisateur: LoggedUserDto;
}

export interface SavedSessionObject {
  jeton: string;
  utilisateur: LoggedUserDto;
  expireLe: number;
  apiUrl: string;
}
