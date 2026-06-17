import { usePromotionStore } from '../store';
import type { Promotion, PromotionStatus, PromotionType } from '../mock/promotions';
import type { CalculationResult } from './calculationEngine';
import { validateRequired } from '../utils/validation';
import { calculatePromotions } from './calculationEngine';

interface CreatePromotionParams {
  name: string;
  type: PromotionType;
  description: string;
  discountValue: number;
  minAmount?: number;
  maxDiscount?: number;
  priority: number;
  validFrom: string;
  validTo: string;
  applicableRoles?: string[];
  applicableCourts?: string[];
  applicableTimeSlots?: string[];
  usageLimit?: number;
}

interface UpdatePromotionParams {
  name?: string;
  type?: PromotionType;
  description?: string;
  discountValue?: number;
  minAmount?: number;
  maxDiscount?: number;
  priority?: number;
  status?: PromotionStatus;
  validFrom?: string;
  validTo?: string;
  applicableRoles?: string[];
  applicableCourts?: string[];
  applicableTimeSlots?: string[];
  usageLimit?: number;
}

const getTimeSlot = (time: string): 'morning' | 'afternoon' | 'evening' => {
  const hour = parseInt(time.split(':')[0], 10);
  if (hour >= 6 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 18) return 'afternoon';
  return 'evening';
};

