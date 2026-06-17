import type { Promotion, PromotionType } from '../mock/promotions';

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

export function calculatePromotions(
  originalAmount: number,
  promotions: Promotion[]
): CalculationResult {
  const sortedPromotions = [...promotions].sort((a, b) => a.priority - b.priority);

  let currentAmount = originalAmount;
  const steps: CalculationStep[] = [];
  let totalDiscount = 0;

  for (let i = 0; i < sortedPromotions.length; i++) {
    const promo = sortedPromotions[i];
    const beforeAmount = currentAmount;
    let discountAmount = 0;
    let detail = '';

    const minAmount = promo.minAmount || 0;
    if (beforeAmount < minAmount) {
      steps.push({
        step: i + 1,
        promotionId: promo.id,
        promotionName: promo.name,
        promotionType: promo.type,
        beforeAmount,
        discountAmount: 0,
        afterAmount: beforeAmount,
        detail: `不满足最低消费${minAmount}元，未生效`
      });
      continue;
    }

    const promoValue = promo.discountValue;
    switch (promo.type) {
      case 'discount':
        discountAmount = Number((beforeAmount * (1 - promoValue)).toFixed(2));
        currentAmount = Number((beforeAmount * promoValue).toFixed(2));
        currentAmount = Number(currentAmount);
        detail = `${promoValue * 10}折优惠，减免${discountAmount.toFixed(2)}元`;
        break;
      case 'full_reduction':
        discountAmount = promoValue;
        currentAmount = beforeAmount - promoValue;
        detail = `满${minAmount}减${promoValue}，减免${discountAmount.toFixed(2)}元`;
        break;
      case 'coupon':
        discountAmount = Math.min(promoValue, beforeAmount);
        currentAmount = beforeAmount - promoValue;
        detail = `优惠券抵扣${discountAmount.toFixed(2)}元`;
        break;
      case 'vip_discount':
        discountAmount = Number((beforeAmount * (1 - promoValue)).toFixed(2));
        currentAmount = Number((beforeAmount * promoValue).toFixed(2));
        currentAmount = Number(currentAmount);
        detail = `VIP${promoValue * 10}折，减免${discountAmount.toFixed(2)}元`;
        break;
      case 'package':
        discountAmount = promoValue;
        currentAmount = beforeAmount - promoValue;
        detail = `套餐优惠，减免${discountAmount.toFixed(2)}元`;
        break;
      default:
        detail = '未知优惠类型';
    }

    if (promo.maxDiscount && discountAmount > promo.maxDiscount) {
      const excess = discountAmount - promo.maxDiscount;
      discountAmount = promo.maxDiscount;
      currentAmount = beforeAmount - discountAmount;
      detail = `${detail}（已封顶，最高减免${promo.maxDiscount}元）`;
    }

    totalDiscount += discountAmount;

    steps.push({
      step: i + 1,
      promotionId: promo.id,
      promotionName: promo.name,
      promotionType: promo.type,
      beforeAmount,
      discountAmount,
      afterAmount: currentAmount,
      detail
    });
  }

  let hasNegativeProtection = false;
  let negativeProtectedAmount: number | undefined;

  if (currentAmount < 0) {
    hasNegativeProtection = true;
    negativeProtectedAmount = currentAmount;
    currentAmount = 0;
  }

  return {
    originalAmount,
    totalDiscount,
    finalAmount: currentAmount,
    steps,
    hasNegativeProtection,
    negativeProtectedAmount
  };
}

export type { Promotion };
