export type BillStatus = 'pending' | 'paid' | 'cancelled' | 'refunded' | 'overdue';

export type PaymentMethod = 'wechat' | 'alipay' | 'cash' | 'card';

export type PaymentStatus = 'pending' | 'success' | 'failed' | 'refunded';

export interface BillPromotion {
  id: string;
  billId: string;
  promotionId: string;
  discountAmount: number;
  stepOrder: number;
  calculationDetail: string;
}

export interface Payment {
  id: string;
  billId: string;
  amount: number;
  paymentMethod: PaymentMethod;
  status: PaymentStatus;
  paidAt: string;
}

export interface Bill {
  id: string;
  bookingId: string;
  originalAmount: number;
  discountAmount: number;
  finalAmount: number;
  status: BillStatus;
  promotions: BillPromotion[];
  payments: Payment[];
  createdAt: string;
}
