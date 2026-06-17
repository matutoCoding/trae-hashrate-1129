import { useState, useMemo, useCallback, useEffect } from 'react';
import { format, parseISO, getDay, addDays, addWeeks, addMonths } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { Calendar, Clock, MapPin, Check, AlertCircle, SkipForward, ArrowRight, Edit3, Eye } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Select';
import { Input } from '@/components/ui/Input';
import { useBookingStore, useCourtStore, usePeriodStore } from '@/store';
import { bookingService } from '@/services/bookingService';
import { periodService } from '@/services/periodService';
import { getDayOfWeekName, formatDate } from '@/utils/dateUtils';
import { cn } from '@/lib/utils';
import type { BookingRule, CycleType } from '@/mock/rules';
import type { Booking } from '@/mock/bookings';

const DAY_NAMES = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

const getDayName = (dateStr: string): string => {
  const d = parseISO(dateStr);
  return DAY_NAMES[getDay(d)];
};

type AdjustmentType = 'skip' | 'postpone' | 'change';

interface ChangeParams {
  courtId?: string;
  startTime?: string;
  endTime?: string;
}

interface BatchAdjustModalProps {
  isOpen: boolean;
  onClose: () => void;
  rule?: BookingRule;
  onSuccess: () => void;
}

const adjustmentTypeOptions = [
  { value: 'skip', label: '临时停一次' },
  { value: 'postpone', label: '顺延' },
  { value: 'change', label: '更换场地/时间' },
];

const statusLabelMap: Record<string, { variant: 'success' | 'warning' | 'danger' | 'info' | 'gray'; label: string }> = {
  pending: { variant: 'warning', label: '待确认' },
  confirmed: { variant: 'success', label: '已确认' },
  completed: { variant: 'info', label: '已完成' },
  cancelled: { variant: 'danger', label: '已取消' },
  no_show: { variant: 'gray', label: '未到场' },
};

const getNextDate = (currentDate: string, cycleType: CycleType, daysOfWeek: number[]): string => {
  const current = parseISO(currentDate);
  const currentDay = getDay(current);

  if (cycleType === 'weekly') {
    const sortedDays = [...daysOfWeek].sort((a, b) => a - b);
    const nextDayInWeek = sortedDays.find((d) => d > currentDay);
    if (nextDayInWeek !== undefined) {
      const diff = nextDayInWeek - currentDay;
      return formatDate(addDays(current, diff), 'yyyy-MM-dd');
    }
    const firstDay = sortedDays[0];
    const diff = 7 - currentDay + firstDay;
    return formatDate(addDays(current, diff), 'yyyy-MM-dd');
  }

  if (cycleType === 'biweekly') {
    return formatDate(addWeeks(current, 2), 'yyyy-MM-dd');
  }

  if (cycleType === 'monthly') {
    return formatDate(addMonths(current, 1), 'yyyy-MM-dd');
  }

  return formatDate(addWeeks(current, 1), 'yyyy-MM-dd');
};

