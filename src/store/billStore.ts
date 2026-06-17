import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import { bills, type Bill, type BillStatus, type BillType, type PaymentMethod } from '../mock/bills';
import { getLocalStorage, setLocalStorage } from '../utils/storage';

interface BillFilter {
  userId?: string;
  type?: BillType;
  status?: BillStatus;
  startDate?: string;
  endDate?: string;
  minAmount?: number;
  maxAmount?: number;
}

interface BillState {
  bills: Bill[];
}

interface BillActions {
  createBill: (bill: Omit<Bill, 'id' | 'billNo' | 'createdAt' | 'updatedAt'>) => Bill;
  updateBill: (id: string, bill: Partial<Bill>) => void;
  deleteBill: (id: string) => void;
  getBillById: (id: string) => Bill | undefined;
  getBillByBookingId: (bookingId: string) => Bill | undefined;
  collectPayment: (id: string, amount: number, paymentMethod: PaymentMethod) => boolean;
  processPayment: (id: string, amount: number, paymentMethod: PaymentMethod) => Bill | undefined;
  refundBill: (id: string, amount?: number, reason?: string) => boolean;
  processRefund: (id: string, amount?: number, reason?: string) => Bill | undefined;
  cancelBill: (id: string, reason?: string) => Bill | undefined;
  filterBills: (filter: BillFilter) => Bill[];
  getBillsByUser: (userId: string) => Bill[];
  getBillsByStatus: (status: BillStatus) => Bill[];
  getBillsByType: (type: BillType) => Bill[];
  getBillsByDateRange: (startDate: string, endDate: string) => Bill[];
  getUnpaidBills: () => Bill[];
  updateBillStatus: (id: string, status: BillStatus) => void;
  generateBillNo: () => string;
}

const STORAGE_KEY = 'badminton-bill-store';

const getInitialState = (): BillState => {
  const stored = getLocalStorage<BillState>(STORAGE_KEY);
  if (stored) {
    return stored;
  }
  return {
    bills,
  };
};

