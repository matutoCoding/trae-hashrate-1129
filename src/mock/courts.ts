import { v4 as uuidv4 } from 'uuid';

export type CourtType = 'indoor' | 'outdoor';
export type CourtStatus = 'available' | 'maintenance' | 'closed';

export interface CourtPrice {
  timeSlot: 'morning' | 'afternoon' | 'evening';
  price: number;
}

export interface Court {
  id: string;
  name: string;
  type: CourtType;
  courtNumber: number;
  prices: CourtPrice[];
  description?: string;
  facilities: string[];
  status: CourtStatus;
  createdAt: string;
}

export const courts: Court[] = [
  {
    id: uuidv4(),
    name: '室内1号场',
    type: 'indoor',
    courtNumber: 1,
    prices: [
      { timeSlot: 'morning', price: 80 },
      { timeSlot: 'afternoon', price: 100 },
      { timeSlot: 'evening', price: 120 },
    ],
    description: 'VIP场地，木地板，空调',
    facilities: ['空调', '灯光', '休息椅', '储物柜'],
    status: 'available',
    createdAt: '2023-01-01T00:00:00.000Z',
  },
  {
    id: uuidv4(),
    name: '室内2号场',
    type: 'indoor',
    courtNumber: 2,
    prices: [
      { timeSlot: 'morning', price: 80 },
      { timeSlot: 'afternoon', price: 100 },
      { timeSlot: 'evening', price: 120 },
    ],
    description: '标准场地，木地板',
    facilities: ['灯光', '休息椅', '储物柜'],
    status: 'available',
    createdAt: '2023-01-01T00:00:00.000Z',
  },
  {
    id: uuidv4(),
    name: '室内3号场',
    type: 'indoor',
    courtNumber: 3,
    prices: [
      { timeSlot: 'morning', price: 70 },
      { timeSlot: 'afternoon', price: 90 },
      { timeSlot: 'evening', price: 110 },
    ],
    description: '塑胶场地，性价比高',
    facilities: ['灯光', '休息椅'],
    status: 'available',
    createdAt: '2023-01-15T00:00:00.000Z',
  },
  {
    id: uuidv4(),
    name: '室内4号场',
    type: 'indoor',
    courtNumber: 4,
    prices: [
      { timeSlot: 'morning', price: 70 },
      { timeSlot: 'afternoon', price: 90 },
      { timeSlot: 'evening', price: 110 },
    ],
    description: '塑胶场地',
    facilities: ['灯光', '休息椅'],
    status: 'maintenance',
    createdAt: '2023-01-15T00:00:00.000Z',
  },
  {
    id: uuidv4(),
    name: '室外1号场',
    type: 'outdoor',
    courtNumber: 5,
    prices: [
      { timeSlot: 'morning', price: 50 },
      { timeSlot: 'afternoon', price: 60 },
      { timeSlot: 'evening', price: 80 },
    ],
    description: '露天硬地场，有遮阳棚',
    facilities: ['灯光', '遮阳棚', '休息椅'],
    status: 'available',
    createdAt: '2023-03-01T00:00:00.000Z',
  },
  {
    id: uuidv4(),
    name: '室外2号场',
    type: 'outdoor',
    courtNumber: 6,
    prices: [
      { timeSlot: 'morning', price: 50 },
      { timeSlot: 'afternoon', price: 60 },
      { timeSlot: 'evening', price: 80 },
    ],
    description: '露天硬地场',
    facilities: ['灯光', '休息椅'],
    status: 'available',
    createdAt: '2023-03-01T00:00:00.000Z',
  },
  {
    id: uuidv4(),
    name: '室外3号场',
    type: 'outdoor',
    courtNumber: 7,
    prices: [
      { timeSlot: 'morning', price: 45 },
      { timeSlot: 'afternoon', price: 55 },
      { timeSlot: 'evening', price: 70 },
    ],
    description: '露天训练场，适合初学者',
    facilities: ['休息椅'],
    status: 'available',
    createdAt: '2023-06-01T00:00:00.000Z',
  },
];
