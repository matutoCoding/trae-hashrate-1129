import { usePeriodStore } from '../store';
import { useBookingStore } from '../store';
import { useCourtStore } from '../store';
import { useUserStore } from '../store';
import type { BookingRule, RuleStatus, DayOfWeek, CycleType } from '../mock/rules';
import type { Booking } from '../mock/bookings';
import { validateRequired, validateTimeRange } from '../utils/validation';
import { formatDate, addDaysToDate } from '../utils/dateUtils';
import { bookingService } from './bookingService';

const getNthDayOfWeekInMonth = (year: number, month: number, dayOfWeek: number, nth: number): Date | null => {
  const firstDay = new Date(year, month, 1);
  const firstDayOfWeek = firstDay.getDay();
  let date = 1 + ((dayOfWeek - firstDayOfWeek + 7) % 7);
  date += (nth - 1) * 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  if (date > daysInMonth) return null;
  return new Date(year, month, date);
};

interface CreatePeriodRuleParams {
  name: string;
  description: string;
  courtId: string;
  cycleType?: CycleType;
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
  participantIds?: string[];
}

interface UpdatePeriodRuleParams {
  name?: string;
  description?: string;
  courtId?: string;
  cycleType?: CycleType;
  daysOfWeek?: DayOfWeek[];
  startTime?: string;
  endTime?: string;
  duration?: number;
  price?: number;
  discountPrice?: number;
  maxWeeks?: number;
  startDate?: string;
  endDate?: string;
  autoRenew?: boolean;
  status?: RuleStatus;
  participantIds?: string[];
}

interface GeneratedBookingPreview {
  date: string;
  courtId: string;
  startTime: string;
  endTime: string;
  price: number;
  isAvailable: boolean;
  conflictBookingId?: string;
}

