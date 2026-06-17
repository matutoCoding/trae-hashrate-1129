import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import { bookings, type Booking, type BookingStatus, type BookingType } from '../mock/bookings';
import { getLocalStorage, setLocalStorage } from '../utils/storage';

interface BookingFilter {
  date?: string;
  courtId?: string;
  userId?: string;
  status?: BookingStatus;
  type?: BookingType;
  startDate?: string;
  endDate?: string;
}

interface BookingState {
  bookings: Booking[];
}

interface BookingActions {
  createBooking: (booking: Omit<Booking, 'id' | 'createdAt' | 'updatedAt'>) => Booking;
  updateBooking: (id: string, booking: Partial<Booking>) => void;
  cancelBooking: (id: string, reason?: string) => void;
  getBookingById: (id: string) => Booking | undefined;
  filterBookings: (filter: BookingFilter) => Booking[];
  getBookingsByDate: (date: string) => Booking[];
  getBookingsByCourt: (courtId: string) => Booking[];
  getBookingsByUser: (userId: string) => Booking[];
  getBookingsByDateRange: (startDate: string, endDate: string) => Booking[];
  checkCourtAvailability: (courtId: string, date: string, startTime: string, endTime: string, excludeBookingId?: string) => boolean;
}

const STORAGE_KEY = 'badminton-booking-store';

const getInitialState = (): BookingState => {
  const stored = getLocalStorage<BookingState>(STORAGE_KEY);
  if (stored) {
    return stored;
  }
  return {
    bookings,
  };
};

const isTimeOverlap = (
  start1: string,
  end1: string,
  start2: string,
  end2: string
): boolean => {
  return start1 < end2 && end1 > start2;
};

export const useBookingStore = create<BookingState & BookingActions>()(
  persist(
    (set, get) => ({
      ...getInitialState(),

      createBooking: (bookingData) => {
        const now = new Date().toISOString();
        const newBooking: Booking = {
          ...bookingData,
          id: uuidv4(),
          createdAt: now,
          updatedAt: now,
        };
        set((state) => ({ bookings: [...state.bookings, newBooking] }));
        setLocalStorage(STORAGE_KEY, get());
        return newBooking;
      },

      updateBooking: (id, bookingData) => {
        const now = new Date().toISOString();
        set((state) => ({
          bookings: state.bookings.map((b) =>
            b.id === id ? { ...b, ...bookingData, updatedAt: now } : b
          ),
        }));
        setLocalStorage(STORAGE_KEY, get());
      },

      cancelBooking: (id, reason) => {
        const now = new Date().toISOString();
        set((state) => ({
          bookings: state.bookings.map((b) =>
            b.id === id
              ? { ...b, status: 'cancelled', remark: reason || b.remark, updatedAt: now }
              : b
          ),
        }));
        setLocalStorage(STORAGE_KEY, get());
      },

      getBookingById: (id) => {
        return get().bookings.find((b) => b.id === id);
      },

      filterBookings: (filter) => {
        return get().bookings.filter((booking) => {
          if (filter.date && booking.bookingDate !== filter.date) return false;
          if (filter.courtId && booking.courtId !== filter.courtId) return false;
          if (filter.userId && booking.userId !== filter.userId) return false;
          if (filter.status && booking.status !== filter.status) return false;
          if (filter.type && booking.bookingType !== filter.type) return false;
          if (filter.startDate && booking.bookingDate < filter.startDate) return false;
          if (filter.endDate && booking.bookingDate > filter.endDate) return false;
          return true;
        });
      },

      getBookingsByDate: (date) => {
        return get().bookings.filter((b) => b.bookingDate === date);
      },

      getBookingsByCourt: (courtId) => {
        return get().bookings.filter((b) => b.courtId === courtId);
      },

      getBookingsByUser: (userId) => {
        return get().bookings.filter((b) => b.userId === userId);
      },

      getBookingsByDateRange: (startDate, endDate) => {
        return get().bookings.filter(
          (b) => b.bookingDate >= startDate && b.bookingDate <= endDate
        );
      },

      checkCourtAvailability: (courtId, date, startTime, endTime, excludeBookingId) => {
        const courtBookings = get().bookings.filter(
          (b) =>
            b.courtId === courtId &&
            b.bookingDate === date &&
            b.status !== 'cancelled' &&
            b.id !== excludeBookingId
        );

        return !courtBookings.some((b) =>
          isTimeOverlap(startTime, endTime, b.startTime, b.endTime)
        );
      },
    }),
    {
      name: STORAGE_KEY,
    }
  )
);
