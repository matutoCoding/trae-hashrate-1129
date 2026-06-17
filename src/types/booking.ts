export type BookingStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed';

export type BookingType = 'normal' | 'periodic' | 'matching';

export interface BookingParticipant {
  id: string;
  bookingId: string;
  userId: string;
  userName: string;
}

export interface Booking {
  id: string;
  courtId: string;
  periodRuleId?: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  originalAmount: number;
  finalAmount: number;
  status: BookingStatus;
  type: BookingType;
  participants: BookingParticipant[];
  createdAt: string;
}
