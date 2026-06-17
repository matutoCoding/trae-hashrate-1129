import { v4 as uuidv4 } from 'uuid';

export type MatchingStatus = 'recruiting' | 'full' | 'completed' | 'cancelled';
export type MatchingLevel = 'beginner' | 'intermediate' | 'advanced' | 'any';

export interface MatchingPlayer {
  userId: string;
  realName: string;
  joinAt: string;
  level?: MatchingLevel;
}

export interface Matching {
  id: string;
  initiatorId: string;
  initiatorName: string;
  courtId: string;
  courtName: string;
  title: string;
  description?: string;
  matchDate: string;
  startTime: string;
  endTime: string;
  duration: number;
  level: MatchingLevel;
  maxPlayers: number;
  currentPlayers: number;
  players: MatchingPlayer[];
  pricePerPerson: number;
  status: MatchingStatus;
  requireApproval: boolean;
  remark?: string;
  createdAt: string;
  updatedAt: string;
}

export const matching: Matching[] = [
  {
    id: uuidv4(),
    initiatorId: 'user-uuid-002',
    initiatorName: '刘晓峰',
    courtId: 'court-uuid-003',
    courtName: '室内3号场',
    title: '周三晚双打招募',
    description: '水平中等，需要2人凑双打',
    matchDate: '2024-01-17',
    startTime: '19:00',
    endTime: '21:00',
    duration: 2,
    level: 'intermediate',
    maxPlayers: 4,
    currentPlayers: 2,
    players: [
      { userId: 'user-uuid-002', realName: '刘晓峰', joinAt: '2024-01-15T09:00:00.000Z', level: 'intermediate' },
      { userId: 'user-uuid-003', realName: '王小明', joinAt: '2024-01-15T10:30:00.000Z', level: 'intermediate' },
    ],
    pricePerPerson: 50,
    status: 'recruiting',
    requireApproval: false,
    createdAt: '2024-01-15T09:00:00.000Z',
    updatedAt: '2024-01-15T10:30:00.000Z',
  },
  {
    id: uuidv4(),
    initiatorId: 'user-uuid-001',
    initiatorName: '陈大伟',
    courtId: 'court-uuid-001',
    courtName: '室内1号场',
    title: '周六下午高手局',
    description: '水平较高，4人单打轮转',
    matchDate: '2024-01-20',
    startTime: '15:00',
    endTime: '18:00',
    duration: 3,
    level: 'advanced',
    maxPlayers: 4,
    currentPlayers: 4,
    players: [
      { userId: 'user-uuid-001', realName: '陈大伟', joinAt: '2024-01-16T14:00:00.000Z', level: 'advanced' },
      { userId: 'user-uuid-006', realName: '刘明', joinAt: '2024-01-16T15:00:00.000Z', level: 'advanced' },
      { userId: 'user-uuid-007', realName: '赵刚', joinAt: '2024-01-16T16:00:00.000Z', level: 'advanced' },
      { userId: 'user-uuid-008', realName: '孙磊', joinAt: '2024-01-16T17:00:00.000Z', level: 'advanced' },
    ],
    pricePerPerson: 90,
    status: 'full',
    requireApproval: true,
    createdAt: '2024-01-16T14:00:00.000Z',
    updatedAt: '2024-01-16T17:00:00.000Z',
  },
  {
    id: uuidv4(),
    initiatorId: 'user-uuid-005',
    initiatorName: '赵新宇',
    courtId: 'court-uuid-007',
    courtName: '室外3号场',
    title: '周日上午新手局',
    description: '初学者友好，欢迎新手参加',
    matchDate: '2024-01-21',
    startTime: '09:00',
    endTime: '11:00',
    duration: 2,
    level: 'beginner',
    maxPlayers: 6,
    currentPlayers: 3,
    players: [
      { userId: 'user-uuid-005', realName: '赵新宇', joinAt: '2024-01-17T10:00:00.000Z', level: 'beginner' },
      { userId: 'user-uuid-009', realName: '郑浩', joinAt: '2024-01-17T11:00:00.000Z', level: 'beginner' },
      { userId: 'user-uuid-010', realName: '黄敏', joinAt: '2024-01-17T12:00:00.000Z', level: 'beginner' },
    ],
    pricePerPerson: 30,
    status: 'recruiting',
    requireApproval: false,
    remark: '球拍可提供',
    createdAt: '2024-01-17T10:00:00.000Z',
    updatedAt: '2024-01-17T12:00:00.000Z',
  },
  {
    id: uuidv4(),
    initiatorId: 'user-uuid-004',
    initiatorName: '张丽华',
    courtId: 'court-uuid-005',
    courtName: '室外1号场',
    title: '周四下午女生局',
    description: '仅限女生参加，水平不限',
    matchDate: '2024-01-18',
    startTime: '16:00',
    endTime: '18:00',
    duration: 2,
    level: 'any',
    maxPlayers: 4,
    currentPlayers: 4,
    players: [
      { userId: 'user-uuid-004', realName: '张丽华', joinAt: '2024-01-15T16:00:00.000Z', level: 'intermediate' },
      { userId: 'user-uuid-011', realName: '李娜', joinAt: '2024-01-15T17:00:00.000Z', level: 'beginner' },
      { userId: 'user-uuid-012', realName: '王芳', joinAt: '2024-01-16T09:00:00.000Z', level: 'intermediate' },
      { userId: 'user-uuid-013', realName: '陈静', joinAt: '2024-01-16T10:00:00.000Z', level: 'advanced' },
    ],
    pricePerPerson: 40,
    status: 'completed',
    requireApproval: true,
    remark: '已结束',
    createdAt: '2024-01-15T16:00:00.000Z',
    updatedAt: '2024-01-18T18:00:00.000Z',
  },
  {
    id: uuidv4(),
    initiatorId: 'user-uuid-002',
    initiatorName: '刘晓峰',
    courtId: 'court-uuid-002',
    courtName: '室内2号场',
    title: '周二晚训练局',
    description: '固定训练，需要4人',
    matchDate: '2024-01-23',
    startTime: '20:00',
    endTime: '22:00',
    duration: 2,
    level: 'intermediate',
    maxPlayers: 4,
    currentPlayers: 1,
    players: [
      { userId: 'user-uuid-002', realName: '刘晓峰', joinAt: '2024-01-18T08:00:00.000Z', level: 'intermediate' },
    ],
    pricePerPerson: 60,
    status: 'cancelled',
    requireApproval: false,
    remark: '人数不足取消',
    createdAt: '2024-01-18T08:00:00.000Z',
    updatedAt: '2024-01-22T20:00:00.000Z',
  },
  {
    id: uuidv4(),
    initiatorId: 'user-uuid-003',
    initiatorName: '王小明',
    courtId: 'court-uuid-006',
    courtName: '室外2号场',
    title: '周五晚娱乐局',
    description: '随便打打，娱乐为主',
    matchDate: '2024-01-19',
    startTime: '19:00',
    endTime: '21:00',
    duration: 2,
    level: 'any',
    maxPlayers: 6,
    currentPlayers: 6,
    players: [
      { userId: 'user-uuid-003', realName: '王小明', joinAt: '2024-01-17T09:00:00.000Z', level: 'intermediate' },
      { userId: 'user-uuid-014', realName: '张三', joinAt: '2024-01-17T10:00:00.000Z', level: 'beginner' },
      { userId: 'user-uuid-015', realName: '李四', joinAt: '2024-01-17T11:00:00.000Z', level: 'intermediate' },
      { userId: 'user-uuid-016', realName: '王五', joinAt: '2024-01-17T12:00:00.000Z', level: 'beginner' },
      { userId: 'user-uuid-017', realName: '周六', joinAt: '2024-01-17T13:00:00.000Z', level: 'intermediate' },
      { userId: 'user-uuid-018', realName: '周七', joinAt: '2024-01-17T14:00:00.000Z', level: 'beginner' },
    ],
    pricePerPerson: 35,
    status: 'completed',
    requireApproval: false,
    remark: '已结束',
    createdAt: '2024-01-17T09:00:00.000Z',
    updatedAt: '2024-01-19T21:00:00.000Z',
  },
];
