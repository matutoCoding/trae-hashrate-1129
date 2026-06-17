export type PromotionType = 'discount' | 'full_reduction' | 'coupon' | 'vip_discount' | 'package';

export interface Promotion {
  id: string;
  name: string;
  type: PromotionType;
  value: number;
  minAmount: number;
  priority: number;
  validFrom: string;
  validTo: string;
  isActive: boolean;
  description?: string;
}

export interface CalculationStep {
  step: number;
  promotionId: string;
  promotionName: string;
  promotionType: PromotionType;
  beforeAmount: number;
  discountAmount: number;
  afterAmount: number;
  detail: string;
}

export interface CalculationResult {
  originalAmount: number;
  totalDiscount: number;
  finalAmount: number;
  steps: CalculationStep[];
  hasNegativeProtection: boolean;
  negativeProtectedAmount?: number;
}
