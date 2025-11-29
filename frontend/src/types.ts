// src/types.ts
export type Role = 'admin' | 'supervisor' | 'agent' | 'client';

export interface User {
  id: string;        // must be string
  email: string;
  role: Role;
}
