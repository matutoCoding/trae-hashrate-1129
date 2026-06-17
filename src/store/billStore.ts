import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import { bills, type Bill, type BillStatus, type BillType, type PaymentMethod } from '../mock/bills';
import { getLocalStorage, setLocalStorage } from '../utils/storage';
import { useBookingStore } from './bookingStore';
import { useUserStore } from './userStore';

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
  generateMonthlyBill: (ruleId: string, month: string, ruleName: string, participantNames: string[], bookingIds: string[]) => Bill;
  getMonthlyBills: () => Bill[];
  getMonthlyBillsByRuleId: (ruleId: string) => Bill[];
  getMonthlyBillByRuleAndMonth: (ruleId: string, month: string) => Bill | undefined;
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
        const isMonthly = bill.isMonthly === true;
        const monthlyBillIds = bill.monthlyBillIds || [];

        const updatedBill: Bill = {
          ...bill,
          paidAmount: newPaidAmount,
          paymentMethod,
          status: isFullyPaid ? 'paid' : bill.status,
          paidAt: isFullyPaid ? now : bill.paidAt,
          updatedAt: now,
        };

        set((state) => ({
          bills: state.bills.map((b) => {
            if (b.id === id) {
              return updatedBill;
            }
            if (isMonthly && isFullyPaid && monthlyBillIds.includes(b.id) && b.status !== 'paid') {
              return {
                ...b,
                paidAmount: b.finalAmount,
                paymentMethod,
                status: 'paid' as BillStatus,
                paidAt: now,
                updatedAt: now,
              };
            }
            return b;
          }),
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
        const isMonthly = bill.isMonthly === true;
        const monthlyBillIds = bill.monthlyBillIds || [];

        set((state) => ({
          bills: state.bills.map((b) => {
            if (b.id === id) {
              return {
                ...b,
                paidAmount: newPaidAmount,
                paymentMethod,
                status: isFullyPaid ? 'paid' : b.status,
                paidAt: isFullyPaid ? now : b.paidAt,
                updatedAt: now,
              };
            }
            if (isMonthly && isFullyPaid && monthlyBillIds.includes(b.id) && b.status !== 'paid') {
              return {
                ...b,
                paidAmount: b.finalAmount,
                paymentMethod,
                status: 'paid' as BillStatus,
                paidAt: now,
                updatedAt: now,
              };
            }
            return b;
          }),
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

      getMonthlyBills: () => {
        return get().bills.filter((b) => b.isMonthly === true);
      },

      getMonthlyBillsByRuleId: (ruleId) => {
        return get().bills.filter((b) => b.isMonthly === true && b.periodRuleId === ruleId);
      },

      getMonthlyBillByRuleAndMonth: (ruleId, month) => {
        return get().bills.find(
          (b) => b.isMonthly === true && b.periodRuleId === ruleId && b.month === month
        );
      },

      generateMonthlyBill: (ruleId, month, ruleName, participantNames, bookingIds) => {
        const existing = get().bills.find(
          (b) => b.isMonthly === true && b.periodRuleId === ruleId && b.month === month
        );
        if (existing) {
          return existing;
        }

        const relatedBookings = bookingIds;
        const allBills = get().bills;
        const relatedBills: Bill[] = [];
        const missingBookings: string[] = [];

        for (const bookingId of relatedBookings) {
          const bill = allBills.find((b) => b.bookingId === bookingId);
          if (bill) {
            relatedBills.push(bill);
          } else {
            missingBookings.push(bookingId);
          }
        }

        // 为还没生成账单的订场创建单场账单
        if (missingBookings.length > 0) {
          const bookingStore = useBookingStore.getState();
          const userStore = useUserStore.getState();
          
          for (const bookingId of missingBookings) {
            const booking = bookingStore.getBookingById(bookingId);
            if (!booking || booking.status === 'cancelled') continue;

            const originalAmount = booking.price;
            const discountAmount = booking.discountAmount || 0;
            const finalAmount = booking.finalAmount;

            const now = new Date().toISOString();
            const subBill: Bill = {
              id: uuidv4(),
              billNo: get().generateBillNo(),
              userId: booking.userId || userStore.currentUser?.id || 'system',
              type: 'booking',
              bookingId: booking.id,
              title: '场地预订费用',
              description: `${booking.bookingDate} ${booking.startTime}-${booking.endTime} 场地预订`,
              originalAmount,
              discountAmount: discountAmount > 0 ? discountAmount : undefined,
              finalAmount,
              status: 'pending',
              createdAt: now,
              updatedAt: now,
            };
            
            relatedBills.push(subBill);
            set((state) => ({ bills: [...state.bills, subBill] }));
          }
        }

        const originalAmount = relatedBills.reduce((s, b) => s + b.originalAmount, 0);
        const discountAmount = relatedBills.reduce((s, b) => s + (b.discountAmount || 0), 0);
        const finalAmount = relatedBills.reduce((s, b) => s + b.finalAmount, 0);
        const paidAmount = relatedBills
          .filter((b) => b.status === 'paid')
          .reduce((s, b) => s + (b.paidAmount || b.finalAmount), 0);

        const hasUnpaid = relatedBills.some((b) => b.status === 'pending' || b.status === 'overdue');
        const status: BillStatus = hasUnpaid ? 'pending' : 'paid';

        const participantStr = participantNames.length > 0 ? `（${participantNames.join('、')}）` : '';
        const [year, monthNum] = month.split('-');
        const monthDisplay = `${year}年${parseInt(monthNum, 10)}月`;

        const now = new Date().toISOString();
        const dueDate = new Date(parseInt(year, 10), parseInt(monthNum, 10), 0, 23, 59, 59).toISOString();
        const newBill: Bill = {
          id: uuidv4(),
          billNo: `M${get().generateBillNo().slice(1)}`,
          userId: 'system',
          type: 'booking',
          title: `${ruleName}${participantStr} ${monthDisplay}月结`,
          description: `周期规则月结账单，共${relatedBills.length}笔订场`,
          originalAmount,
          discountAmount: discountAmount > 0 ? discountAmount : undefined,
          finalAmount,
          paidAmount: paidAmount > 0 ? paidAmount : undefined,
          status,
          periodRuleId: ruleId,
          month,
          isMonthly: true,
          monthlyBillIds: relatedBills.map((b) => b.id),
          participantNames,
          dueDate,
          createdAt: now,
          updatedAt: now,
        };

        set((state) => ({ bills: [...state.bills, newBill] }));
        setLocalStorage(STORAGE_KEY, get());
        return newBill;
      },
    }),
    {
      name: STORAGE_KEY,
    }
  )
);
