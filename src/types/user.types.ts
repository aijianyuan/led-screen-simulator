export type UserRole = 'customer' | 'agent' | 'admin';

export interface UserProfile {
  name: string;
  role: UserRole;
}
