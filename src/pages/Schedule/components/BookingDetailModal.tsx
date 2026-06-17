import { Calendar, Clock, User, DollarSign, MapPin, Edit2, X } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { StatusBadge } from '@/components/common/StatusBadge';
import { PriceBreakdown } from '@/components/common/PriceBreakdown';
import { useCourtStore } from '@/store/courtStore';
import { useBillStore } from '@/store/billStore';
import type { Booking } from '@/mock/bookings';
import type { Bill } from '@/mock/bills';

export interface BookingDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking: Booking | null;
  onEdit?: (booking: Booking) => void;
  onCancel?: (booking: Booking) => void;
}

const bookingTypeLabels: Record<string, { label: string; variant: 'success' | 'info' | 'orange' }> = {
  periodic: { label: '周期订场', variant: 'success' },
  normal: { label: '散客订场', variant: 'info' },
  matching: { label: '拼场订场', variant: 'orange' },
};

export function BookingDetailModal({
  isOpen,
  onClose,
  booking,
  onEdit,
  onCancel,
}: BookingDetailModalProps) {
  const { courts } = useCourtStore();
  const { bills } = useBillStore();

  if (!booking) return null;

  const court = courts.find((c) => c.id === booking.courtId);
  const bill = bills.find((b) => b.bookingId === booking.id);
  const bookingType = bookingTypeLabels[booking.bookingType] || bookingTypeLabels.single;
  const discountAmount = booking.discountAmount || 0;
  const duration = booking.duration;

  const canEdit = booking.status === 'pending' || booking.status === 'confirmed';
  const canCancel = booking.status === 'pending' || booking.status === 'confirmed';

  return (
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
          {canEdit && onEdit && (
            <Button variant="secondary" onClick={() => onEdit(booking)} className="gap-1">
              <Edit2 className="w-4 h-4" />
              编辑
            </Button>
          )}
          {canCancel && onCancel && (
            <Button variant="danger" onClick={() => onCancel(booking)} className="gap-1">
              <X className="w-4 h-4" />
              取消订场
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-6">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <h3 className="text-xl font-semibold text-gray-900">
                {court?.name || '未知球场'}
              </h3>
              <Badge variant={bookingType.variant}>{bookingType.label}</Badge>
            </div>
            <StatusBadge status={booking.status} type="booking" />
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-primary-600 number-font">
              ¥{booking.finalAmount}
            </p>
            {discountAmount > 0 && (
              <p className="text-sm text-gray-500 line-through">
                原价 ¥{booking.price}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center">
              <Calendar className="w-5 h-5 text-primary-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">日期</p>
              <p className="font-medium text-gray-900">{booking.bookingDate}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
              <Clock className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">时间</p>
              <p className="font-medium text-gray-900">
                {booking.startTime} - {booking.endTime}
              </p>
              <p className="text-xs text-gray-400">共 {duration} 小时</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center">
              <MapPin className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">场地类型</p>
              <p className="font-medium text-gray-900">
                {court?.type === 'indoor' ? '室内' : '室外'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
              <User className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">参与人数</p>
              <p className="font-medium text-gray-900">
                {booking.playerCount || 0} 人
              </p>
            </div>
          </div>
        </div>

        {booking.playerNames && booking.playerNames.length > 0 && (
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">参与人</p>
            <div className="flex flex-wrap gap-2">
              {booking.playerNames.map((name, index) => (
                <span
                  key={index}
                  className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-sm"
                >
                  {name}
                </span>
              ))}
            </div>
          </div>
        )}

        {booking.remark && (
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">备注</p>
            <p className="text-gray-600 bg-gray-50 rounded-lg p-3">{booking.remark}</p>
          </div>
        )}

        {bill && (
          <div className="border-t border-gray-100 pt-4">
            <p className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
              <DollarSign className="w-4 h-4" />
              账单信息
            </p>
            <PriceBreakdown
              originalAmount={booking.price}
            />
            <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between">
              <StatusBadge status={bill.status} type="bill" />
              <span className="text-sm text-gray-500">
                账单编号: {bill.id}
              </span>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

export default BookingDetailModal;
