import { useBookingStore } from '../store';
import { useCourtStore } from '../store';
import { usePromotionStore } from '../store';
import { useBillStore } from '../store';
import type { Booking, BookingType, BookingStatus } from '../mock/bookings';
import type { Court } from '../mock/courts';
import type { Promotion } from '../mock/promotions';
import type { CalculationResult } from './calculationEngine';
import { validateRequired, validateTimeRange } from '../utils/validation';
import { calculateDuration } from '../utils/dateUtils';
import { roundToTwo } from '../utils/numberUtils';
import { calculatePromotions } from './calculationEngine';

interface CreateBookingParams {
  userId: string;
  courtId: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  bookingType?: BookingType;
  ruleId?: string;
  playerCount?: number;
  playerNames?: string[];
  remark?: string;
  promotionIds?: string[];
}

interface UpdateBookingParams {
  courtId?: string;
  bookingDate?: string;
  startTime?: string;
  endTime?: string;
  playerCount?: number;
  playerNames?: string[];
  remark?: string;
  status?: BookingStatus;
}

const getTimeSlot = (time: string): 'morning' | 'afternoon' | 'evening' => {
  const hour = parseInt(time.split(':')[0], 10);
  if (hour >= 6 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 18) return 'afternoon';
  return 'evening';
};

const getCourtPrice = (court: Court, time: string): number => {
  const timeSlot = getTimeSlot(time);
  const priceConfig = court.prices.find((p) => p.timeSlot === timeSlot);
  return priceConfig?.price ?? 0;
};