export const useBillStore = create<BillState & BillActions>()(
  persist(
    (set, get) => ({
      ...getInitialState(),

      generateBillNo: () => {
        const now = new Date();
        const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
        const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
        return `BL${dateStr}${random}`;
      },

      createBill: (billData) => {
        const now = new Date().toISOString();
        const newBill: Bill = {
          ...billData,
          id: uuidv4(),
          billNo: get().generateBillNo(),
          createdAt: now,
          updatedAt: now,
        };
        set((state) => ({ bills: [...state.bills, newBill] }));
        setLocalStorage(STORAGE_KEY, get());
        return newBill;
      },

      updateBill: (id, billData) => {
        const now = new Date().toISOString();
        set((state) => ({
          bills: state.bills.map((b) =>
            b.id === id ? { ...b, ...billData, updatedAt: now } : b
          ),
        }));
        setLocalStorage(STORAGE_KEY, get());
      },

      deleteBill: (id) => {
        set((state) => ({
          bills: state.bills.filter((b) => b.id !== id),
        }));
        setLocalStorage(STORAGE_KEY, get());
      },

      getBillById: (id) => {
        return get().bills.find((b) => b.id === id);
      },

      getBillByBookingId: (bookingId) => {
        return get().bills.find((b) => b.bookingId === bookingId);
      },

      processPayment: (id, amount, paymentMethod) => {
        const bill = get().bills.find((b) => b.id === id);
        if (!bill || bill.status === 'paid' || bill.status === 'cancelled' || bill.status === 'refunded') {
          return undefined;
        }

        const now = new Date().toISOString();
        const paidAmount = bill.paidAmount || 0;
        const newPaidAmount = paidAmount + amount;
        const isFullyPaid = newPaidAmount >= bill.finalAmount;

        const updatedBill: Bill = {
          ...bill,
          paidAmount: newPaidAmount,
          paymentMethod,
          status: isFullyPaid ? 'paid' : bill.status,
          paidAt: isFullyPaid ? now : bill.paidAt,
          updatedAt: now,
        };

        set((state) => ({
          bills: state.bills.map((b) => (b.id === id ? updatedBill : b)),
        }));
        setLocalStorage(STORAGE_KEY, get());
        return updatedBill;
      },

      processRefund: (id, amount, reason) => {
        const bill = get().bills.find((b) => b.id === id);
        if (!bill || bill.status !== 'paid') {
          return undefined;
        }

        const now = new Date().toISOString();
        const refundAmount = amount || bill.finalAmount;

        const refundBill: Bill = {
          id: uuidv4(),
          billNo: get().generateBillNo(),
          userId: bill.userId,
          type: bill.type,
          bookingId: bill.bookingId,
          title: '退款',
          description: reason || `${bill.title} 退款`,
          originalAmount: 0,
          finalAmount: -refundAmount,
          status: 'refunded',
          refundedAt: now,
          remark: reason,
          createdAt: now,
          updatedAt: now,
        };

        set((state) => ({
          bills: [...state.bills, refundBill],
        }));
        setLocalStorage(STORAGE_KEY, get());
        return refundBill;
      },

      cancelBill: (id, reason) => {
        const bill = get().bills.find((b) => b.id === id);
        if (!bill || bill.status === 'paid' || bill.status === 'cancelled' || bill.status === 'refunded') {
          return undefined;
        }

        const now = new Date().toISOString();
        const updatedBill = {
          ...bill,
          status: 'cancelled' as BillStatus,
          remark: reason || bill.remark,
          updatedAt: now,
        };

        set((state) => ({
          bills: state.bills.map((b) => (b.id === id ? updatedBill : b)),
        }));
        setLocalStorage(STORAGE_KEY, get());
        return updatedBill;
      },

      collectPayment: (id, amount, paymentMethod) => {
        const bill = get().bills.find((b) => b.id === id);
        if (!bill || bill.status === 'paid' || bill.status === 'cancelled' || bill.status === 'refunded') {
          return false;
        }

        const now = new Date().toISOString();
        const paidAmount = bill.paidAmount || 0;
        const newPaidAmount = paidAmount + amount;
        const isFullyPaid = newPaidAmount >= bill.finalAmount;

        set((state) => ({
          bills: state.bills.map((b) =>
            b.id === id
              ? {
                  ...b,
                  paidAmount: newPaidAmount,
                  paymentMethod,
                  status: isFullyPaid ? 'paid' : b.status,
                  paidAt: isFullyPaid ? now : b.paidAt,
                  updatedAt: now,
                }
              : b
          ),
        }));
        setLocalStorage(STORAGE_KEY, get());
        return true;
      },

      refundBill: (id, amount, reason) => {
        const bill = get().bills.find((b) => b.id === id);
        if (!bill || bill.status !== 'paid') {
          return false;
        }

        const now = new Date().toISOString();
        const refundAmount = amount || bill.finalAmount;

        set((state) => ({
          bills: state.bills.map((b) =>
            b.id === id
              ? {
                  ...b,
                  status: 'refunded',
                  refundedAt: now,
                  remark: reason || b.remark,
                  updatedAt: now,
                  finalAmount: -refundAmount,
                }
              : b
          ),
        }));
        setLocalStorage(STORAGE_KEY, get());
        return true;
      },

      filterBills: (filter) => {
        return get().bills.filter((bill) => {
          if (filter.userId && bill.userId !== filter.userId) return false;
          if (filter.type && bill.type !== filter.type) return false;
          if (filter.status && bill.status !== filter.status) return false;
          if (filter.startDate && bill.createdAt < filter.startDate) return false;
          if (filter.endDate && bill.createdAt > filter.endDate) return false;
          if (filter.minAmount && bill.finalAmount < filter.minAmount) return false;
          if (filter.maxAmount && bill.finalAmount > filter.maxAmount) return false;
          return true;
        });
      },

      getBillsByUser: (userId) => {
        return get().bills.filter((b) => b.userId === userId);
      },

      getBillsByStatus: (status) => {
        return get().bills.filter((b) => b.status === status);
      },

      getBillsByType: (type) => {
        return get().bills.filter((b) => b.type === type);
      },

      getBillsByDateRange: (startDate, endDate) => {
        return get().bills.filter(
          (b) => b.createdAt >= startDate && b.createdAt <= endDate
        );
      },

      getUnpaidBills: () => {
        return get().bills.filter((b) => b.status === 'pending' || b.status === 'overdue');
      },

      updateBillStatus: (id, status) => {
        const now = new Date().toISOString();
        set((state) => ({
          bills: state.bills.map((b) =>
            b.id === id ? { ...b, status, updatedAt: now } : b
          ),
        }));
        setLocalStorage(STORAGE_KEY, get());
      },
    }),
    {
      name: STORAGE_KEY,
    }
  )
);
