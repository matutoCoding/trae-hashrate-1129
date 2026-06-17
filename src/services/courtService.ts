import { useCourtStore } from '../store';
import { useBookingStore } from '../store';
import type { Court, CourtType, CourtStatus } from '../mock/courts';
import { validateRequired, validateTimeRange } from '../utils/validation';

interface CourtFilter {
  type?: CourtType;
  status?: CourtStatus;
  name?: string;
}

export const courtService = {
  getCourtList: (filter?: CourtFilter): Court[] => {
    const store = useCourtStore.getState();
    if (filter) {
      return store.filterCourts(filter);
    }
    return store.courts;
  },

  getCourtById: (id: string): Court | undefined => {
    const store = useCourtStore.getState();
    return store.getCourtById(id);
  },

  getAvailableCourts: (): Court[] => {
    const store = useCourtStore.getState();
    return store.getAvailableCourts();
  },

  getCourtsByType: (type: CourtType): Court[] => {
    const store = useCourtStore.getState();
    return store.getCourtsByType(type);
  },

  addCourt: (courtData: Omit<Court, 'id' | 'createdAt'>): Court => {
    if (!validateRequired(courtData.name)) {
      throw new Error('球场名称不能为空');
    }
    if (!validateRequired(courtData.type)) {
      throw new Error('球场类型不能为空');
    }
    if (!Array.isArray(courtData.prices) || courtData.prices.length === 0) {
      throw new Error('请设置球场价格');
    }

    const store = useCourtStore.getState();
    const existingCourt = store.courts.find((c) => c.name === courtData.name);
    if (existingCourt) {
      throw new Error('球场名称已存在');
    }

    return store.addCourt(courtData);
  },

  updateCourt: (id: string, courtData: Partial<Court>): void => {
    const store = useCourtStore.getState();
    const existingCourt = store.getCourtById(id);
    if (!existingCourt) {
      throw new Error('球场不存在');
    }

    if (courtData.name && courtData.name !== existingCourt.name) {
      const duplicateCourt = store.courts.find(
        (c) => c.name === courtData.name && c.id !== id
      );
      if (duplicateCourt) {
        throw new Error('球场名称已存在');
      }
    }

    store.updateCourt(id, courtData);
  },

  deleteCourt: (id: string): void => {
    const store = useCourtStore.getState();
    const existingCourt = store.getCourtById(id);
    if (!existingCourt) {
      throw new Error('球场不存在');
    }

    const bookingStore = useBookingStore.getState();
    const bookings = bookingStore.getBookingsByCourt(id);
    const activeBookings = bookings.filter(
      (b) => b.status !== 'cancelled' && b.status !== 'completed'
    );
    if (activeBookings.length > 0) {
      throw new Error('该球场存在未完成的预订，无法删除');
    }

    store.deleteCourt(id);
  },

  checkTimeConflict: (
    courtId: string,
    date: string,
    startTime: string,
    endTime: string,
    excludeBookingId?: string
  ): boolean => {
    if (!validateRequired(courtId) || !validateRequired(date) || !validateRequired(startTime) || !validateRequired(endTime)) {
      throw new Error('请填写完整的时间信息');
    }

    if (!validateTimeRange(startTime, endTime)) {
      throw new Error('结束时间必须晚于开始时间');
    }

    const bookingStore = useBookingStore.getState();
    return !bookingStore.checkCourtAvailability(courtId, date, startTime, endTime, excludeBookingId);
  },

  getCourtAvailableTimeSlots: (courtId: string, date: string): Array<{ start: string; end: string; available: boolean }> => {
    const timeSlots = [
      { start: '06:00', end: '08:00' },
      { start: '08:00', end: '10:00' },
      { start: '10:00', end: '12:00' },
      { start: '12:00', end: '14:00' },
      { start: '14:00', end: '16:00' },
      { start: '16:00', end: '18:00' },
      { start: '18:00', end: '20:00' },
      { start: '20:00', end: '22:00' },
    ];

    const bookingStore = useBookingStore.getState();
    return timeSlots.map((slot) => ({
      ...slot,
      available: bookingStore.checkCourtAvailability(courtId, date, slot.start, slot.end),
    }));
  },
};
