export type Role = 'CLIENT' | 'AGENT' | 'ADMIN';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  expiresInSeconds: number;
  userId: string;
  username: string;
  role: Role;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}

export interface RegisterResponse {
  id: string;
  username: string;
  email: string;
  role: Role;
}

export interface AuthSession {
  token: string;
  userId: string;
  username: string;
  role: Role;
  expiresAt: number;
}
