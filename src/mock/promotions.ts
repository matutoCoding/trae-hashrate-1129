import { v4 as uuidv4 } from 'uuid';

export type PromotionType = 'discount' | 'full_reduction' | 'coupon' | 'vip_discount' | 'package';
export type PromotionStatus = 'active' | 'inactive' | 'expired';

export interface Promotion {
  id: string;
  name: string;
  type: PromotionType;
  description: string;
  discountValue: number;
  minAmount?: number;
  maxDiscount?: number;
  priority: number;
  status: PromotionStatus;
  validFrom: string;
  validTo: string;
  applicableRoles?: string[];
  applicableCourts?: string[];
  applicableTimeSlots?: string[];
  usageLimit?: number;
  usedCount?: number;
  createdAt: string;
}

export const promotions: Promotion[] = [
  {
    id: uuidv4(),
    name: '新用户专享8折',
    type: 'discount',
    description: '新用户首次订场享受8折优惠',
    discountValue: 0.8,
    priority: 10,
    status: 'active',
    validFrom: '2024-01-01T00:00:00.000Z',
    validTo: '2024-12-31T23:59:59.999Z',
    applicableRoles: ['member'],
    usageLimit: 1,
    usedCount: 56,
    createdAt: '2024-01-01T00:00:00.000Z',
  },
  {
    id: uuidv4(),
    name: '满100减20',
    type: 'full_reduction',
    description: '订单满100元立减20元',
    discountValue: 20,
    minAmount: 100,
    maxDiscount: 60,
    priority: 8,
    status: 'active',
    validFrom: '2024-01-01T00:00:00.000Z',
    validTo: '2024-06-30T23:59:59.999Z',
    usageLimit: 10,
    usedCount: 128,
    createdAt: '2024-01-01T00:00:00.000Z',
  },
  {
    id: uuidv4(),
    name: '50元优惠券',
    type: 'coupon',
    description: '50元无门槛优惠券',
    discountValue: 50,
    minAmount: 0,
    priority: 9,
    status: 'active',
    validFrom: '2024-01-15T00:00:00.000Z',
    validTo: '2024-03-31T23:59:59.999Z',
    usageLimit: 1,
    usedCount: 45,
    createdAt: '2024-01-15T00:00:00.000Z',
  },
  {
    id: uuidv4(),
    name: 'VIP会员85折',
    type: 'vip_discount',
    description: 'VIP会员订场享受85折优惠',
    discountValue: 0.85,
    priority: 7,
    status: 'active',
    validFrom: '2023-01-01T00:00:00.000Z',
    validTo: '2025-12-31T23:59:59.999Z',
    applicableRoles: ['vip'],
    createdAt: '2023-01-01T00:00:00.000Z',
  },
  {
    id: uuidv4(),
    name: '早场特惠7折',
    type: 'discount',
    description: '早场（8:00-12:00）订场享受7折优惠',
    discountValue: 0.7,
    priority: 6,
    status: 'active',
    validFrom: '2024-01-01T00:00:00.000Z',
    validTo: '2024-12-31T23:59:59.999Z',
    applicableTimeSlots: ['morning'],
    createdAt: '2024-01-01T00:00:00.000Z',
  },
  {
    id: uuidv4(),
    name: '晚场时段满减',
    type: 'full_reduction',
    description: '晚场时段订场满200减50',
    discountValue: 50,
    minAmount: 200,
    priority: 5,
    status: 'active',
    validFrom: '2024-02-01T00:00:00.000Z',
    validTo: '2024-05-31T23:59:59.999Z',
    applicableTimeSlots: ['evening'],
    usageLimit: 5,
    usedCount: 32,
    createdAt: '2024-01-20T00:00:00.000Z',
  },
  {
    id: uuidv4(),
    name: '室外场特惠',
    type: 'discount',
    description: '室外场地订场享受9折优惠',
    discountValue: 0.9,
    priority: 4,
    status: 'inactive',
    validFrom: '2023-06-01T00:00:00.000Z',
    validTo: '2023-12-31T23:59:59.999Z',
    applicableCourts: ['outdoor'],
    createdAt: '2023-06-01T00:00:00.000Z',
  },
  {
    id: uuidv4(),
    name: '春节特惠6折',
    type: 'discount',
    description: '春节期间订场享受6折优惠',
    discountValue: 0.6,
    priority: 12,
    status: 'expired',
    validFrom: '2024-02-09T00:00:00.000Z',
    validTo: '2024-02-17T23:59:59.999Z',
    createdAt: '2024-01-25T00:00:00.000Z',
  },
];