export default function BatchAdjustModal({ isOpen, onClose, rule, onSuccess }: BatchAdjustModalProps) {
  const { courts } = useCourtStore();

  const [selectedBookings, setSelectedBookings] = useState<Set<string>>(new Set());
  const [adjustmentType, setAdjustmentType] = useState<AdjustmentType>('skip');
  const [changeParams, setChangeParams] = useState<ChangeParams>({});
  const [previewMode, setPreviewMode] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && rule) {
      setSelectedBookings(new Set());
      setAdjustmentType('skip');
      setChangeParams({});
      setPreviewMode(false);
      setLoading(false);
    }
  }, [isOpen, rule]);

  if (!isOpen || !rule) return null;

  const futureBookings = useMemo(() => {
    const allBookings = bookingService.getBookingsByPeriodRuleId(rule.id);
    const today = formatDate(new Date(), 'yyyy-MM-dd');
    return allBookings
      .filter((b) => b.bookingDate >= today && b.status !== 'cancelled' && b.status !== 'completed')
      .sort((a, b) => a.bookingDate.localeCompare(b.bookingDate));
  }, [rule.id]);

  const groupedByWeek = useMemo(() => {
    const groups: Record<string, Booking[]> = {};
    futureBookings.forEach((booking) => {
      const date = parseISO(booking.bookingDate);
      const weekStart = new Date(date);
      weekStart.setDate(date.getDate() - getDay(date));
      const weekKey = format(weekStart, 'yyyy-MM-dd');
      if (!groups[weekKey]) {
        groups[weekKey] = [];
      }
      groups[weekKey].push(booking);
    });
    return groups;
  }, [futureBookings]);

  const weekIndexMap = useMemo(() => {
    const keys = Object.keys(groupedByWeek).sort();
    const map: Record<string, number> = {};
    keys.forEach((key, idx) => {
      map[key] = idx + 1;
    });
    return map;
  }, [groupedByWeek]);

  const toggleBooking = useCallback((id: string) => {
    setSelectedBookings((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const toggleAll = useCallback(() => {
    if (selectedBookings.size === futureBookings.length) {
      setSelectedBookings(new Set());
    } else {
      setSelectedBookings(new Set(futureBookings.map((b) => b.id)));
    }
  }, [selectedBookings.size, futureBookings]);

  const courtOptions = useMemo(() => {
    return courts.map((c) => ({ value: c.id, label: c.name }));
  }, [courts]);

  const previewItems = useMemo(() => {
    if (!previewMode || selectedBookings.size === 0) return [];
    const { checkCourtAvailability } = useBookingStore.getState();

    return futureBookings
      .filter((b) => selectedBookings.has(b.id))
      .map((b) => {
        if (adjustmentType === 'skip') {
          return {
            bookingId: b.id,
            originalDate: b.bookingDate,
            originalTime: `${b.startTime}-${b.endTime}`,
            originalCourt: getCourtName(b.courtId),
            action: '取消预订',
            newDate: '-',
            newTime: '-',
            newCourt: '-',
            hasConflict: false,
          };
        }

        if (adjustmentType === 'postpone') {
          const nextDate = getNextDate(b.bookingDate, rule.cycleType, rule.daysOfWeek);
          const hasConflict = !checkCourtAvailability(b.courtId, nextDate, b.startTime, b.endTime);
          return {
            bookingId: b.id,
            originalDate: b.bookingDate,
            originalTime: `${b.startTime}-${b.endTime}`,
            originalCourt: getCourtName(b.courtId),
            action: '顺延至下一周期',
            newDate: nextDate,
            newTime: `${b.startTime}-${b.endTime}`,
            newCourt: getCourtName(b.courtId),
            hasConflict,
          };
        }

        const newCourtId = changeParams.courtId || b.courtId;
        const newStartTime = changeParams.startTime || b.startTime;
        const newEndTime = changeParams.endTime || b.endTime;
        const hasConflict = !checkCourtAvailability(newCourtId, b.bookingDate, newStartTime, newEndTime);
        return {
          bookingId: b.id,
          originalDate: b.bookingDate,
          originalTime: `${b.startTime}-${b.endTime}`,
          originalCourt: getCourtName(b.courtId),
          action: '更换场地/时间',
          newDate: b.bookingDate,
          newTime: `${newStartTime}-${newEndTime}`,
          newCourt: getCourtName(newCourtId),
          hasConflict,
        };
      });
  }, [previewMode, selectedBookings, futureBookings, adjustmentType, changeParams, rule]);

  const getCourtName = (courtId: string) => {
    return courts.find((c) => c.id === courtId)?.name || '未知球场';
  };

  const handleConfirm = async () => {
    if (selectedBookings.size === 0) return;

    const conflictingItems = previewItems.filter((item) => item.hasConflict);
    if (conflictingItems.length > 0) {
      alert(`${conflictingItems.length} 个预订目标时段已被占用，请先取消冲突项或更换调整方式`);
      return;
    }

    setLoading(true);

    try {
      const selectedIds = Array.from(selectedBookings);

      for (const id of selectedIds) {
        const booking = futureBookings.find((b) => b.id === id);
        if (!booking) continue;

        if (adjustmentType === 'skip') {
          bookingService.cancelBooking(id, '批量调整-临时停一次');
        } else if (adjustmentType === 'postpone') {
          const nextDate = getNextDate(booking.bookingDate, rule.cycleType, rule.daysOfWeek);
          periodService.updateSinglePeriodBooking(id, {
            bookingDate: nextDate,
          });
        } else if (adjustmentType === 'change') {
          periodService.updateSinglePeriodBooking(id, {
            courtId: changeParams.courtId || booking.courtId,
            startTime: changeParams.startTime || booking.startTime,
            endTime: changeParams.endTime || booking.endTime,
          });
        }
      }

      onSuccess();
      onClose();
    } catch (error) {
      alert(error instanceof Error ? error.message : '操作失败');
    } finally {
      setLoading(false);
    }
  };

  const handleEnterPreview = () => {
    if (selectedBookings.size === 0) {
      alert('请先选择要调整的预订');
      return;
    }
    setPreviewMode(true);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={previewMode ? '调整预览' : '批量调整预订'}
      size="xl"
      footer={
        <>
          <Button variant="ghost" onClick={previewMode ? () => setPreviewMode(false) : onClose}>
            {previewMode ? '返回' : '取消'}
          </Button>
          {!previewMode ? (
            <Button onClick={handleEnterPreview} disabled={selectedBookings.size === 0}>
              <Eye className="w-4 h-4" />
              预览变更
            </Button>
          ) : (
            <Button onClick={handleConfirm} loading={loading}>
              确认调整 ({selectedBookings.size}个)
            </Button>
          )}
        </>
      }
    >
      {!previewMode ? (
        <div className="space-y-4">
          <div className="p-3 bg-gray-50 rounded-lg">
            <div className="flex flex-wrap gap-3 text-sm text-gray-600">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-gray-400" />
                <span>{rule.name}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-gray-400" />
                <span>{rule.daysOfWeek.map((d) => getDayOfWeekName(d)).join('、')} {rule.startTime}-{rule.endTime}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-gray-400" />
                <span>{getCourtName(rule.courtId)}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex-1">
              <Select
                label="调整方式"
                value={adjustmentType}
                onChange={(v) => setAdjustmentType(v as AdjustmentType)}
                options={adjustmentTypeOptions}
              />
            </div>
            <div className="pt-6">
              <Button variant="secondary" size="sm" onClick={toggleAll}>
                {selectedBookings.size === futureBookings.length ? '取消全选' : '全选'}
              </Button>
            </div>
          </div>

          {adjustmentType === 'change' && (
            <div className="grid grid-cols-3 gap-3">
              <Select
                label="新场地"
                value={changeParams.courtId || ''}
                onChange={(v) => setChangeParams((prev) => ({ ...prev, courtId: v as string }))}
                options={[{ value: '', label: '保持原场地' }, ...courtOptions]}
              />
              <Input
                label="新开始时间"
                type="time"
                value={changeParams.startTime || ''}
                onChange={(e) => setChangeParams((prev) => ({ ...prev, startTime: e.target.value }))}
                placeholder="保持原时间"
              />
              <Input
                label="新结束时间"
                type="time"
                value={changeParams.endTime || ''}
                onChange={(e) => setChangeParams((prev) => ({ ...prev, endTime: e.target.value }))}
                placeholder="保持原时间"
              />
            </div>
          )}

          <div className="flex items-center justify-between text-sm text-gray-500 border-b border-gray-100 pb-2">
            <span>共 {futureBookings.length} 个未来预订</span>
            <span>已选 {selectedBookings.size} 个</span>
          </div>

          <div className="max-h-80 overflow-y-auto space-y-4 pr-1">
            {Object.entries(groupedByWeek).map(([weekStart, bookings]) => (
              <div key={weekStart}>
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="w-4 h-4 text-primary-500" />
                  <span className="text-sm font-medium text-gray-700">
                    第 {weekIndexMap[weekStart]} 周
                    <span className="text-gray-400 font-normal ml-2">
                      ({formatDate(weekStart, 'MM月dd日')} 起)
                    </span>
                  </span>
                </div>
                <div className="space-y-2 ml-6">
                  {bookings.map((booking) => {
                    const isSelected = selectedBookings.has(booking.id);
                    const statusConfig = statusLabelMap[booking.status];

                    return (
                      <div
                        key={booking.id}
                        onClick={() => toggleBooking(booking.id)}
                        className={cn(
                          'flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all duration-200',
                          isSelected
                            ? 'bg-primary-50 border-primary-300 ring-1 ring-primary-200'
                            : 'bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                        )}
                      >
                        <div
                          className={cn(
                            'w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors',
                            isSelected
                              ? 'bg-primary-500 border-primary-500'
                              : 'border-gray-300'
                          )}
                        >
                          {isSelected && <Check className="w-3 h-3 text-white" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-gray-900">
                              {formatDate(booking.bookingDate, 'yyyy-MM-dd')}
                            </span>
                            <span className="text-gray-500 text-sm">
                              {getDayName(booking.bookingDate)}
                            </span>
                            <Badge variant={statusConfig.variant} className="text-xs">
                              {statusConfig.label}
                            </Badge>
                          </div>
                          <div className="text-sm text-gray-500 mt-0.5">
                            {booking.startTime} - {booking.endTime} · {getCourtName(booking.courtId)}
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <span className="font-medium text-gray-900">¥{booking.finalAmount}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            {futureBookings.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                暂无未来预订
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2">
            <AlertCircle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-amber-800">
              <p className="font-medium">请确认以下变更</p>
              <p className="mt-1">
                调整方式：
                {adjustmentType === 'skip' && '临时停一次'}
                {adjustmentType === 'postpone' && '顺延至下一周期'}
                {adjustmentType === 'change' && '更换场地/时间'}
                ，共影响 {selectedBookings.size} 个预订
              </p>
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto space-y-3 pr-1">
            {previewItems.map((item) => (
              <div
                key={item.bookingId}
                className={cn(
                  'p-3 border rounded-lg',
                  item.hasConflict ? 'bg-red-50 border-red-300' : 'bg-white border-gray-200'
                )}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-900">{item.originalDate}</span>
                    {item.hasConflict && (
                      <Badge variant="danger" className="text-xs flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        时段冲突
                      </Badge>
                    )}
                  </div>
                  <Badge variant={adjustmentType === 'skip' ? 'danger' : 'warning'}>
                    {item.action}
                  </Badge>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <div className="flex-1">
                    <span className="text-gray-500">原：</span>
                    <span className="text-gray-700">{item.originalTime}</span>
                    <span className="text-gray-400 mx-1">·</span>
                    <span className="text-gray-700">{item.originalCourt}</span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <div className="flex-1 text-right">
                    <span className="text-gray-500">新：</span>
                    <span className={cn(
                      'font-medium',
                      adjustmentType === 'skip' ? 'text-red-600 line-through' : 'text-primary-600'
                    )}>
                      {item.newTime}
                    </span>
                    {item.newCourt !== '-' && (
                      <>
                        <span className="text-gray-400 mx-1">·</span>
                        <span className="font-medium text-primary-600">{item.newCourt}</span>
                      </>
                    )}
                  </div>
                </div>
                {adjustmentType === 'postpone' && item.newDate !== '-' && (
                  <div className={cn(
                    'mt-1 text-xs',
                    item.hasConflict ? 'text-red-600' : 'text-primary-600'
                  )}>
                    新日期：{item.newDate}（{getDayName(item.newDate)}）
                  </div>
                )}
                {item.hasConflict && (
                  <div className="mt-1 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    目标时段已被占用，无法执行此调整
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}
