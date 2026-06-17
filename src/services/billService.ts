import { useBillStore } from '../store';
import { useBookingStore } from '../store';
import { useUserStore } from '../store';
import type { Bill, BillStatus, BillType, PaymentMethod } from '../mock/bills';
import { validateRequired } from '../utils/validation';
import { promotionService } from './promotionService';

interface CreateBillParams {
  userId: string;
  type: BillType;
  bookingId?: string;
  title: string;
  description?: string;
  originalAmount: number;
  discountAmount?: number;
  finalAmount: number;
  dueDate?: string;
  remark?: string;
}

interface CreateBillFromBookingParams {
  bookingId: string;
  userId: string;
  promotionIds?: string[];
}

export const billService = {
  getBillList: (filter?: {
    userId?: string;
    type?: BillType;
    status?: BillStatus;
    startDate?: string;
    endDate?: string;
    bookingId?: string;
  }): Bill[] => {
    const store = useBillStore.getState();
    if (filter) {
      return store.filterBills(filter);
    }
    return store.bills;
  },

  getBillById: (id: string): Bill | undefined => {
    const store = useBillStore.getState();
    return store.getBillById(id);
  },

  getBillByBookingId: (bookingId: string): Bill | undefined => {
    const store = useBillStore.getState();
    return store.getBillByBookingId(bookingId);
  },

  getBillsByUser: (userId: string): Bill[] => {
    const store = useBillStore.getState();
    return store.getBillsByUser(userId);
  },

  createBill: (params: CreateBillParams): Bill => {
    if (!validateRequired(params.userId)) {
      throw new Error('用户信息不能为空');
    }
    if (!validateRequired(params.type)) {
      throw new Error('请选择账单类型');
    }
    if (!validateRequired(params.title)) {
      throw new Error('请输入账单标题');
    }
    if (params.originalAmount === undefined || params.originalAmount < 0) {
      throw new Error('请输入有效的原始金额');
    }
    if (params.finalAmount === undefined || params.finalAmount < 0) {
      throw new Error('请输入有效的最终金额');
    }

    const store = useBillStore.getState();
    return store.createBill({
      ...params,
      status: 'pending',
    });
  },

  createBillFromBooking: (params: CreateBillFromBookingParams): Bill => {
    if (!validateRequired(params.bookingId)) {
      throw new Error('预订信息不能为空');
    }
    if (!validateRequired(params.userId)) {
      throw new Error('用户信息不能为空');
    }

    const bookingStore = useBookingStore.getState();
    const booking = bookingStore.getBookingById(params.bookingId);
    if (!booking) {
      throw new Error('预订不存在');
    }

    const existingBill = billService.getBillByBookingId(params.bookingId);
    if (existingBill) {
      throw new Error('该预订已存在账单');
    }

    const originalAmount = booking.price;
    let discountAmount = booking.discountAmount || 0;
    let finalAmount = booking.finalAmount;

    if (params.promotionIds && params.promotionIds.length > 0) {
      const calculationResult = promotionService.calculatePromotionAmount(
        originalAmount,
        params.promotionIds
      );
      discountAmount = calculationResult.totalDiscount;
      finalAmount = calculationResult.finalAmount;
    }

    const store = useBillStore.getState();
    return store.createBill({
      userId: params.userId,
      type: 'booking',
      bookingId: params.bookingId,
      title: '场地预订费用',
      description: `${booking.bookingDate} ${booking.startTime}-${booking.endTime} 场地预订`,
      originalAmount,
      discountAmount: discountAmount > 0 ? discountAmount : undefined,
      finalAmount,
      status: 'pending',
    });
  },

  processPayment: (
    billId: string,
    amount: number,
    paymentMethod: PaymentMethod,
    useBalance: boolean = false
  ): Bill => {
    if (!validateRequired(billId)) {
      throw new Error('账单信息不能为空');
    }
    if (amount <= 0) {
      throw new Error('支付金额必须大于0');
    }

    const store = useBillStore.getState();
    const bill = store.getBillById(billId);
    if (!bill) {
      throw new Error('账单不存在');
    }

    if (bill.status === 'paid' || bill.status === 'cancelled' || bill.status === 'refunded') {
      throw new Error('该账单状态不允许支付');
    }

    const remainingAmount = bill.finalAmount - (bill.paidAmount || 0);
    if (amount > remainingAmount) {
      throw new Error(`支付金额不能超过待支付金额 ${remainingAmount} 元`);
    }

    if (useBalance && paymentMethod === 'balance') {
      const userStore = useUserStore.getState();
      const user = userStore.users.find((u) => u.id === bill.userId);
      if (!user) {
        throw new Error('用户不存在');
      }
      if (user.balance < amount) {
        throw new Error('余额不足');
      }
      userStore.updateBalance(bill.userId, -amount);
    }

    const updatedBill = store.processPayment(billId, amount, paymentMethod);
    if (!updatedBill) {
      throw new Error('支付失败');
    }

    if (updatedBill.status === 'paid') {
      const bookingStore = useBookingStore.getState();
      
      if (updatedBill.isMonthly && updatedBill.monthlyBillIds && updatedBill.monthlyBillIds.length > 0) {
        const allBills = store.bills;
        for (const subBillId of updatedBill.monthlyBillIds) {
          const subBill = allBills.find((b) => b.id === subBillId);
          if (subBill?.bookingId) {
            const booking = bookingStore.getBookingById(subBill.bookingId);
            if (booking && booking.status === 'pending') {
              bookingStore.updateBooking(booking.id, { status: 'confirmed' });
            }
          }
        }
      } else if (bill.bookingId) {
        const booking = bookingStore.getBookingById(bill.bookingId);
        if (booking && booking.status === 'pending') {
          bookingStore.updateBooking(booking.id, { status: 'confirmed' });
        }
      }
    }

    return updatedBill;
  },

  processRefund: (billId: string, amount?: number, reason?: string): Bill => {
    if (!validateRequired(billId)) {
      throw new Error('账单信息不能为空');
    }

    const store = useBillStore.getState();
    const bill = store.getBillById(billId);
    if (!bill) {
      throw new Error('账单不存在');
    }

    if (bill.status !== 'paid') {
      throw new Error('只有已支付的账单才能退款');
    }

    const refundAmount = amount ?? bill.paidAmount ?? bill.finalAmount;
    if (refundAmount <= 0) {
      throw new Error('退款金额必须大于0');
    }
    if (refundAmount > (bill.paidAmount ?? bill.finalAmount)) {
      throw new Error('退款金额不能超过已支付金额');
    }

    const userStore = useUserStore.getState();
    const user = userStore.users.find((u) => u.id === bill.userId);
    if (user && bill.paymentMethod === 'balance') {
      userStore.updateBalance(bill.userId, refundAmount);
    }

    const refundBill = store.processRefund(billId, refundAmount, reason);
    if (!refundBill) {
      throw new Error('退款失败');
    }

    return refundBill;
  },

  cancelBill: (billId: string, reason?: string): Bill => {
    if (!validateRequired(billId)) {
      throw new Error('账单信息不能为空');
    }

    const store = useBillStore.getState();
    const bill = store.getBillById(billId);
    if (!bill) {
      throw new Error('账单不存在');
    }

    if (bill.status === 'paid' || bill.status === 'cancelled' || bill.status === 'refunded') {
      throw new Error('该账单状态不允许取消');
    }

    const cancelledBill = store.cancelBill(billId, reason);
    if (!cancelledBill) {
      throw new Error('取消失败');
    }

    return cancelledBill;
  },

  updateBill: (id: string, params: Partial<Bill>): void => {
    const store = useBillStore.getState();
    const existingBill = store.getBillById(id);
    if (!existingBill) {
      throw new Error('账单不存在');
    }

    if (existingBill.status === 'paid' || existingBill.status === 'refunded') {
      throw new Error('该账单状态不允许修改');
    }

    store.updateBill(id, params);
  },

  getUnpaidBills: (userId?: string): Bill[] => {
    const store = useBillStore.getState();
    let bills = store.bills.filter((b) => b.status === 'pending' || b.status === 'overdue');
    if (userId) {
      bills = bills.filter((b) => b.userId === userId);
    }
    return bills;
  },

  getPaidBills: (userId?: string): Bill[] => {
    const store = useBillStore.getState();
    let bills = store.bills.filter((b) => b.status === 'paid');
    if (userId) {
      bills = bills.filter((b) => b.userId === userId);
    }
    return bills;
  },

  checkOverdueBills: (): Bill[] => {
    const store = useBillStore.getState();
    const now = new Date().toISOString();
    const overdueBills = store.bills.filter(
      (b) => b.status === 'pending' && b.dueDate && b.dueDate < now
    );

    for (const bill of overdueBills) {
      store.updateBill(bill.id, { status: 'overdue' });
    }

    return overdueBills;
  },

  generateBillNo: (): string => {
    const store = useBillStore.getState();
    return store.generateBillNo();
  },

  generateMonthlyBill: (ruleId: string, month: string, ruleName: string, participantNames: string[], bookingIds: string[]): Bill => {
    const store = useBillStore.getState();
    return store.generateMonthlyBill(ruleId, month, ruleName, participantNames, bookingIds);
  },

  getMonthlyBills: (): Bill[] => {
    const store = useBillStore.getState();
    return store.getMonthlyBills();
  },

  getMonthlyBillsByRuleId: (ruleId: string): Bill[] => {
    const store = useBillStore.getState();
    return store.getMonthlyBillsByRuleId(ruleId);
  },
};
