import { useState, useEffect, useMemo } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import { useCourtStore } from '@/store';
import { useUserStore } from '@/store';
import { bookingService } from '@/services';
import { periodService } from '@/services';
import { calculateDuration } from '@/utils/dateUtils';
import { cn } from '@/lib/utils';
import type { Booking } from '@/mock/bookings';

interface BookingEditProps {
  isOpen: boolean;
  onClose: () => void;
  booking?: Booking;
}

interface FormData {
  bookingDate: string;
  startTime: string;
  endTime: string;
  courtId: string;
  playerNames: string[];
}

export default function BookingEdit({ isOpen, onClose, booking }: BookingEditProps) {
  const { courts } = useCourtStore();
  const { users } = useUserStore();

  const [formData, setFormData] = useState<FormData>({
    bookingDate: '',
    startTime: '',
    endTime: '',
    courtId: '',
    playerNames: [],
  });
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});
  const [loading, setLoading] = useState(false);
  const [priceInfo, setPriceInfo] = useState<{
    originalAmount: number;
    discountAmount: number;
    finalAmount: number;
    duration: number;
  } | null>(null);

  useEffect(() => {
    if (booking && isOpen) {
      setFormData({
        bookingDate: booking.bookingDate,
        startTime: booking.startTime,
        endTime: booking.endTime,
        courtId: booking.courtId,
        playerNames: booking.playerNames || [],
      });
      setErrors({});
      setPriceInfo(null);
    }
  }, [booking, isOpen]);

  const courtOptions = courts
    .filter((c) => c.status === 'available')
    .map((c) => ({
      value: c.id,
      label: c.name,
    }));

  const participantOptions = users
    .filter((u) => u.role === 'member' || u.role === 'vip')
    .map((u) => ({
      value: u.realName,
      label: u.realName,
    }));

  const isPeriodicBooking = useMemo(() => {
    return booking?.ruleId !== undefined;
  }, [booking]);

  const calculatePrice = () => {
    if (!formData.courtId || !formData.startTime || !formData.endTime) {
      setPriceInfo(null);
      return;
    }

    try {
      const result = bookingService.calculateBookingAmount(
        formData.courtId,
        formData.startTime,
        formData.endTime
      );
      setPriceInfo(result);
    } catch (error) {
      console.error('计算价格失败:', error);
      setPriceInfo(null);
    }
  };

  useEffect(() => {
    calculatePrice();
  }, [formData.courtId, formData.startTime, formData.endTime]);

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof FormData, string>> = {};

    if (!formData.bookingDate) {
      newErrors.bookingDate = '请选择日期';
    }
    if (!formData.startTime) {
      newErrors.startTime = '请选择开始时间';
    }
    if (!formData.endTime) {
      newErrors.endTime = '请选择结束时间';
    }
    if (formData.startTime && formData.endTime && formData.startTime >= formData.endTime) {
      newErrors.endTime = '结束时间必须晚于开始时间';
    }
    if (!formData.courtId) {
      newErrors.courtId = '请选择球场';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!booking || !validateForm()) return;

    setLoading(true);
    try {
      const duration = calculateDuration(formData.startTime, formData.endTime);
      const priceResult = bookingService.calculateBookingAmount(
        formData.courtId,
        formData.startTime,
        formData.endTime
      );

      const updateParams = {
        bookingDate: formData.bookingDate,
        startTime: formData.startTime,
        endTime: formData.endTime,
        courtId: formData.courtId,
        playerCount: formData.playerNames.length,
        playerNames: formData.playerNames.length > 0 ? formData.playerNames : undefined,
        duration,
        price: priceResult.originalAmount,
        discountAmount: priceResult.discountAmount > 0 ? priceResult.discountAmount : undefined,
        finalAmount: priceResult.finalAmount,
      };

      if (isPeriodicBooking) {
        periodService.updateSinglePeriodBooking(booking.id, updateParams);
      } else {
        bookingService.updateBooking(booking.id, updateParams);
      }

      alert('保存成功');
      onClose();
    } catch (error) {
      console.error('保存失败:', error);
      alert(error instanceof Error ? error.message : '保存失败');
    } finally {
      setLoading(false);
    }
  };

  const handlePlayerNameAdd = (name: string) => {
    if (!name.trim()) return;
    if (!formData.playerNames.includes(name.trim())) {
      setFormData({
        ...formData,
        playerNames: [...formData.playerNames, name.trim()],
      });
    }
  };

  const handlePlayerNameRemove = (name: string) => {
    setFormData({
      ...formData,
      playerNames: formData.playerNames.filter((n) => n !== name),
    });
  };

  if (!booking) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="编辑订场"
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            取消
          </Button>
          <Button onClick={handleSubmit} loading={loading}>
            保存修改
          </Button>
        </>
      }
    >
      <div className="space-y-5 animate-fade-in">
        {isPeriodicBooking && (
          <div className="flex items-start gap-3 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-yellow-800">周期订场提示</p>
              <p className="text-sm text-yellow-700 mt-1">
                本次修改仅影响该订场，不会修改同周期的其他订场。修改后该订场将不再与周期规则关联。
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="日期"
            type="date"
            value={formData.bookingDate}
            onChange={(e) =>
              setFormData({ ...formData, bookingDate: e.target.value })
            }
            error={errors.bookingDate}
          />
          <div />
          <Input
            label="开始时间"
            type="time"
            value={formData.startTime}
            onChange={(e) =>
              setFormData({ ...formData, startTime: e.target.value })
            }
            error={errors.startTime}
          />
          <Input
            label="结束时间"
            type="time"
            value={formData.endTime}
            onChange={(e) =>
              setFormData({ ...formData, endTime: e.target.value })
            }
            error={errors.endTime}
          />
        </div>

        <Select
          label="球场"
          value={formData.courtId}
          onChange={(value) =>
            setFormData({ ...formData, courtId: value as string })
          }
          options={courtOptions}
          searchable
        />
        {errors.courtId && (
          <p className="mt-1.5 text-sm text-red-600">{errors.courtId}</p>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            参与人
          </label>
          <div className="flex flex-wrap gap-2 mb-3">
            {formData.playerNames.map((name) => (
              <span
                key={name}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-primary-50 text-primary-700 rounded-full text-sm"
              >
                <div className="w-5 h-5 rounded-full bg-primary-100 flex items-center justify-center text-xs font-medium">
                  {name.charAt(0)}
                </div>
                {name}
                <button
                  type="button"
                  onClick={() => handlePlayerNameRemove(name)}
                  className="ml-1 hover:text-primary-900"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <Select
            value=""
            onChange={(value) => handlePlayerNameAdd(value as string)}
            options={participantOptions}
            placeholder="选择或输入参与人姓名"
            searchable
          />
          <p className="mt-1.5 text-xs text-gray-500">
            当前：{formData.playerNames.length} 人
          </p>
        </div>

        {priceInfo && (
          <div className="p-4 bg-gray-50 rounded-lg">
            <h4 className="text-sm font-medium text-gray-700 mb-3">
              价格明细
            </h4>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">时长</span>
                <span className="text-gray-700">{priceInfo.duration} 小时</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">原价</span>
                <span className="text-gray-500 line-through">¥{priceInfo.originalAmount}</span>
              </div>
              {priceInfo.discountAmount > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">优惠</span>
                  <span className="text-green-600">-¥{priceInfo.discountAmount}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-gray-200">
                <span className="font-medium text-gray-900">实付金额</span>
                <span className="text-lg font-bold text-primary-600">
                  ¥{priceInfo.finalAmount}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
