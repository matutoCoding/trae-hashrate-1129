import { useState, useMemo } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { CreditCard, Wallet, Smartphone, Banknote, Coins } from 'lucide-react';
import { billService } from '@/services/billService';
import { formatCurrency } from '@/utils/numberUtils';
import { cn } from '@/lib/utils';
import type { Bill, PaymentMethod } from '@/mock/bills';

export interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  bill: Bill | null;
}

const paymentMethodOptions = [
  { value: 'wechat', label: '微信支付', icon: Smartphone, color: 'text-green-500' },
  { value: 'alipay', label: '支付宝', icon: Wallet, color: 'text-blue-500' },
  { value: 'cash', label: '现金', icon: Banknote, color: 'text-orange-500' },
  { value: 'balance', label: '余额', icon: Coins, color: 'text-purple-500' },
];

export default function PaymentModal({
  isOpen,
  onClose,
  onSuccess,
  bill,
}: PaymentModalProps) {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('wechat');
  const [receivedAmount, setReceivedAmount] = useState<string>('');
  const [remark, setRemark] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  const payableAmount = useMemo(() => {
    if (!bill) return 0;
    const paidAmount = bill.paidAmount || 0;
    return Math.max(0, bill.finalAmount - paidAmount);
  }, [bill]);

  const change = useMemo(() => {
    const received = parseFloat(receivedAmount) || 0;
    return Math.max(0, received - payableAmount);
  }, [receivedAmount, payableAmount]);

  const handleSubmit = async () => {
    if (!bill) return;

    const amount = parseFloat(receivedAmount);
    if (!amount || amount <= 0) {
      alert('请输入有效的收款金额');
      return;
    }

    if (amount < payableAmount) {
      if (!confirm(`收款金额(${formatCurrency(amount)}) 小于应付金额(${formatCurrency(payableAmount)})，确认部分收款？`)) {
        return;
      }
    }

    setIsLoading(true);
    try {
      billService.processPayment(bill.id, amount, paymentMethod);
      alert('收款成功');
      onSuccess();
      resetForm();
    } catch (error) {
      alert(error instanceof Error ? error.message : '收款失败');
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setPaymentMethod('wechat');
    setReceivedAmount('');
    setRemark('');
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleQuickFill = (amount: number) => {
    setReceivedAmount(amount.toString());
  };

  if (!bill) return null;

  const selectedMethod = paymentMethodOptions.find((m) => m.value === paymentMethod);
  const IconComponent = selectedMethod?.icon || CreditCard;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="收款"
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={handleClose}>
            取消
          </Button>
          <Button onClick={handleSubmit} loading={isLoading}>
            <CreditCard className="w-4 h-4" />
            确认收款
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-primary-50 to-primary-100 rounded-xl p-6 text-center">
          <div className="text-sm text-gray-600 mb-1">应付金额</div>
          <div className="text-4xl font-bold text-primary-600">
            {formatCurrency(payableAmount)}
          </div>
          {bill.paidAmount && bill.paidAmount > 0 && (
            <div className="text-sm text-gray-500 mt-2">
              已付：{formatCurrency(bill.paidAmount)} / 总额：{formatCurrency(bill.finalAmount)}
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-3">
            支付方式
          </label>
          <div className="grid grid-cols-2 gap-3">
            {paymentMethodOptions.map((method) => {
              const MethodIcon = method.icon;
              return (
                <button
                  key={method.value}
                  onClick={() => setPaymentMethod(method.value as PaymentMethod)}
                  className={cn(
                    'flex items-center gap-3 p-4 rounded-lg border-2 transition-all',
                    paymentMethod === method.value
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  )}
                >
                  <MethodIcon className={cn('w-6 h-6', method.color)} />
                  <span className="font-medium text-gray-900">{method.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            实收金额
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-lg">
              ¥
            </span>
            <Input
              type="number"
              min="0"
              step="0.01"
              placeholder="请输入实收金额"
              value={receivedAmount}
              onChange={(e) => setReceivedAmount(e.target.value)}
              className="pl-8 text-lg font-semibold"
            />
          </div>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-sm text-gray-500">快捷：</span>
            <button
              onClick={() => handleQuickFill(payableAmount)}
              className="px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded transition-colors"
            >
              全额 {formatCurrency(payableAmount)}
            </button>
            {payableAmount > 50 && (
              <button
                onClick={() => handleQuickFill(50)}
                className="px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded transition-colors"
              >
                ¥50
              </button>
            )}
            {payableAmount > 100 && (
              <button
                onClick={() => handleQuickFill(100)}
                className="px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded transition-colors"
              >
                ¥100
              </button>
            )}
          </div>
        </div>

        {change > 0 && (
          <div className="bg-green-50 rounded-lg p-4 border border-green-100">
            <div className="flex items-center justify-between">
              <span className="text-green-700">找零金额</span>
              <span className="text-xl font-bold text-green-600">
                {formatCurrency(change)}
              </span>
            </div>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            备注（选填）
          </label>
          <textarea
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all resize-none"
            rows={2}
            placeholder="收款备注信息"
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
          <IconComponent className={cn('w-5 h-5', selectedMethod?.color)} />
          <div className="text-sm text-gray-600">
            将使用 <span className="font-medium text-gray-900">{selectedMethod?.label}</span>{' '}
            收款 {formatCurrency(parseFloat(receivedAmount) || 0)}
          </div>
        </div>
      </div>
    </Modal>
  );
}
