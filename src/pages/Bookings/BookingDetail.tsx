import { useState, useMemo } from 'react';
import { Calendar, MapPin, Clock, Users, FileText, Edit, X, Eye, Link2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { StatusBadge } from '@/components/common';
import { PriceBreakdown } from '@/components/common';
import { useCourtStore } from '@/store';
import { useUserStore } from '@/store';
import { useBillStore } from '@/store';
import { usePeriodStore } from '@/store';
import { billService } from '@/services';
import { bookingService } from '@/services';
import { formatDate } from '@/utils/dateUtils';
import { cn } from '@/lib/utils';
import type { Booking } from '@/mock/bookings';
import type { Bill } from '@/mock/bills';
import BookingEdit from './BookingEdit';

interface BookingDetailProps {
  isOpen: boolean;
  onClose: () => void;
  booking?: Booking;
  onViewRule?: (ruleId: string) => void;
}

const typeLabelMap: Record<string, string> = {
  single: '散客订场',
  weekly: '周期订场',
  monthly: '拼场订场',
};

const paymentMethodMap: Record<string, string> = {
  wechat: '微信支付',
  alipay: '支付宝',
  cash: '现金',
  card: '银行卡',
  balance: '余额支付',
};

export default function BookingDetail({ isOpen, onClose, booking, onViewRule }: BookingDetailProps) {
  const { courts } = useCourtStore();
  const { users } = useUserStore();
  const { bills } = useBillStore();
  const rule = usePeriodStore((s) => s.getRuleById(booking?.ruleId || booking?.originalRuleId || ''));
  const hasActiveRuleLink = !!booking?.ruleId && !!rule;
  const hasOriginalRuleLink = !!booking?.originalRuleId && !!rule && !hasActiveRuleLink;
  const isPeriodicBooking = booking?.ruleId || booking?.originalRuleId || (booking?.bookingType === 'weekly' || booking?.bookingType === 'monthly');

  const [showEdit, setShowEdit] = useState(false);

  const bill = useMemo((): Bill | undefined => {
    if (!booking) return undefined;
    return bills.find((b) => b.bookingId === booking.id);
  }, [booking, bills]);

  const court = useMemo(() => {
    if (!booking) return undefined;
    return courts.find((c) => c.id === booking.courtId);
  }, [booking, courts]);

  const user = useMemo(() => {
    if (!booking) return undefined;
    return users.find((u) => u.id === booking.userId);
  }, [booking, users]);

  const handleEdit = () => {
    setShowEdit(true);
  };

  const handleCancel = () => {
    if (!booking) return;
    if (window.confirm('确定要取消此订场吗？')) {
      try {
        bookingService.cancelBooking(booking.id);
        alert('取消成功');
        onClose();
      } catch (error) {
        console.error('取消失败:', error);
        alert('取消失败');
      }
    }
  };

  const handleGenerateBill = () => {
    if (!booking) return;
    try {
      if (bill) {
        alert('该订场已有账单');
        return;
      }
      billService.createBillFromBooking({
        bookingId: booking.id,
        userId: booking.userId,
      });
      alert('账单生成成功');
    } catch (error) {
      console.error('生成账单失败:', error);
      alert('生成账单失败');
    }
  };

  const handleViewBill = () => {
    if (bill) {
      alert(`查看账单：${bill.id}`);
    }
  };

  if (!booking) return null;

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="订场详情"
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={onClose}>
              关闭
            </Button>
            {booking.status !== 'cancelled' && booking.status !== 'completed' && (
              <>
                <Button
                  variant="ghost"
                  onClick={handleCancel}
                  className="text-red-500 hover:text-red-600 hover:bg-red-50"
                >
                  <X className="w-4 h-4" />
                  取消订场
                </Button>
                <Button variant="secondary" onClick={handleEdit}>
                  <Edit className="w-4 h-4" />
                  编辑
                </Button>
              </>
            )}
            {!bill && booking.status !== 'cancelled' && (
              <Button onClick={handleGenerateBill}>
                <FileText className="w-4 h-4" />
                生成账单
              </Button>
            )}
            {bill && (
              <Button onClick={handleViewBill}>
                <Eye className="w-4 h-4" />
                查看账单
              </Button>
            )}
          </>
        }
      >
        <div className="space-y-6 animate-fade-in">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h3 className="text-lg font-semibold text-gray-900">
                  {court?.name || '未知球场'}
                </h3>
                {booking.status === 'no_show' ? (
                  <Badge variant="danger" dot>未到场</Badge>
                ) : (
                  <StatusBadge status={booking.status as Exclude<Booking['status'], 'no_show'>} type="booking" />
                )}
                <Badge variant="info">{typeLabelMap[booking.bookingType]}</Badge>
              </div>
              <p className="text-sm text-gray-500">
                预订人：{user?.realName || '未知用户'}
                {user?.phone && ` · ${user.phone}`}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
            <div className="flex items-start gap-3">
              <Calendar className="w-5 h-5 text-primary-500 mt-0.5" />
              <div>
                <p className="text-sm text-gray-500">日期</p>
                <p className="font-medium text-gray-900">
                  {formatDate(booking.bookingDate, 'yyyy-MM-dd')}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-primary-500 mt-0.5" />
              <div>
                <p className="text-sm text-gray-500">时段</p>
                <p className="font-medium text-gray-900">
                  {booking.startTime} - {booking.endTime}
                  <span className="text-gray-500 font-normal ml-2">
                    ({booking.duration}小时)
                  </span>
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-primary-500 mt-0.5" />
              <div>
                <p className="text-sm text-gray-500">球场</p>
                <p className="font-medium text-gray-900">
                  {court?.name || '未知球场'}
                </p>
                {court?.description && (
                  <p className="text-xs text-gray-500">{court.description}</p>
                )}
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Users className="w-5 h-5 text-primary-500 mt-0.5" />
              <div>
                <p className="text-sm text-gray-500">参与人数</p>
                <p className="font-medium text-gray-900">
                  {booking.playerCount || 0} 人
                </p>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-3">参与人列表</h4>
            {booking.playerNames && booking.playerNames.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {booking.playerNames.map((name, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-3 py-1.5 bg-gray-100 text-gray-700 rounded-full text-sm"
                  >
                    <div className="w-6 h-6 rounded-full bg-primary-100 flex items-center justify-center text-xs font-medium text-primary-700 mr-2">
                      {name.charAt(0)}
                    </div>
                    {name}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500">暂无参与人信息</p>
            )}
          </div>

          {isPeriodicBooking && (
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-3">来源规则</h4>
              <div className="bg-white rounded-xl border border-gray-200 p-4">
                {hasActiveRuleLink ? (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Link2 className="w-4 h-4 text-primary-500" />
                      <span className="text-sm font-medium text-gray-900">{rule.name}</span>
                      {!booking.remark?.includes('周期规则变更') && (
                        <Badge variant="success">周期订场</Badge>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onViewRule?.(booking.ruleId!)}
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      查看规则
                    </Button>
                  </div>
                ) : hasOriginalRuleLink ? (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Link2 className="w-4 h-4 text-gray-400" />
                      <span className="text-sm font-medium text-gray-700">{rule.name}</span>
                      <div className="relative group">
                        <Badge variant="warning">已单独修改</Badge>
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-gray-800 text-white text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                          此订场已脱离原周期规则，但仍可查看原规则
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onViewRule?.(booking.originalRuleId!)}
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      查看原规则
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <Link2 className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-500">原周期规则</span>
                    <div className="relative group">
                      <Badge variant="warning">已单独修改</Badge>
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-gray-800 text-white text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                        此订场已脱离原周期规则
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-3">价格明细</h4>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">原价</span>
                  <span className={cn(
                    'text-gray-900',
                    booking.discountAmount && booking.discountAmount > 0 && 'line-through text-gray-400'
                  )}>
                    ¥{booking.price.toFixed(2)}
                  </span>
                </div>
                {booking.discountAmount && booking.discountAmount > 0 && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">优惠减免</span>
                    <span className="text-red-500 font-medium">-¥{booking.discountAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                  <span className="text-base font-medium text-gray-900">实付金额</span>
                  <span className="text-xl font-bold text-primary-600">
                    ¥{booking.finalAmount.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {bill && (
            <div className="p-4 border border-gray-200 rounded-lg">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-medium text-gray-700">账单信息</h4>
                {bill.status === 'overdue' ? (
                  <Badge variant="warning" dot>已逾期</Badge>
                ) : (
                  <StatusBadge status={bill.status as Exclude<Bill['status'], 'overdue'>} type="bill" />
                )}
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">账单编号</span>
                  <span className="font-mono text-gray-700">{bill.id.slice(0, 8)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">创建时间</span>
                  <span className="text-gray-700">
                    {formatDate(bill.createdAt, 'yyyy-MM-dd HH:mm')}
                  </span>
                </div>
                {bill.paymentMethod && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">支付方式</span>
                    <span className="text-gray-700">
                      {paymentMethodMap[bill.paymentMethod] || bill.paymentMethod}
                    </span>
                  </div>
                )}
                {bill.paidAt && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">支付时间</span>
                    <span className="text-gray-700">
                      {formatDate(bill.paidAt, 'yyyy-MM-dd HH:mm')}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {booking.remark && (
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-2">备注</h4>
              <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                {booking.remark}
              </p>
            </div>
          )}

          <div className="text-xs text-gray-400">
            创建时间：{formatDate(booking.createdAt, 'yyyy-MM-dd HH:mm:ss')}
            {booking.updatedAt !== booking.createdAt && (
              <span className="ml-4">
                更新时间：{formatDate(booking.updatedAt, 'yyyy-MM-dd HH:mm:ss')}
              </span>
            )}
          </div>
        </div>
      </Modal>

      <BookingEdit
        isOpen={showEdit}
        onClose={() => setShowEdit(false)}
        booking={booking}
      />
    </>
  );
}
