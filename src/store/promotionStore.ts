import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import { promotions, type Promotion, type PromotionStatus, type PromotionType } from '../mock/promotions';
import { getLocalStorage, setLocalStorage } from '../utils/storage';

interface PromotionFilter {
  status?: PromotionStatus;
  type?: PromotionType;
  isActive?: boolean;
}

interface PromotionState {
  promotions: Promotion[];
}

interface PromotionActions {
  addPromotion: (promotion: Omit<Promotion, 'id' | 'createdAt'>) => Promotion;
  updatePromotion: (id: string, promotion: Partial<Promotion>) => void;
  deletePromotion: (id: string) => void;
  getPromotionById: (id: string) => Promotion | undefined;
  filterPromotions: (filter: PromotionFilter) => Promotion[];
  getActivePromotions: () => Promotion[];
  updatePriority: (id: string, priority: number) => void;
  adjustPriorities: (idOrders: { id: string; priority: number }[]) => void;
  getApplicablePromotions: (amount: number, userRole?: string, courtType?: string, timeSlot?: string) => Promotion[];
  calculateDiscount: (amount: number, promotion: Promotion) => number;
}

const STORAGE_KEY = 'badminton-promotion-store';

const getInitialState = (): PromotionState => {
  const stored = getLocalStorage<PromotionState>(STORAGE_KEY);
  if (stored) {
    return stored;
  }
  return {
    promotions,
  };
};

const getTimeSlot = (time: string): string => {
  const hour = parseInt(time.split(':')[0], 10);
  if (hour >= 6 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 18) return 'afternoon';
  return 'evening';
};

export const usePromotionStore = create<PromotionState & PromotionActions>()(
  persist(
    (set, get) => ({
      ...getInitialState(),

      addPromotion: (promotionData) => {
        const newPromotion: Promotion = {
          ...promotionData,
          id: uuidv4(),
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ promotions: [...state.promotions, newPromotion] }));
        setLocalStorage(STORAGE_KEY, get());
        return newPromotion;
      },

      updatePromotion: (id, promotionData) => {
        set((state) => ({
          promotions: state.promotions.map((p) =>
            p.id === id ? { ...p, ...promotionData } : p
          ),
        }));
        setLocalStorage(STORAGE_KEY, get());
      },

      deletePromotion: (id) => {
        set((state) => ({
          promotions: state.promotions.filter((p) => p.id !== id),
        }));
        setLocalStorage(STORAGE_KEY, get());
      },

      getPromotionById: (id) => {
        return get().promotions.find((p) => p.id === id);
      },

      filterPromotions: (filter) => {
        return get().promotions.filter((promotion) => {
          if (filter.status && promotion.status !== filter.status) return false;
          if (filter.type && promotion.type !== filter.type) return false;
          if (filter.isActive && promotion.status !== 'active') return false;
          return true;
        });
      },

      getActivePromotions: () => {
        const now = new Date();
        return get().promotions.filter(
          (p) =>
            p.status === 'active' &&
            new Date(p.validFrom) <= now &&
            new Date(p.validTo) >= now
        );
      },

      updatePriority: (id, priority) => {
        set((state) => ({
          promotions: state.promotions.map((p) =>
            p.id === id ? { ...p, priority } : p
          ),
        }));
        setLocalStorage(STORAGE_KEY, get());
      },

      adjustPriorities: (idOrders) => {
        set((state) => ({
          promotions: state.promotions.map((p) => {
            const order = idOrders.find((o) => o.id === p.id);
            return order ? { ...p, priority: order.priority } : p;
          }),
        }));
        setLocalStorage(STORAGE_KEY, get());
      },

      getApplicablePromotions: (amount, userRole, courtType, timeSlot) => {
        const now = new Date();
        return get()
          .promotions.filter((p) => {
            if (p.status !== 'active') return false;
            if (new Date(p.validFrom) > now || new Date(p.validTo) < now) return false;
            if (p.minAmount !== undefined && amount < p.minAmount) return false;
            if (p.applicableRoles && userRole && !p.applicableRoles.includes(userRole)) return false;
            if (p.applicableCourts && courtType && !p.applicableCourts.includes(courtType)) return false;
            if (p.applicableTimeSlots && timeSlot && !p.applicableTimeSlots.includes(timeSlot)) return false;
            return true;
          })
          .sort((a, b) => a.priority - b.priority);
      },

      calculateDiscount: (amount, promotion) => {
        let discount = 0;
        switch (promotion.type) {
          case 'discount':
            discount = amount * (1 - promotion.discountValue);
            break;
          case 'full_reduction':
            discount = promotion.discountValue;
            break;
          case 'coupon':
            discount = promotion.discountValue;
            break;
          case 'vip_discount':
            discount = amount * (1 - promotion.discountValue);
            break;
          case 'package':
            discount = promotion.discountValue;
            break;
        }
        if (promotion.maxDiscount !== undefined) {
          discount = Math.min(discount, promotion.maxDiscount);
        }
        return Math.max(0, Math.min(discount, amount));
      },
    }),
    {
      name: STORAGE_KEY,
    }
  )
);
