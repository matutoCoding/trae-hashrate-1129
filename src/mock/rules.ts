import { v4 as uuidv4 } from 'uuid';

export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type RuleStatus = 'active' | 'inactive';
export type CycleType = 'weekly' | 'biweekly' | 'monthly';

export interface BookingRule {
  id: string;
  name: string;
  description: string;
  courtId: string;
  cycleType: CycleType;
  daysOfWeek: DayOfWeek[];
  startTime: string;
  endTime: string;
  duration: number;
  price: number;
  discountPrice?: number;
  userId: string;
  maxWeeks?: number;
  startDate: string;
  endDate?: string;
  autoRenew: boolean;
  status: RuleStatus;
  participantIds?: string[];
  createdAt: string;
  updatedAt: string;
}

export const rules: BookingRule[] = [
  {
    id: uuidv4(),
    name: '每周二晚固定场',
    description: '每周二晚20:00-22:00，2号场固定订场',
    courtId: 'court-uuid-002',
    cycleType: 'weekly',
    daysOfWeek: [2],
    startTime: '20:00',
    endTime: '22:00',
    duration: 2,
    price: 240,
    discountPrice: 220,
    userId: 'user-uuid-001',
    startDate: '2024-01-02',
    autoRenew: true,
    status: 'active',
    participantIds: ['user-uuid-001', 'user-uuid-002'],
    createdAt: '2023-12-20T10:00:00.000Z',
    updatedAt: '2023-12-20T10:00:00.000Z',
  },
  {
    id: uuidv4(),
    name: '每周四六下午训练',
    description: '每周四、六下午16:00-18:00，1号场训练',
    courtId: 'court-uuid-001',
    cycleType: 'weekly',
    daysOfWeek: [4, 6],
    startTime: '16:00',
    endTime: '18:00',
    duration: 2,
    price: 200,
    discountPrice: 180,
    userId: 'user-uuid-001',
    startDate: '2024-01-04',
    autoRenew: true,
    status: 'active',
    participantIds: ['user-uuid-001', 'user-uuid-003'],
    createdAt: '2023-12-25T11:00:00.000Z',
    updatedAt: '2023-12-25T11:00:00.000Z',
  },
  {
    id: uuidv4(),
    name: '每周一晚训练',
    description: '每周一晚19:00-21:00，1号场训练',
    courtId: 'court-uuid-001',
    cycleType: 'weekly',
    daysOfWeek: [1],
    startTime: '19:00',
    endTime: '21:00',
    duration: 2,
    price: 240,
    discountPrice: 220,
    userId: 'user-uuid-001',
    startDate: '2024-01-08',
    endDate: '2024-06-30',
    autoRenew: false,
    status: 'active',
    participantIds: ['user-uuid-001'],
    createdAt: '2024-01-02T09:00:00.000Z',
    updatedAt: '2024-01-02T09:00:00.000Z',
  },
  {
    id: uuidv4(),
    name: '周末上午青少年培训',
    description: '每周六、日上午9:00-11:00，3号场青少年培训',
    courtId: 'court-uuid-003',
    cycleType: 'weekly',
    daysOfWeek: [6, 0],
    startTime: '09:00',
    endTime: '11:00',
    duration: 2,
    price: 160,
    discountPrice: 140,
    userId: 'user-uuid-002',
    maxWeeks: 24,
    startDate: '2024-02-03',
    autoRenew: false,
    status: 'active',
    participantIds: ['user-uuid-002', 'user-uuid-004'],
    createdAt: '2024-01-10T14:00:00.000Z',
    updatedAt: '2024-01-10T14:00:00.000Z',
  },
  {
    id: uuidv4(),
    name: '周三下午企业活动',
    description: '每周三下午14:00-17:00，5、6号场企业团建',
    courtId: 'court-uuid-005',
    cycleType: 'biweekly',
    daysOfWeek: [3],
    startTime: '14:00',
    endTime: '17:00',
    duration: 3,
    price: 180,
    discountPrice: 160,
    userId: 'user-uuid-003',
    startDate: '2024-01-10',
    endDate: '2024-03-27',
    autoRenew: false,
    status: 'inactive',
    participantIds: ['user-uuid-003', 'user-uuid-005'],
    createdAt: '2023-12-15T16:00:00.000Z',
    updatedAt: '2024-03-28T10:00:00.000Z',
  },
];