export const periodService = {
  getRuleList: (filter?: {
    userId?: string;
    status?: RuleStatus;
    courtId?: string;
  }): BookingRule[] => {
    const store = usePeriodStore.getState();
    if (filter?.userId) {
      return store.getRulesByUser(filter.userId);
    }
    if (filter?.status === 'active') {
      return store.getActiveRules();
    }
    return store.rules;
  },

  getRuleById: (id: string): BookingRule | undefined => {
    const store = usePeriodStore.getState();
    return store.getRuleById(id);
  },

  generatePeriodDates: (
    startDate: string,
    daysOfWeek: number[],
    cycleType: CycleType,
    maxWeeks?: number,
    endDate?: string
  ): string[] => {
    const dates: string[] = [];
    const start = new Date(startDate + 'T00:00:00');
    const end = endDate ? new Date(endDate + 'T00:00:00') : null;
    const weekStartRef = new Date(start);
    weekStartRef.setDate(start.getDate() - start.getDay());

    const maxDate = maxWeeks
      ? new Date(weekStartRef.getTime() + maxWeeks * 7 * 24 * 60 * 60 * 1000)
      : null;

    if (cycleType === 'monthly') {
      const startDayOfWeek = start.getDay();
      const startDateNum = start.getDate();
      const nthOfWeek = Math.ceil(startDateNum / 7);

      let year = start.getFullYear();
      let month = start.getMonth();

      while (true) {
        const candidate = getNthDayOfWeekInMonth(year, month, startDayOfWeek, nthOfWeek);
        if (candidate && candidate >= start) {
          if (end && candidate > end) break;
          if (maxDate && candidate > maxDate) break;
          if (dates.length > 24) break;
          dates.push(formatDate(candidate, 'yyyy-MM-dd'));
        }

        month++;
        if (month > 11) {
          month = 0;
          year++;
        }

        if (end && new Date(year, month, 1) > end) break;
        if (maxDate && new Date(year, month, 1) > maxDate) break;
      }

      return dates;
    }

    let current = new Date(start);
    current.setHours(0, 0, 0, 0);

    let iterations = 0;
    const maxIterations = 366 * 2;

    while (iterations < maxIterations) {
      iterations++;
      if (end && current > end) break;
      if (maxDate && current > maxDate) break;

      const currentDayOfWeek = current.getDay();

      if (daysOfWeek.includes(currentDayOfWeek)) {
        const weekStart = new Date(current);
        weekStart.setDate(current.getDate() - current.getDay());
        const weeksDiff = Math.round((weekStart.getTime() - weekStartRef.getTime()) / (7 * 24 * 60 * 60 * 1000));

        let shouldInclude = false;

        if (cycleType === 'weekly') {
          shouldInclude = true;
        } else if (cycleType === 'biweekly') {
          shouldInclude = weeksDiff % 2 === 0;
        }

        if (shouldInclude && current >= start) {
          dates.push(formatDate(current, 'yyyy-MM-dd'));
        }
      }

      current = addDaysToDate(current, 1);
    }

    return dates;
  },

  previewGeneratedBookings: (
    params: Omit<CreatePeriodRuleParams, 'name' | 'description' | 'userId' | 'autoRenew'>
  ): GeneratedBookingPreview[] => {
    if (!validateRequired(params.courtId)) {
      throw new Error('请选择球场');
    }
    if (!Array.isArray(params.daysOfWeek) || params.daysOfWeek.length === 0) {
      throw new Error('请选择周期日期');
    }
    if (!validateRequired(params.startTime) || !validateRequired(params.endTime)) {
      throw new Error('请选择时间');
    }
    if (!validateTimeRange(params.startTime, params.endTime)) {
      throw new Error('结束时间必须晚于开始时间');
    }
    if (!validateRequired(params.startDate)) {
      throw new Error('请选择开始日期');
    }

    const courtStore = useCourtStore.getState();
    const court = courtStore.getCourtById(params.courtId);
    if (!court) {
      throw new Error('球场不存在');
    }

    const bookingStore = useBookingStore.getState();
    const dates = periodService.generatePeriodDates(
      params.startDate,
      params.daysOfWeek,
      params.cycleType || 'weekly',
      params.maxWeeks,
      params.endDate
    );

    const price = params.discountPrice || params.price;

    return dates.map((date) => {
      const isAvailable = bookingStore.checkCourtAvailability(
        params.courtId,
        date,
        params.startTime,
        params.endTime
      );

      let conflictBookingId: string | undefined;
      if (!isAvailable) {
        const conflictBooking = bookingStore.bookings.find(
          (b) =>
            b.courtId === params.courtId &&
            b.bookingDate === date &&
            b.status !== 'cancelled' &&
            !(params.startTime >= b.endTime || params.endTime <= b.startTime)
        );
        conflictBookingId = conflictBooking?.id;
      }

      return {
        date,
        courtId: params.courtId,
        startTime: params.startTime,
        endTime: params.endTime,
        price: price * params.duration,
        isAvailable,
        conflictBookingId,
      };
    });
  },

  checkPeriodConflict: (
    params: Omit<CreatePeriodRuleParams, 'name' | 'description' | 'userId' | 'autoRenew'>,
    excludeRuleId?: string
  ): { hasConflict: boolean; conflicts: GeneratedBookingPreview[] } => {
    const previews = periodService.previewGeneratedBookings(params);
    const conflicts = previews.filter((p) => !p.isAvailable);

    if (excludeRuleId) {
      const existingBookings = bookingService.getBookingsByPeriodRuleId(excludeRuleId);
      const validConflicts = conflicts.filter(
        (c) => !existingBookings.some((b) => b.id === c.conflictBookingId)
      );
      return {
        hasConflict: validConflicts.length > 0,
        conflicts: validConflicts,
      };
    }

    return {
      hasConflict: conflicts.length > 0,
      conflicts,
    };
  },

  createPeriodRule: (params: CreatePeriodRuleParams): BookingRule => {
    if (!validateRequired(params.name)) {
      throw new Error('请输入周期名称');
    }
    if (!validateRequired(params.courtId)) {
      throw new Error('请选择球场');
    }
    if (!Array.isArray(params.daysOfWeek) || params.daysOfWeek.length === 0) {
      throw new Error('请选择周期日期');
    }
    if (!validateRequired(params.startTime) || !validateRequired(params.endTime)) {
      throw new Error('请选择时间');
    }
    if (!validateTimeRange(params.startTime, params.endTime)) {
      throw new Error('结束时间必须晚于开始时间');
    }
    if (!validateRequired(params.startDate)) {
      throw new Error('请选择开始日期');
    }
    if (!validateRequired(params.userId)) {
      throw new Error('用户信息不能为空');
    }

    const { hasConflict, conflicts } = periodService.checkPeriodConflict(params);
    if (hasConflict) {
      const conflictDates = conflicts.map((c) => c.date).join(', ');
      throw new Error(`以下日期存在冲突：${conflictDates}`);
    }

    const store = usePeriodStore.getState();
    const rule = store.createRule({
      name: params.name,
      description: params.description,
      courtId: params.courtId,
      cycleType: params.cycleType || 'weekly',
      daysOfWeek: params.daysOfWeek,
      startTime: params.startTime,
      endTime: params.endTime,
      duration: params.duration,
      price: params.price,
      discountPrice: params.discountPrice,
      userId: params.userId,
      maxWeeks: params.maxWeeks,
      startDate: params.startDate,
      endDate: params.endDate,
      autoRenew: params.autoRenew,
      participantIds: params.participantIds,
      status: 'active',
    });

    periodService.generateBookingsForRule(rule.id, params.participantIds);

    return rule;
  },

  generateBookingsForRule: (ruleId: string, participantIds?: string[]): Booking[] => {
    const store = usePeriodStore.getState();
    const rule = store.getRuleById(ruleId);
    if (!rule) {
      throw new Error('周期规则不存在');
    }

    const bookingStore = useBookingStore.getState();
    const userState = useUserStore.getState();
    const dates = periodService.generatePeriodDates(
      rule.startDate,
      rule.daysOfWeek,
      rule.cycleType || 'weekly',
      rule.maxWeeks,
      rule.endDate
    );

    const price = rule.discountPrice || rule.price;
    const createdBookings: Booking[] = [];

    const resolvedParticipantIds = participantIds || rule.participantIds || [];
    const participantNames = resolvedParticipantIds.map((id) => {
      const user = userState.users.find((u) => u.id === id);
      return user?.realName || '';
    }).filter(Boolean);

    for (const date of dates) {
      const isAvailable = bookingStore.checkCourtAvailability(
        rule.courtId,
        date,
        rule.startTime,
        rule.endTime
      );
      if (!isAvailable) continue;

      const booking = bookingStore.createBooking({
        userId: rule.userId,
        courtId: rule.courtId,
        bookingType: rule.cycleType === 'monthly' ? 'monthly' : 'weekly',
        ruleId: rule.id,
        bookingDate: date,
        startTime: rule.startTime,
        endTime: rule.endTime,
        duration: rule.duration,
        price: price * rule.duration,
        finalAmount: price * rule.duration,
        status: 'confirmed',
        playerCount: participantNames.length || undefined,
        playerNames: participantNames.length > 0 ? participantNames : undefined,
      });

      createdBookings.push(booking);
    }

    return createdBookings;
  },

  updatePeriodRule: (id: string, params: UpdatePeriodRuleParams): void => {
    const store = usePeriodStore.getState();
    const existingRule = store.getRuleById(id);
    if (!existingRule) {
      throw new Error('周期规则不存在');
    }

    if (existingRule.status !== 'active' && params.status === undefined) {
      throw new Error('该周期规则状态不允许修改');
    }

    const needsRegeneration = params.cycleType !== undefined && params.cycleType !== existingRule.cycleType;

    if (params.courtId || params.daysOfWeek || params.startTime || params.endTime || params.startDate || params.endDate || params.maxWeeks || needsRegeneration) {
      const checkParams = {
        courtId: params.courtId || existingRule.courtId,
        cycleType: params.cycleType || existingRule.cycleType,
        daysOfWeek: params.daysOfWeek || existingRule.daysOfWeek,
        startTime: params.startTime || existingRule.startTime,
        endTime: params.endTime || existingRule.endTime,
        duration: params.duration || existingRule.duration,
        price: params.price || existingRule.price,
        discountPrice: params.discountPrice || existingRule.discountPrice,
        startDate: params.startDate || existingRule.startDate,
        endDate: params.endDate || existingRule.endDate,
        maxWeeks: params.maxWeeks || existingRule.maxWeeks,
      };

      const { hasConflict, conflicts } = periodService.checkPeriodConflict(checkParams, id);
      if (hasConflict) {
        const conflictDates = conflicts.map((c) => c.date).join(', ');
        throw new Error(`以下日期存在冲突：${conflictDates}`);
      }
    }

    store.updateRule(id, params);

    if (params.courtId || params.daysOfWeek || params.startTime || params.endTime || params.startDate || params.endDate || params.maxWeeks || needsRegeneration) {
      const bookingStore = useBookingStore.getState();
      const existingBookings = bookingService.getBookingsByPeriodRuleId(id);
      const futureBookings = existingBookings.filter(
        (b) => b.bookingDate >= formatDate(new Date(), 'yyyy-MM-dd') && b.status !== 'cancelled'
      );

      for (const booking of futureBookings) {
        bookingStore.cancelBooking(booking.id, '周期规则变更，自动取消');
      }

      periodService.generateBookingsForRule(id, params.participantIds || existingRule.participantIds);
    }
  },

  updateRuleStatus: (id: string, status: RuleStatus): void => {
    const store = usePeriodStore.getState();
    const existingRule = store.getRuleById(id);
    if (!existingRule) {
      throw new Error('周期规则不存在');
    }

    store.updateRuleStatus(id, status);

    if (status === 'inactive') {
      const bookingStore = useBookingStore.getState();
      const existingBookings = bookingService.getBookingsByPeriodRuleId(id);
      const futureBookings = existingBookings.filter(
        (b) => b.bookingDate >= formatDate(new Date(), 'yyyy-MM-dd') && b.status !== 'cancelled'
      );

      for (const booking of futureBookings) {
        bookingStore.cancelBooking(booking.id, '周期规则已停用');
      }
    }
  },

  deletePeriodRule: (id: string): void => {
    const store = usePeriodStore.getState();
    const existingRule = store.getRuleById(id);
    if (!existingRule) {
      throw new Error('周期规则不存在');
    }

    const existingBookings = bookingService.getBookingsByPeriodRuleId(id);
    const activeBookings = existingBookings.filter(
      (b) => b.status !== 'cancelled' && b.status !== 'completed'
    );
    if (activeBookings.length > 0) {
      throw new Error('该周期存在未完成的预订，无法删除');
    }

    store.deleteRule(id);
  },

  updateSinglePeriodBooking: (bookingId: string, updateParams: Parameters<typeof bookingService.updateBooking>[1]): void => {
    bookingService.updateSinglePeriodBooking(bookingId, updateParams);
  },

  getPeriodBookings: (ruleId: string): Booking[] => {
    return bookingService.getBookingsByPeriodRuleId(ruleId);
  },
};