export const bookingService = {
  getBookingList: (filter?: {
    date?: string;
    courtId?: string;
    userId?: string;
    status?: BookingStatus;
    type?: BookingType;
    startDate?: string;
    endDate?: string;
  }): Booking[] => {
    const store = useBookingStore.getState();
    if (filter) {
      return store.filterBookings(filter);
    }
    return store.bookings;
  },

  getBookingById: (id: string): Booking | undefined => {
    const store = useBookingStore.getState();
    return store.getBookingById(id);
  },

  getBookingsByDate: (date: string): Booking[] => {
    const store = useBookingStore.getState();
    return store.getBookingsByDate(date);
  },

  getBookingsByCourt: (courtId: string): Booking[] => {
    const store = useBookingStore.getState();
    return store.getBookingsByCourt(courtId);
  },

  getBookingsByUser: (userId: string): Booking[] => {
    const store = useBookingStore.getState();
    return store.getBookingsByUser(userId);
  },

  calculateBookingAmount: (
    courtId: string,
    startTime: string,
    endTime: string,
    promotionIds?: string[]
  ): {
    originalAmount: number;
    discountAmount: number;
    finalAmount: number;
    duration: number;
    calculationResult?: CalculationResult;
  } => {
    const courtStore = useCourtStore.getState();
    const court = courtStore.getCourtById(courtId);
    if (!court) {
      throw new Error('球场不存在');
    }

    if (!validateTimeRange(startTime, endTime)) {
      throw new Error('结束时间必须晚于开始时间');
    }

    const duration = calculateDuration(startTime, endTime);
    const price = getCourtPrice(court, startTime);
    const originalAmount = roundToTwo(price * duration);

    let discountAmount = 0;
    let finalAmount = originalAmount;
    let calculationResult: CalculationResult | undefined;

    if (promotionIds && promotionIds.length > 0) {
      const promotionStore = usePromotionStore.getState();
      const promotions: Promotion[] = [];
      for (const promoId of promotionIds) {
        const promo = promotionStore.getPromotionById(promoId);
        if (promo && promo.status === 'active') {
          promotions.push(promo);
        }
      }

      if (promotions.length > 0) {
        calculationResult = calculatePromotions(originalAmount, promotions);
        discountAmount = calculationResult.totalDiscount;
        finalAmount = calculationResult.finalAmount;
      }
    }

    return {
      originalAmount,
      discountAmount,
      finalAmount,
      duration,
      calculationResult,
    };
  },

  createBooking: (params: CreateBookingParams): Booking => {
    if (!validateRequired(params.userId)) {
      throw new Error('用户信息不能为空');
    }
    if (!validateRequired(params.courtId)) {
      throw new Error('请选择球场');
    }
    if (!validateRequired(params.bookingDate)) {
      throw new Error('请选择预订日期');
    }
    if (!validateRequired(params.startTime) || !validateRequired(params.endTime)) {
      throw new Error('请选择预订时间');
    }
    if (!validateTimeRange(params.startTime, params.endTime)) {
      throw new Error('结束时间必须晚于开始时间');
    }

    const bookingStore = useBookingStore.getState();
    const isAvailable = bookingStore.checkCourtAvailability(
      params.courtId,
      params.bookingDate,
      params.startTime,
      params.endTime
    );
    if (!isAvailable) {
      throw new Error('该时段已被预订，请选择其他时间');
    }

    const { originalAmount, discountAmount, finalAmount, duration } = bookingService.calculateBookingAmount(
      params.courtId,
      params.startTime,
      params.endTime,
      params.promotionIds
    );

    const booking = bookingStore.createBooking({
      userId: params.userId,
      courtId: params.courtId,
      bookingType: params.bookingType || 'single',
      ruleId: params.ruleId,
      bookingDate: params.bookingDate,
      startTime: params.startTime,
      endTime: params.endTime,
      duration,
      price: originalAmount,
      discountAmount: discountAmount > 0 ? discountAmount : undefined,
      promotionId: params.promotionIds?.[0],
      finalAmount,
      status: 'pending',
      playerCount: params.playerCount,
      playerNames: params.playerNames,
      remark: params.remark,
    });

    return booking;
  },

  updateBooking: (id: string, params: UpdateBookingParams): void => {
    const bookingStore = useBookingStore.getState();
    const existingBooking = bookingStore.getBookingById(id);
    if (!existingBooking) {
      throw new Error('预订不存在');
    }

    if (existingBooking.status === 'cancelled' || existingBooking.status === 'completed') {
      throw new Error('该预订状态不允许修改');
    }

    if (params.courtId || params.bookingDate || params.startTime || params.endTime) {
      const courtId = params.courtId || existingBooking.courtId;
      const bookingDate = params.bookingDate || existingBooking.bookingDate;
      const startTime = params.startTime || existingBooking.startTime;
      const endTime = params.endTime || existingBooking.endTime;

      if (!validateTimeRange(startTime, endTime)) {
        throw new Error('结束时间必须晚于开始时间');
      }

      const isAvailable = bookingStore.checkCourtAvailability(
        courtId,
        bookingDate,
        startTime,
        endTime,
        id
      );
      if (!isAvailable) {
        throw new Error('该时段已被预订，请选择其他时间');
      }

      if (params.startTime || params.endTime || params.courtId) {
        const { originalAmount, discountAmount, finalAmount, duration } = bookingService.calculateBookingAmount(
          courtId,
          startTime,
          endTime
        );
        bookingStore.updateBooking(id, {
          ...params,
          duration,
          price: originalAmount,
          discountAmount: discountAmount > 0 ? discountAmount : undefined,
          finalAmount,
        });
        return;
      }
    }

    bookingStore.updateBooking(id, params);
  },

  cancelBooking: (id: string, reason?: string): void => {
    const bookingStore = useBookingStore.getState();
    const existingBooking = bookingStore.getBookingById(id);
    if (!existingBooking) {
      throw new Error('预订不存在');
    }

    if (existingBooking.status === 'cancelled' || existingBooking.status === 'completed') {
      throw new Error('该预订状态不允许取消');
    }

    bookingStore.cancelBooking(id, reason);

    const billStore = useBillStore.getState();
    const bill = billStore.getBillByBookingId(id);
    if (bill) {
      if (bill.status === 'paid') {
        billStore.processRefund(bill.id, undefined, reason || '预订取消');
      } else if (bill.status !== 'cancelled') {
        billStore.cancelBill(bill.id, reason || '预订取消');
      }
    }
  },

  completeBooking: (id: string): void => {
    const bookingStore = useBookingStore.getState();
    const existingBooking = bookingStore.getBookingById(id);
    if (!existingBooking) {
      throw new Error('预订不存在');
    }

    if (existingBooking.status !== 'confirmed' && existingBooking.status !== 'pending') {
      throw new Error('该预订状态不允许标记为已完成');
    }

    bookingStore.updateBooking(id, { status: 'completed' });
  },

  confirmBooking: (id: string): void => {
    const bookingStore = useBookingStore.getState();
    const existingBooking = bookingStore.getBookingById(id);
    if (!existingBooking) {
      throw new Error('预订不存在');
    }

    if (existingBooking.status !== 'pending') {
      throw new Error('该预订状态不允许确认');
    }

    bookingStore.updateBooking(id, { status: 'confirmed' });
  },

  getBookingsByPeriodRuleId: (ruleId: string): Booking[] => {
    const bookingStore = useBookingStore.getState();
    return bookingStore.bookings.filter((b) => b.ruleId === ruleId);
  },

  updateSinglePeriodBooking: (id: string, params: UpdateBookingParams): void => {
    const bookingStore = useBookingStore.getState();
    const existingBooking = bookingStore.getBookingById(id);
    if (!existingBooking) {
      throw new Error('预订不存在');
    }

    if (!existingBooking.ruleId) {
      throw new Error('该预订不属于周期预订');
    }

    const ruleIdToPreserve = existingBooking.ruleId;

    bookingStore.updateBooking(id, {
      ...params,
      ruleId: undefined,
      originalRuleId: ruleIdToPreserve,
    });
  },
};