export const promotionService = {
  getPromotionList: (filter?: {
    status?: PromotionStatus;
    type?: PromotionType;
    isActive?: boolean;
  }): Promotion[] => {
    const store = usePromotionStore.getState();
    if (filter) {
      return store.filterPromotions(filter);
    }
    return store.promotions;
  },

  getPromotionById: (id: string): Promotion | undefined => {
    const store = usePromotionStore.getState();
    return store.getPromotionById(id);
  },

  getActivePromotions: (): Promotion[] => {
    const store = usePromotionStore.getState();
    return store.getActivePromotions();
  },

  createPromotion: (params: CreatePromotionParams): Promotion => {
    if (!validateRequired(params.name)) {
      throw new Error('请输入优惠名称');
    }
    if (!validateRequired(params.type)) {
      throw new Error('请选择优惠类型');
    }
    if (params.discountValue === undefined || params.discountValue <= 0) {
      throw new Error('请输入有效的优惠值');
    }
    if (params.type === 'discount' && (params.discountValue <= 0 || params.discountValue >= 1)) {
      throw new Error('折扣优惠值必须在0到1之间');
    }
    if (!validateRequired(params.priority)) {
      throw new Error('请设置优先级');
    }
    if (!validateRequired(params.validFrom) || !validateRequired(params.validTo)) {
      throw new Error('请设置有效期');
    }
    if (new Date(params.validFrom) >= new Date(params.validTo)) {
      throw new Error('有效期开始时间必须早于结束时间');
    }

    const store = usePromotionStore.getState();
    const existingPromotion = store.promotions.find((p) => p.name === params.name);
    if (existingPromotion) {
      throw new Error('优惠名称已存在');
    }

    return store.addPromotion({
      ...params,
      status: 'active',
      usedCount: 0,
    });
  },

  updatePromotion: (id: string, params: UpdatePromotionParams): void => {
    const store = usePromotionStore.getState();
    const existingPromotion = store.getPromotionById(id);
    if (!existingPromotion) {
      throw new Error('优惠不存在');
    }

    if (params.name && params.name !== existingPromotion.name) {
      const duplicatePromotion = store.promotions.find(
        (p) => p.name === params.name && p.id !== id
      );
      if (duplicatePromotion) {
        throw new Error('优惠名称已存在');
      }
    }

    if (params.validFrom && params.validTo) {
      if (new Date(params.validFrom) >= new Date(params.validTo)) {
        throw new Error('有效期开始时间必须早于结束时间');
      }
    } else if (params.validFrom) {
      if (new Date(params.validFrom) >= new Date(existingPromotion.validTo)) {
        throw new Error('有效期开始时间必须早于结束时间');
      }
    } else if (params.validTo) {
      if (new Date(existingPromotion.validFrom) >= new Date(params.validTo)) {
        throw new Error('有效期开始时间必须早于结束时间');
      }
    }

    if (params.type === 'discount' && params.discountValue !== undefined) {
      if (params.discountValue <= 0 || params.discountValue >= 1) {
        throw new Error('折扣优惠值必须在0到1之间');
      }
    }

    store.updatePromotion(id, params);
  },

  deletePromotion: (id: string): void => {
    const store = usePromotionStore.getState();
    const existingPromotion = store.getPromotionById(id);
    if (!existingPromotion) {
      throw new Error('优惠不存在');
    }

    if (existingPromotion.status === 'active') {
      throw new Error('请先停用该优惠后再删除');
    }

    store.deletePromotion(id);
  },

  updatePriority: (id: string, priority: number): void => {
    if (priority < 0) {
      throw new Error('优先级不能为负数');
    }

    const store = usePromotionStore.getState();
    const existingPromotion = store.getPromotionById(id);
    if (!existingPromotion) {
      throw new Error('优惠不存在');
    }

    store.updatePriority(id, priority);
  },

  adjustPriorities: (idOrders: { id: string; priority: number }[]): void => {
    if (!Array.isArray(idOrders) || idOrders.length === 0) {
      throw new Error('请提供优先级调整数据');
    }

    const store = usePromotionStore.getState();
    for (const order of idOrders) {
      const promotion = store.getPromotionById(order.id);
      if (!promotion) {
        throw new Error(`优惠ID ${order.id} 不存在`);
      }
      if (order.priority < 0) {
        throw new Error('优先级不能为负数');
      }
    }

    store.adjustPriorities(idOrders);
  },

  getApplicablePromotions: (
    amount: number,
    userRole?: string,
    courtType?: string,
    startTime?: string
  ): Promotion[] => {
    if (amount <= 0) {
      return [];
    }

    const timeSlot = startTime ? getTimeSlot(startTime) : undefined;
    const store = usePromotionStore.getState();
    return store.getApplicablePromotions(amount, userRole, courtType, timeSlot);
  },

  calculatePromotionAmount: (
    originalAmount: number,
    promotionIds: string[]
  ): CalculationResult => {
    if (originalAmount <= 0) {
      return {
        originalAmount: 0,
        totalDiscount: 0,
        finalAmount: 0,
        steps: [],
        hasNegativeProtection: false,
      };
    }

    const store = usePromotionStore.getState();
    const promotions: Promotion[] = [];

    for (const promoId of promotionIds) {
      const promo = store.getPromotionById(promoId);
      if (promo && promo.status === 'active') {
        promotions.push(promo);
      }
    }

    return calculatePromotions(originalAmount, promotions);
  },

  calculateBestDiscount: (
    originalAmount: number,
    userRole?: string,
    courtType?: string,
    startTime?: string
  ): {
    bestPromotions: Promotion[];
    calculationResult: CalculationResult;
  } => {
    const applicablePromotions = promotionService.getApplicablePromotions(
      originalAmount,
      userRole,
      courtType,
      startTime
    );

    const sortedPromotions = [...applicablePromotions].sort((a, b) => a.priority - b.priority);
    const calculationResult = calculatePromotions(originalAmount, sortedPromotions);

    return {
      bestPromotions: sortedPromotions,
      calculationResult,
    };
  },

  togglePromotionStatus: (id: string): void => {
    const store = usePromotionStore.getState();
    const existingPromotion = store.getPromotionById(id);
    if (!existingPromotion) {
      throw new Error('优惠不存在');
    }

    const newStatus: PromotionStatus = existingPromotion.status === 'active' ? 'inactive' : 'active';
    store.updatePromotion(id, { status: newStatus });
  },

  incrementUsedCount: (id: string): void => {
    const store = usePromotionStore.getState();
    const existingPromotion = store.getPromotionById(id);
    if (!existingPromotion) {
      throw new Error('优惠不存在');
    }

    const usedCount = (existingPromotion.usedCount || 0) + 1;
    store.updatePromotion(id, { usedCount });
  },
};
