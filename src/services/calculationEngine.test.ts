import { describe, it, expect } from 'vitest';
import { calculatePromotions } from './calculationEngine';
import type { Promotion } from '../mock/promotions';

describe('calculatePromotions', () => {
  const discountPromo: Promotion = {
    id: '1',
    name: '8折优惠',
    type: 'discount',
    discountValue: 0.8,
    minAmount: 0,
    priority: 1,
    validFrom: '2024-01-01',
    validTo: '2024-12-31',
    status: 'active',
    description: '',
    createdAt: '2024-01-01T00:00:00.000Z'
  };

  const fullReductionPromo: Promotion = {
    id: '2',
    name: '满100减20',
    type: 'full_reduction',
    discountValue: 20,
    minAmount: 100,
    priority: 2,
    validFrom: '2024-01-01',
    validTo: '2024-12-31',
    status: 'active',
    description: '',
    createdAt: '2024-01-01T00:00:00.000Z'
  };

  describe('顺序影响测试：先折扣后满减 vs 先满减后折扣', () => {
    it('先折扣后满减：原价100元，8折后不满100，满减不生效，最终80元', () => {
      const result = calculatePromotions(100, [
        { ...discountPromo, priority: 1 },
        { ...fullReductionPromo, priority: 2 }
      ]);

      expect(result.originalAmount).toBe(100);
      expect(result.finalAmount).toBe(80);
      expect(result.totalDiscount).toBe(20);
      expect(result.steps).toHaveLength(2);
      expect(result.steps[0].detail).toContain('8折优惠');
      expect(result.steps[1].detail).toContain('不满足最低消费');
      expect(result.hasNegativeProtection).toBe(false);
    });

    it('先满减后折扣：原价100元，先减20再8折，最终64元', () => {
      const result = calculatePromotions(100, [
        { ...discountPromo, priority: 2 },
        { ...fullReductionPromo, priority: 1 }
      ]);

      expect(result.originalAmount).toBe(100);
      expect(result.finalAmount).toBe(64);
      expect(result.totalDiscount).toBe(36);
      expect(result.steps).toHaveLength(2);
      expect(result.steps[0].detail).toContain('满100减20');
      expect(result.steps[1].detail).toContain('8折优惠');
      expect(result.hasNegativeProtection).toBe(false);
    });

    it('两种顺序结果对比：先满减后折扣更优惠', () => {
      const discountFirst = calculatePromotions(100, [
        { ...discountPromo, priority: 1 },
        { ...fullReductionPromo, priority: 2 }
      ]);
      const fullReductionFirst = calculatePromotions(100, [
        { ...discountPromo, priority: 2 },
        { ...fullReductionPromo, priority: 1 }
      ]);

      expect(discountFirst.finalAmount).toBe(80);
      expect(fullReductionFirst.finalAmount).toBe(64);
      expect(fullReductionFirst.finalAmount).toBeLessThan(discountFirst.finalAmount);
    });
  });

  describe('最低消费测试：不满足条件的优惠跳过', () => {
    it('原价80元，满100减20不满足，优惠跳过', () => {
      const result = calculatePromotions(80, [fullReductionPromo]);

      expect(result.finalAmount).toBe(80);
      expect(result.totalDiscount).toBe(0);
      expect(result.steps[0].discountAmount).toBe(0);
      expect(result.steps[0].detail).toBe('不满足最低消费100元，未生效');
    });

    it('原价刚好100元，满减生效', () => {
      const result = calculatePromotions(100, [fullReductionPromo]);

      expect(result.finalAmount).toBe(80);
      expect(result.totalDiscount).toBe(20);
      expect(result.steps[0].detail).toContain('满100减20');
    });

    it('多优惠中部分不满足，只跳过不满足的', () => {
      const highMinPromo: Promotion = {
        id: '3',
        name: '满200减50',
        type: 'full_reduction',
        discountValue: 50,
        minAmount: 200,
        priority: 3,
        validFrom: '2024-01-01',
        validTo: '2024-12-31',
        status: 'active',
        description: '',
        createdAt: '2024-01-01T00:00:00.000Z'
      };

      const result = calculatePromotions(150, [fullReductionPromo, highMinPromo]);

      expect(result.finalAmount).toBe(130);
      expect(result.totalDiscount).toBe(20);
      expect(result.steps).toHaveLength(2);
      expect(result.steps[0].discountAmount).toBe(20);
      expect(result.steps[1].discountAmount).toBe(0);
    });
  });

  describe('优惠类型测试', () => {
    it('折扣优惠：8折，原价100元，最终80元', () => {
      const result = calculatePromotions(100, [discountPromo]);
      expect(result.finalAmount).toBe(80);
      expect(result.totalDiscount).toBe(20);
      expect(result.steps[0].detail).toContain('8折优惠');
    });

    it('满减优惠：满100减20，原价100元，最终80元', () => {
      const result = calculatePromotions(100, [fullReductionPromo]);
      expect(result.finalAmount).toBe(80);
      expect(result.totalDiscount).toBe(20);
      expect(result.steps[0].detail).toContain('满100减20');
    });

    it('优惠券优惠：50元优惠券，原价100元，最终50元', () => {
      const couponPromo: Promotion = {
        id: '4',
        name: '50元优惠券',
        type: 'coupon',
        discountValue: 50,
        minAmount: 0,
        priority: 1,
        validFrom: '2024-01-01',
        validTo: '2024-12-31',
        status: 'active',
        description: '',
        createdAt: '2024-01-01T00:00:00.000Z'
      };

      const result = calculatePromotions(100, [couponPromo]);
      expect(result.finalAmount).toBe(50);
      expect(result.totalDiscount).toBe(50);
      expect(result.steps[0].detail).toContain('优惠券抵扣');
    });

    it('VIP折扣优惠：85折，原价100元，最终85元', () => {
      const vipPromo: Promotion = {
        id: '5',
        name: 'VIP85折',
        type: 'vip_discount',
        discountValue: 0.85,
        minAmount: 0,
        priority: 1,
        validFrom: '2024-01-01',
        validTo: '2024-12-31',
        status: 'active',
        description: '',
        createdAt: '2024-01-01T00:00:00.000Z'
      };

      const result = calculatePromotions(100, [vipPromo]);
      expect(result.finalAmount).toBe(85);
      expect(result.totalDiscount).toBe(15);
      expect(result.steps[0].detail).toContain('VIP8.5折');
    });
  });

  describe('负数保护测试', () => {
    it('优惠后金额为负数时，最终金额设为0', () => {
      const couponPromo: Promotion = {
        id: '6',
        name: '200元优惠券',
        type: 'coupon',
        discountValue: 200,
        minAmount: 0,
        priority: 1,
        validFrom: '2024-01-01',
        validTo: '2024-12-31',
        status: 'active',
        description: '',
        createdAt: '2024-01-01T00:00:00.000Z'
      };

      const result = calculatePromotions(100, [couponPromo]);
      expect(result.finalAmount).toBe(0);
      expect(result.totalDiscount).toBe(100);
      expect(result.hasNegativeProtection).toBe(true);
      expect(result.negativeProtectedAmount).toBe(-100);
    });

    it('多优惠叠加后为负数时，最终金额设为0', () => {
      const coupon1: Promotion = {
        id: '7',
        name: '80元优惠券',
        type: 'coupon',
        discountValue: 80,
        minAmount: 0,
        priority: 1,
        validFrom: '2024-01-01',
        validTo: '2024-12-31',
        status: 'active',
        description: '',
        createdAt: '2024-01-01T00:00:00.000Z'
      };

      const coupon2: Promotion = {
        id: '8',
        name: '50元优惠券',
        type: 'coupon',
        discountValue: 50,
        minAmount: 0,
        priority: 2,
        validFrom: '2024-01-01',
        validTo: '2024-12-31',
        status: 'active',
        description: '',
        createdAt: '2024-01-01T00:00:00.000Z'
      };

      const result = calculatePromotions(100, [coupon1, coupon2]);
      expect(result.finalAmount).toBe(0);
      expect(result.totalDiscount).toBe(100);
      expect(result.hasNegativeProtection).toBe(true);
    });
  });

  describe('多优惠叠加测试', () => {
    it('满减+折扣+优惠券：先满减再折扣最后用券', () => {
      const couponPromo: Promotion = {
        id: '9',
        name: '10元优惠券',
        type: 'coupon',
        discountValue: 10,
        minAmount: 0,
        priority: 3,
        validFrom: '2024-01-01',
        validTo: '2024-12-31',
        status: 'active',
        description: '',
        createdAt: '2024-01-01T00:00:00.000Z'
      };

      const result = calculatePromotions(200, [
        { ...fullReductionPromo, priority: 1 },
        { ...discountPromo, priority: 2 },
        couponPromo
      ]);

      expect(result.originalAmount).toBe(200);
      expect(result.steps).toHaveLength(3);
      expect(result.steps[0].detail).toContain('满100减20');
      expect(result.steps[0].afterAmount).toBe(180);
      expect(result.steps[1].detail).toContain('8折优惠');
      expect(result.steps[1].afterAmount).toBe(144);
      expect(result.steps[2].detail).toContain('优惠券抵扣');
      expect(result.steps[2].afterAmount).toBe(134);
      expect(result.finalAmount).toBe(134);
      expect(result.totalDiscount).toBe(66);
    });

    it('按priority排序执行', () => {
      const couponPromo: Promotion = {
        id: '10',
        name: '10元优惠券',
        type: 'coupon',
        discountValue: 10,
        minAmount: 0,
        priority: 1,
        validFrom: '2024-01-01',
        validTo: '2024-12-31',
        status: 'active',
        description: '',
        createdAt: '2024-01-01T00:00:00.000Z'
      };

      const result = calculatePromotions(150, [
        { ...discountPromo, priority: 3 },
        { ...fullReductionPromo, priority: 2 },
        couponPromo
      ]);

      expect(result.steps[0].detail).toContain('优惠券抵扣');
      expect(result.steps[0].afterAmount).toBe(140);
      expect(result.steps[1].detail).toContain('满100减20');
      expect(result.steps[1].afterAmount).toBe(120);
      expect(result.steps[2].detail).toContain('8折优惠');
      expect(result.steps[2].afterAmount).toBe(96);
      expect(result.finalAmount).toBe(96);
    });
  });

  describe('最高优惠金额限制测试', () => {
    it('超过最高优惠金额时按最高金额减免', () => {
      const limitedPromo: Promotion = {
        id: '11',
        name: '7折优惠（最高减30）',
        type: 'discount',
        discountValue: 0.7,
        minAmount: 0,
        maxDiscount: 30,
        priority: 1,
        validFrom: '2024-01-01',
        validTo: '2024-12-31',
        status: 'active',
        description: '',
        createdAt: '2024-01-01T00:00:00.000Z'
      };

      const result = calculatePromotions(200, [limitedPromo]);
      expect(result.totalDiscount).toBe(30);
      expect(result.finalAmount).toBe(170);
      expect(result.steps[0].detail).toContain('已封顶');
    });

    it('未超过最高优惠金额时按实际减免', () => {
      const limitedPromo: Promotion = {
        id: '12',
        name: '7折优惠（最高减30）',
        type: 'discount',
        discountValue: 0.7,
        minAmount: 0,
        maxDiscount: 30,
        priority: 1,
        validFrom: '2024-01-01',
        validTo: '2024-12-31',
        status: 'active',
        description: '',
        createdAt: '2024-01-01T00:00:00.000Z'
      };

      const result = calculatePromotions(50, [limitedPromo]);
      expect(result.totalDiscount).toBe(15);
      expect(result.finalAmount).toBe(35);
      expect(result.steps[0].detail).not.toContain('已封顶');
    });
  });

  describe('精度测试', () => {
    it('金额保留两位小数', () => {
      const result = calculatePromotions(99.99, [discountPromo]);
      expect(result.finalAmount).toBe(79.99);
      expect(result.totalDiscount).toBe(20);
    });

    it('多步计算后仍保持精度', () => {
      const promo1: Promotion = {
        id: '13',
        name: '95折',
        type: 'discount',
        discountValue: 0.95,
        minAmount: 0,
        priority: 1,
        validFrom: '2024-01-01',
        validTo: '2024-12-31',
        status: 'active',
        description: '',
        createdAt: '2024-01-01T00:00:00.000Z'
      };

      const promo2: Promotion = {
        id: '14',
        name: '9折',
        type: 'discount',
        discountValue: 0.9,
        minAmount: 0,
        priority: 2,
        validFrom: '2024-01-01',
        validTo: '2024-12-31',
        status: 'active',
        description: '',
        createdAt: '2024-01-01T00:00:00.000Z'
      };

      const result = calculatePromotions(100, [promo1, promo2]);
      expect(result.finalAmount).toBe(85.5);
      expect(result.totalDiscount).toBe(14.5);
    });
  });
});
