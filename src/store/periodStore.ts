import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import { rules, type BookingRule, type RuleStatus, type CycleType } from '../mock/rules';
import type { Booking } from '../mock/bookings';
import { getLocalStorage, setLocalStorage } from '../utils/storage';
import { useBookingStore } from './bookingStore';
import { useUserStore } from './userStore';

interface PeriodState {
  rules: BookingRule[];
}

interface GeneratedBookingPreview {
  date: string;
  courtId: string;
  startTime: string;
  endTime: string;
  price: number;
  isAvailable: boolean;
}

interface PeriodActions {
  createRule: (rule: Omit<BookingRule, 'id' | 'createdAt' | 'updatedAt'>) => BookingRule;
  updateRule: (id: string, rule: Partial<BookingRule>) => void;
  deleteRule: (id: string) => void;
  getRuleById: (id: string) => BookingRule | undefined;
  updateRuleStatus: (id: string, status: RuleStatus) => void;
  previewGeneratedBookings: (rule: Omit<BookingRule, 'id' | 'createdAt' | 'updatedAt'>) => GeneratedBookingPreview[];
  generateBookings: (ruleId: string, checkAvailability?: boolean) => Booking[];
  getActiveRules: () => BookingRule[];
  getRulesByUser: (userId: string) => BookingRule[];
}

const STORAGE_KEY = 'badminton-period-store';

const getInitialState = (): PeriodState => {
  const stored = getLocalStorage<PeriodState>(STORAGE_KEY);
  if (stored) {
    return stored;
  }
  return {
    rules,
  };
};

const addDays = (date: Date, days: number): Date => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

const formatDate = (date: Date): string => {
  return date.toISOString().split('T')[0];
};

const calculateDuration = (startTime: string, endTime: string): number => {
  const [startH, startM] = startTime.split(':').map(Number);
  const [endH, endM] = endTime.split(':').map(Number);
  return (endH * 60 + endM - startH * 60 - startM) / 60;
};

const generateBookingDates = (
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

  let current = new Date(start);
  current.setHours(0, 0, 0, 0);

  const maxDate = maxWeeks
    ? new Date(weekStartRef.getTime() + maxWeeks * 7 * 24 * 60 * 60 * 1000)
    : null;

  while (true) {
    if (end && current > end) break;
    if (maxDate && current > maxDate) break;
    if (dates.length > 365 * 2) break;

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
      } else if (cycleType === 'monthly') {
        const monthDiff = (current.getFullYear() - start.getFullYear()) * 12 + (current.getMonth() - start.getMonth());
        shouldInclude = monthDiff % 1 === 0 && current.getDate() <= 7;
      }

      if (shouldInclude && current >= start) {
        dates.push(formatDate(current));
      }
    }

    current = addDays(current, 1);
  }

  return dates;
};

export const usePeriodStore = create<PeriodState & PeriodActions>()(
  persist(
    (set, get) => ({
      ...getInitialState(),

      createRule: (ruleData) => {
        const now = new Date().toISOString();
        const newRule: BookingRule = {
          ...ruleData,
          id: uuidv4(),
          createdAt: now,
          updatedAt: now,
        };
        set((state) => ({ rules: [...state.rules, newRule] }));
        setLocalStorage(STORAGE_KEY, get());
        return newRule;
      },

      updateRule: (id, ruleData) => {
        const now = new Date().toISOString();
        set((state) => ({
          rules: state.rules.map((r) =>
            r.id === id ? { ...r, ...ruleData, updatedAt: now } : r
          ),
        }));
        setLocalStorage(STORAGE_KEY, get());
      },

      deleteRule: (id) => {
        set((state) => ({
          rules: state.rules.filter((r) => r.id !== id),
        }));
        setLocalStorage(STORAGE_KEY, get());
      },

      getRuleById: (id) => {
        return get().rules.find((r) => r.id === id);
      },

      updateRuleStatus: (id, status) => {
        const now = new Date().toISOString();
        set((state) => ({
          rules: state.rules.map((r) =>
            r.id === id ? { ...r, status, updatedAt: now } : r
          ),
        }));
        setLocalStorage(STORAGE_KEY, get());
      },

      previewGeneratedBookings: (ruleData) => {
        const bookingState = useBookingStore.getState();
        const dates = generateBookingDates(
          ruleData.startDate,
          ruleData.daysOfWeek,
          ruleData.cycleType || 'weekly',
          ruleData.maxWeeks,
          ruleData.endDate
        );

        const duration = calculateDuration(ruleData.startTime, ruleData.endTime);
        const price = ruleData.discountPrice || ruleData.price;

        return dates.map((date) => {
          const isAvailable = bookingState.checkCourtAvailability(
            ruleData.courtId,
            date,
            ruleData.startTime,
            ruleData.endTime
          );

          return {
            date,
            courtId: ruleData.courtId,
            startTime: ruleData.startTime,
            endTime: ruleData.endTime,
            price: price * duration,
            isAvailable,
          };
        });
      },

      generateBookings: (ruleId, checkAvailability = true) => {
        const rule = get().rules.find((r) => r.id === ruleId);
        if (!rule || rule.status !== 'active') return [];

        const bookingState = useBookingStore.getState();
        const userState = useUserStore.getState();
        const dates = generateBookingDates(
          rule.startDate,
          rule.daysOfWeek,
          rule.cycleType || 'weekly',
          rule.maxWeeks,
          rule.endDate
        );

        const duration = calculateDuration(rule.startTime, rule.endTime);
        const price = rule.discountPrice || rule.price;
        const createdBookings: Booking[] = [];

        const participantNames = (rule.participantIds || []).map((id) => {
          const user = userState.users.find((u) => u.id === id);
          return user?.realName || '';
        }).filter(Boolean);

        for (const date of dates) {
          if (checkAvailability) {
            const isAvailable = bookingState.checkCourtAvailability(
              rule.courtId,
              date,
              rule.startTime,
              rule.endTime
            );
            if (!isAvailable) continue;
          }

          const newBooking = bookingState.createBooking({
            userId: rule.userId,
            courtId: rule.courtId,
            bookingType: rule.cycleType === 'monthly' ? 'monthly' : 'weekly',
            ruleId: rule.id,
            bookingDate: date,
            startTime: rule.startTime,
            endTime: rule.endTime,
            duration,
            price: price * duration,
            finalAmount: price * duration,
            status: 'confirmed',
            playerCount: participantNames.length || undefined,
            playerNames: participantNames.length > 0 ? participantNames : undefined,
          });

          createdBookings.push(newBooking);
        }

        return createdBookings;
      },

      getActiveRules: () => {
        return get().rules.filter((r) => r.status === 'active');
      },

      getRulesByUser: (userId) => {
        return get().rules.filter((r) => r.userId === userId);
      },
    }),
    {
      name: STORAGE_KEY,
    }
  )
);
