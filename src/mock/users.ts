import { v4 as uuidv4 } from 'uuid';

export type UserRole = 'admin' | 'cashier' | 'member' | 'vip';
export type UserLevel = 'beginner' | 'intermediate' | 'advanced';

export interface User {
  id: string;
  username: string;
  realName: string;
  phone: string;
  role: UserRole;
  avatar?: string;
  balance: number;
  vipLevel?: number;
  level?: UserLevel;
  createdAt: string;
  status: 'active' | 'inactive';
}

export const users: User[] = [
  {
    id: uuidv4(),
    username: 'admin',
    realName: '张管理',
    phone: '13800000001',
    role: 'admin',
    balance: 0,
    createdAt: '2023-01-15T00:00:00.000Z',
    status: 'active',
  },
  {
    id: uuidv4(),
    username: 'cashier1',
    realName: '李收银',
    phone: '13800000002',
    role: 'cashier',
    balance: 0,
    createdAt: '2023-03-20T00:00:00.000Z',
    status: 'active',
  },
  {
    id: uuidv4(),
    username: 'cashier2',
    realName: '王收银',
    phone: '13800000003',
    role: 'cashier',
    balance: 0,
    createdAt: '2023-05-10T00:00:00.000Z',
    status: 'active',
  },
  {
    id: uuidv4(),
    username: 'vip_chen',
    realName: '陈大伟',
    phone: '13900000001',
    role: 'vip',
    balance: 2580,
    vipLevel: 3,
    level: 'advanced',
    createdAt: '2023-06-01T00:00:00.000Z',
    status: 'active',
  },
  {
    id: uuidv4(),
    username: 'member_liu',
    realName: '刘晓峰',
    phone: '13900000002',
    role: 'member',
    balance: 860,
    level: 'intermediate',
    createdAt: '2023-08-15T00:00:00.000Z',
    status: 'active',
  },
  {
    id: uuidv4(),
    username: 'member_wang',
    realName: '王小明',
    phone: '13900000003',
    role: 'member',
    balance: 320,
    level: 'beginner',
    createdAt: '2023-09-20T00:00:00.000Z',
    status: 'active',
  },
  {
    id: uuidv4(),
    username: 'member_zhang',
    realName: '张丽华',
    phone: '13900000004',
    role: 'member',
    balance: 1500,
    vipLevel: 1,
    createdAt: '2023-10-05T00:00:00.000Z',
    status: 'active',
  },
  {
    id: uuidv4(),
    username: 'new_user',
    realName: '赵新宇',
    phone: '13900000005',
    role: 'member',
    balance: 0,
    createdAt: '2024-01-10T00:00:00.000Z',
    status: 'active',
  },
];
