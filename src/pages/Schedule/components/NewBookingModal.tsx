import { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useCourtStore } from '@/store/courtStore';
import { useBookingStore } from '@/store/bookingStore';
import { usePromotionStore } from '@/store/promotionStore';
import { formatDate, calculateDuration } from '@/utils/dateUtils';
import { validateRequired, validateTimeRange } from '@/utils/validation';
import type { Court } from '@/mock/courts';
import type { BookingType } from '@/mock/bookings';

interface NewBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialDate?: string;
  initialCourtId?: string;
  initialStartTime?: string;
  initialEndTime?: string;
}

interface FormData {
  courtId: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  bookingType: BookingType;
  playerNames: string;
  promotionId: string;
  remark: string;
}

interface FormErrors {
  courtId?: string;
  bookingDate?: string;
  startTime?: string;
  endTime?: string;
}

const bookingTypeOptions: { value: BookingType; label: string }[] = [
  { value: 'single', label: '散客订场' },
  { value: 'weekly', label: '周期订场（每周）' },
  { value: 'monthly', label: '周期订场（每月）' },
];

const timeOptions = Array.from({ length: 15 }, (_, i) => {
  const hour = 8 + i;
  return {
    value: `${String(hour).padStart(2, '0')}:00`,
    label: `${String(hour).padStart(2, '0')}:00`,
  };
});

