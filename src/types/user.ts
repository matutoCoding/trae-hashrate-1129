export type UserRole = 'admin' | 'cashier' | 'user';

export interface User {
  id: string;
  name: string;
  avatar: string;
  phone: string;
  role: UserRole;
}
