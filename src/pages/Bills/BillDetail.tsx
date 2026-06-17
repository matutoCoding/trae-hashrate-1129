import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate } from '@/utils/dateUtils';
import { formatCurrency } from '@/utils/numberUtils';
import { CreditCard, RefreshCw, XCircle, FileText, Clock, MapPin, User } from 'lucide-react';
import type { Bill, BillStatus } from '@/mock/bills';

export interface BillDetailProps {
  isOpen: boolean;
  onClose: () => void;
  bill: Bill | null;
  onPayment: (bill: Bill) => void;
  onRefund: (bill: Bill) => void;
  onCancel: (bill: Bill) => void;
}

export default function BillDetail({
  isOpen,
  onClose,
  bill,
  onPayment,
  onRefund,
  onCancel,
}: BillDetailProps) {
  if (!bill) return null;

  const getPaymentMethodLabel = (method?: string) => {
    const labels: Record<string, string> = {
      wechat: '微信支付',
      alipay: '支付宝',
      cash: '现金',
      card: '银行卡',
      balance: '余额支付',
    };
    return labels[method || ''] || '-';
  };

  const renderActions = () => {
    const actions = [];

    if (bill.status === 'pending' || bill.status === 'overdue') {
      actions.push(
        <Button key="payment" onClick={() => onPayment(bill)}>
          <CreditCard className="w-4 h-4" />
          收款
        </Button>
      );
    }

    if (bill.status === 'paid') {
      actions.push(
        <Button key="refund" variant="accent" onClick={() => onRefund(bill)}>
          <RefreshCw className="w-4 h-4" />
          退款
        </Button>
      );
    }

    if (bill.status === 'pending') {
      actions.push(
        <Button key="cancel" variant="danger" onClick={() => onCancel(bill)}>
          <XCircle className="w-4 h-4" />
          取消账单
        </Button>
      );
    }

    return actions.length > 0 ? actions : null;
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="账单详情"
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            关闭
          </Button>
          {renderActions()}
        </>
      }
    >
      <div className="space-y-6">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <FileText className="w-5 h-5 text-gray-400" />
              <span className="font-mono text-lg font-semibold">{bill.billNo}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Clock className="w-4 h-4" />
              创建时间：{formatDate(bill.createdAt, 'yyyy-MM-dd HH:mm:ss')}
            </div>
          </div>
          <StatusBadge status={bill.status as BillStatus} type="bill" dot />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center gap-2 text-gray-500 text-sm mb-2">
              <User className="w-4 h-4" />
              订场信息
            </div>
            <div className="space-y-1">
              <div className="font-medium">{bill.title}</div>
              {bill.description && (
                <div className="text-sm text-gray-600">{bill.description}</div>
              )}
            </div>
          </div>

          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center gap-2 text-gray-500 text-sm mb-2">
              <MapPin className="w-4 h-4" />
              费用明细
            </div>
            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-gray-600">原价：</span>
                <span>{formatCurrency(bill.originalAmount)}</span>
              </div>
              {bill.discountAmount && bill.discountAmount > 0 && (
                <div className="flex justify-between text-red-500">
                  <span>优惠减免：</span>
                  <span>-{formatCurrency(bill.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between font-semibold text-lg pt-1 border-t border-gray-200">
                <span>实付：</span>
                <span className="text-primary-600">{formatCurrency(bill.finalAmount)}</span>
              </div>
            </div>
          </div>
        </div>

        {(bill.paymentMethod || bill.paidAt || bill.paidAmount) && (
          <div className="bg-green-50 rounded-lg p-4 border border-green-100">
            <h4 className="font-medium text-green-800 mb-3">收款记录</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <div className="text-green-600">支付方式</div>
                <div className="font-medium text-green-800">
                  {getPaymentMethodLabel(bill.paymentMethod)}
                </div>
              </div>
              <div>
                <div className="text-green-600">支付金额</div>
                <div className="font-medium text-green-800">
                  {formatCurrency(bill.paidAmount || bill.finalAmount)}
                </div>
              </div>
              <div>
                <div className="text-green-600">支付时间</div>
                <div className="font-medium text-green-800">
                  {bill.paidAt ? formatDate(bill.paidAt, 'yyyy-MM-dd HH:mm:ss') : '-'}
                </div>
              </div>
            </div>
          </div>
        )}

        {bill.refundedAt && (
          <div className="bg-orange-50 rounded-lg p-4 border border-orange-100">
            <h4 className="font-medium text-orange-800 mb-3">退款记录</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-orange-600">退款金额</div>
                <div className="font-medium text-orange-800">
                  {formatCurrency(Math.abs(bill.finalAmount))}
                </div>
              </div>
              <div>
                <div className="text-orange-600">退款时间</div>
                <div className="font-medium text-orange-800">
                  {formatDate(bill.refundedAt, 'yyyy-MM-dd HH:mm:ss')}
                </div>
              </div>
            </div>
            {bill.remark && (
              <div className="mt-2 text-sm">
                <span className="text-orange-600">退款原因：</span>
                <span className="text-orange-800">{bill.remark}</span>
              </div>
            )}
          </div>
        )}

        {bill.remark && bill.status !== 'refunded' && (
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="text-sm text-gray-500 mb-1">备注</div>
            <div className="text-gray-700">{bill.remark}</div>
          </div>
        )}

        {bill.dueDate && (
          <div className="text-sm text-gray-500">
            到期时间：{formatDate(bill.dueDate, 'yyyy-MM-dd HH:mm')}
          </div>
        )}
      </div>
    </Modal>
  );
}