export function NewBookingModal({
  isOpen,
  onClose,
  initialDate,
  initialCourtId,
  initialStartTime,
  initialEndTime,
}: NewBookingModalProps) {
  const { courts } = useCourtStore();
  const { createBooking, checkCourtAvailability } = useBookingStore();
  const { promotions } = usePromotionStore();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  const [formData, setFormData] = useState<FormData>({
    courtId: '',
    bookingDate: formatDate(new Date(), 'yyyy-MM-dd'),
    startTime: '09:00',
    endTime: '11:00',
    bookingType: 'single',
    playerNames: '',
    promotionId: '',
    remark: '',
  });

  useEffect(() => {
    if (isOpen) {
      setFormData({
        courtId: initialCourtId || courts[0]?.id || '',
        bookingDate: initialDate || formatDate(new Date(), 'yyyy-MM-dd'),
        startTime: initialStartTime || '09:00',
        endTime: initialEndTime || '11:00',
        bookingType: 'single',
        playerNames: '',
        promotionId: '',
        remark: '',
      });
      setErrors({});
    }
  }, [isOpen, initialDate, initialCourtId, initialStartTime, initialEndTime, courts]);

  const courtOptions = courts
    .filter((c) => c.status === 'available')
    .map((c) => ({ value: c.id, label: c.name }));

  const promotionOptions = [
    { value: '', label: '不使用优惠' },
    ...promotions
      .filter((p) => p.status === 'active')
      .map((p) => ({ value: p.id, label: `${p.name} (${p.discountValue})` })),
  ];

  const selectedCourt = courts.find((c) => c.id === formData.courtId);
  const duration = calculateDuration(formData.startTime, formData.endTime);
  const basePrice = calculateBasePrice(selectedCourt, formData.startTime, formData.endTime);
  const promotion = promotions.find((p) => p.id === formData.promotionId);
  const discountAmount = promotion ? Math.floor(basePrice * 0.2) : 0;
  const finalAmount = basePrice - discountAmount;

  function calculateBasePrice(court: Court | undefined, startTime: string, endTime: string): number {
    if (!court) return 0;
    const dur = calculateDuration(startTime, endTime);
    const startHour = parseInt(startTime.split(':')[0], 10);
    let timeSlot: 'morning' | 'afternoon' | 'evening' = 'morning';
    if (startHour >= 18) timeSlot = 'evening';
    else if (startHour >= 12) timeSlot = 'afternoon';
    const pricePerHour = court.prices.find((p) => p.timeSlot === timeSlot)?.price || 0;
    return dur * pricePerHour;
  }

  function getPricePerHour(): number {
    if (!selectedCourt) return 0;
    const startHour = parseInt(formData.startTime.split(':')[0], 10);
    let timeSlot: 'morning' | 'afternoon' | 'evening' = 'morning';
    if (startHour >= 18) timeSlot = 'evening';
    else if (startHour >= 12) timeSlot = 'afternoon';
    return selectedCourt.prices.find((p) => p.timeSlot === timeSlot)?.price || 0;
  }

  const validate = (): boolean => {
    const newErrors: FormErrors = {};

    if (!validateRequired(formData.courtId)) {
      newErrors.courtId = '请选择球场';
    }

    if (!validateRequired(formData.bookingDate)) {
      newErrors.bookingDate = '请选择日期';
    }

    const timeValid = validateTimeRange(formData.startTime, formData.endTime);
    if (!timeValid) {
      newErrors.startTime = '结束时间必须晚于开始时间';
      newErrors.endTime = '结束时间必须晚于开始时间';
    }

    if (formData.courtId && !newErrors.startTime) {
      const available = checkCourtAvailability(
        formData.courtId,
        formData.bookingDate,
        formData.startTime,
        formData.endTime
      );
      if (!available) {
        newErrors.startTime = '该时段已被预订';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    setLoading(true);
    try {
      const playerNames = formData.playerNames
        .split(/[,，、\s]+/)
        .map((s) => s.trim())
        .filter(Boolean);

      createBooking({
        userId: 'user-uuid-001',
        courtId: formData.courtId,
        bookingType: formData.bookingType,
        bookingDate: formData.bookingDate,
        startTime: formData.startTime,
        endTime: formData.endTime,
        duration,
        price: basePrice,
        discountAmount: discountAmount > 0 ? discountAmount : undefined,
        promotionId: formData.promotionId || undefined,
        finalAmount,
        status: 'pending',
        playerCount: playerNames.length || 1,
        playerNames: playerNames.length > 0 ? playerNames : undefined,
        remark: formData.remark || undefined,
      });

      onClose();
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: keyof FormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="新建订场"
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            取消
          </Button>
          <Button onClick={handleSubmit} loading={loading}>
            创建订场
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Select
              label="选择球场"
              options={courtOptions}
              value={formData.courtId}
              onChange={(v) => handleChange('courtId', v as string)}
            />
            {errors.courtId && <p className="text-red-500 text-xs mt-1">{errors.courtId}</p>}
          </div>
          <Input
            label="预订日期"
            type="date"
            value={formData.bookingDate}
            onChange={(e) => handleChange('bookingDate', e.target.value)}
            error={errors.bookingDate}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Select
              label="开始时间"
              options={timeOptions}
              value={formData.startTime}
              onChange={(v) => handleChange('startTime', v as string)}
            />
            {errors.startTime && <p className="text-red-500 text-xs mt-1">{errors.startTime}</p>}
          </div>
          <div>
            <Select
              label="结束时间"
              options={timeOptions.filter((t) => t.value > formData.startTime)}
              value={formData.endTime}
              onChange={(v) => handleChange('endTime', v as string)}
            />
            {errors.endTime && <p className="text-red-500 text-xs mt-1">{errors.endTime}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select
            label="订场类型"
            options={bookingTypeOptions}
            value={formData.bookingType}
            onChange={(v) => handleChange('bookingType', v as string)}
          />
          <Select
            label="使用优惠"
            options={promotionOptions}
            value={formData.promotionId}
            onChange={(v) => handleChange('promotionId', v as string)}
          />
        </div>

        <Input
          label="参与人（多个用逗号分隔）"
          placeholder="张三, 李四"
          value={formData.playerNames}
          onChange={(e) => handleChange('playerNames', e.target.value)}
        />

        <Input
          label="备注（选填）"
          placeholder="请输入备注信息"
          value={formData.remark}
          onChange={(e) => handleChange('remark', e.target.value)}
        />

        {selectedCourt && (
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-sm font-medium text-gray-700 mb-3">费用明细</p>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">时长</span>
                <span className="text-gray-900">{duration} 小时</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">单价</span>
                <span className="text-gray-900">
                  ¥{getPricePerHour()}/小时
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">原价</span>
                <span className="text-gray-900">¥{basePrice}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-orange-600">
                  <span>优惠</span>
                  <span>-¥{discountAmount}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-gray-200 font-semibold">
                <span className="text-gray-900">应付金额</span>
                <span className="text-primary-600">¥{finalAmount}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

export default NewBookingModal;
