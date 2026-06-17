import { useState, useMemo, useRef } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import {
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  addWeeks,
  subWeeks,
  format,
  isToday,
  isSameDay,
} from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { useCourtStore } from '@/store/courtStore';
import { useBookingStore } from '@/store/bookingStore';
import type { Booking } from '@/mock/bookings';

export interface WeekViewProps {
  onBookingClick: (booking: Booking) => void;
  onSlotClick: (date: string, courtId: string, startTime: string) => void;
}

const HOURS = Array.from({ length: 15 }, (_, i) => 8 + i);
const BOOKING_TYPE_COLORS: Record<string, string> = {
  weekly: 'bg-green-500 hover:bg-green-600',
  monthly: 'bg-green-500 hover:bg-green-600',
  single: 'bg-blue-500 hover:bg-blue-600',
  periodic: 'bg-green-500 hover:bg-green-600',
  normal: 'bg-blue-500 hover:bg-blue-600',
  matching: 'bg-orange-500 hover:bg-orange-600',
};

export function WeekView({ onBookingClick, onSlotClick }: WeekViewProps) {
  const { courts } = useCourtStore();
  const { bookings } = useBookingStore();
  const [currentWeekStart, setCurrentWeekStart] = useState<Date>(
    startOfWeek(new Date(), { weekStartsOn: 0 })
  );
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ date: string; courtId: string; hour: number } | null>(null);
  const [dragEnd, setDragEnd] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const weekDays = useMemo(() => {
    return eachDayOfInterval({
      start: currentWeekStart,
      end: endOfWeek(currentWeekStart, { weekStartsOn: 0 }),
    });
  }, [currentWeekStart]);

  const availableCourts = courts.filter((c) => c.status === 'available');

  const weekRange = `${format(currentWeekStart, 'M月d日', { locale: zhCN })} - ${format(
    endOfWeek(currentWeekStart, { weekStartsOn: 0 }),
    'M月d日',
    { locale: zhCN }
  )}`;

  const getBookingsForSlot = (date: Date, courtId: string) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return bookings.filter(
      (b) =>
        b.bookingDate === dateStr &&
        b.courtId === courtId &&
        b.status !== 'cancelled'
    );
  };

  const getBookingStyle = (booking: Booking) => {
    const startHour = parseInt(booking.startTime.split(':')[0], 10);
    const endHour = parseInt(booking.endTime.split(':')[0], 10);
    const top = (startHour - 8) * 60;
    const height = (endHour - startHour) * 60 - 4;
    return {
      top: `${top}px`,
      height: `${height}px`,
    };
  };

  const checkConflict = (date: string, courtId: string, startHour: number, endHour: number) => {
    const existingBookings = bookings.filter(
      (b) =>
        b.bookingDate === date &&
        b.courtId === courtId &&
        b.status !== 'cancelled'
    );
    return existingBookings.some((b) => {
      const bStart = parseInt(b.startTime.split(':')[0], 10);
      const bEnd = parseInt(b.endTime.split(':')[0], 10);
      return startHour < bEnd && endHour > bStart;
    });
  };

  const handleMouseDown = (e: React.MouseEvent, date: Date, courtId: string, hour: number) => {
    e.preventDefault();
    const dateStr = format(date, 'yyyy-MM-dd');
    setIsDragging(true);
    setDragStart({ date: dateStr, courtId, hour });
    setDragEnd(hour + 1);
  };

  const handleMouseEnter = (hour: number) => {
    if (isDragging && dragStart) {
      setDragEnd(hour > dragStart.hour ? hour + 1 : dragStart.hour + 1);
    }
  };

  const handleMouseUp = () => {
    if (isDragging && dragStart && dragEnd !== null) {
      const startHour = Math.min(dragStart.hour, dragEnd - 1);
      const endHour = Math.max(dragStart.hour + 1, dragEnd);
      const hasConflict = checkConflict(
        dragStart.date,
        dragStart.courtId,
        startHour,
        endHour
      );
      if (!hasConflict) {
        onSlotClick(
          dragStart.date,
          dragStart.courtId,
          `${String(startHour).padStart(2, '0')}:00`
        );
      }
    }
    setIsDragging(false);
    setDragStart(null);
    setDragEnd(null);
  };

  const goToPrevWeek = () => setCurrentWeekStart((prev) => subWeeks(prev, 1));
  const goToNextWeek = () => setCurrentWeekStart((prev) => addWeeks(prev, 1));
  const goToToday = () => setCurrentWeekStart(startOfWeek(new Date(), { weekStartsOn: 0 }));

  const isDragSlot = (date: Date, courtId: string, hour: number) => {
    if (!dragStart || dragEnd === null) return false;
    const dateStr = format(date, 'yyyy-MM-dd');
    if (dragStart.date !== dateStr || dragStart.courtId !== courtId) return false;
    const startHour = Math.min(dragStart.hour, dragEnd - 1);
    const endHour = Math.max(dragStart.hour + 1, dragEnd);
    return hour >= startHour && hour < endHour;
  };

  return (
    <div
      className="bg-white rounded-xl border border-gray-200 overflow-hidden animate-fade-in-up opacity-0 stagger-2"
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <button
            onClick={goToPrevWeek}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <ChevronLeft className="w-5 h-5 text-gray-600" />
          </button>
          <span className="text-sm font-medium text-gray-900 min-w-[140px] text-center">
            {weekRange}
          </span>
          <button
            onClick={goToNextWeek}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <ChevronRight className="w-5 h-5 text-gray-600" />
          </button>
        </div>
        <button
          onClick={goToToday}
          className="px-3 py-1.5 text-sm font-medium text-primary-600 bg-primary-50 rounded-lg hover:bg-primary-100 transition-colors"
        >
          今天
        </button>
      </div>

      <div className="flex">
        <div className="w-16 flex-shrink-0 border-r border-gray-200">
          <div className="h-14 border-b border-gray-200" />
          {HOURS.map((hour) => (
            <div
              key={hour}
              className="h-[60px] flex items-start justify-end pr-2 pt-1 text-xs text-gray-500 border-b border-gray-100"
            >
              {String(hour).padStart(2, '0')}:00
            </div>
          ))}
        </div>

        <div ref={scrollRef} className="flex-1 overflow-x-auto">
          <div className="flex min-w-max">
            {availableCourts.map((court) => (
              <div key={court.id} className="w-40 flex-shrink-0 border-r border-gray-200 last:border-r-0">
                <div className="h-14 border-b border-gray-200 flex items-center justify-center px-2">
                  <span className="text-sm font-medium text-gray-900 text-center truncate w-full">
                    {court.name}
                  </span>
                </div>
                {weekDays.map((date) => (
                  <div
                    key={date.toISOString() + court.id}
                    className={cn(
                      'border-b border-gray-100',
                      isSameDay(date, new Date()) && 'bg-primary-50/30'
                    )}
                  >
                    {weekDays.indexOf(date) === 0 && (
                      <div className="h-8 flex items-center justify-center border-b border-gray-100 bg-gray-50">
                        <span
                          className={cn(
                            'text-xs font-medium',
                            isToday(date) ? 'text-primary-600' : 'text-gray-600'
                          )}
                        >
                          {format(date, 'M/d')}
                        </span>
                      </div>
                    )}
                    <div className="relative" style={{ height: `${HOURS.length * 60}px` }}>
                      {HOURS.map((hour) => (
                        <div
                          key={hour}
                          className={cn(
                            'absolute left-0 right-0 h-[60px] border-b border-gray-100/50 cursor-pointer transition-colors',
                            isDragSlot(date, court.id, hour)
                              ? 'bg-primary-200/50'
                              : 'hover:bg-gray-50'
                          )}
                          style={{ top: `${(hour - 8) * 60}px` }}
                          onMouseDown={(e) => handleMouseDown(e, date, court.id, hour)}
                          onMouseEnter={() => handleMouseEnter(hour)}
                        />
                      ))}

                      {getBookingsForSlot(date, court.id).map((booking) => {
                        const style = getBookingStyle(booking);
                        const hasConflict = bookings.some(
                          (b) =>
                            b.id !== booking.id &&
                            b.bookingDate === booking.bookingDate &&
                            b.courtId === booking.courtId &&
                            b.status !== 'cancelled' &&
                            parseInt(b.startTime.split(':')[0], 10) < parseInt(booking.endTime.split(':')[0], 10) &&
                            parseInt(b.endTime.split(':')[0], 10) > parseInt(booking.startTime.split(':')[0], 10)
                        );
                        return (
                          <div
                            key={booking.id}
                            className={cn(
                              'absolute left-1 right-1 rounded-lg p-1.5 text-white text-xs cursor-pointer transition-all overflow-hidden',
                              hasConflict
                                ? 'bg-red-500 hover:bg-red-600'
                                : BOOKING_TYPE_COLORS[booking.bookingType] || BOOKING_TYPE_COLORS.single
                            )}
                            style={style}
                            onClick={() => onBookingClick(booking)}
                          >
                            <div className="font-medium truncate">
                              {booking.startTime}-{booking.endTime}
                            </div>
                            {booking.playerNames && booking.playerNames[0] && (
                              <div className="text-white/80 truncate">
                                {booking.playerNames[0]}
                              </div>
                            )}
                            <div className="text-white/80">
                              ¥{booking.finalAmount}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center gap-6 p-4 border-t border-gray-200 bg-gray-50">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded bg-green-500" />
          <span className="text-xs text-gray-600">周期订场</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded bg-blue-500" />
          <span className="text-xs text-gray-600">散客订场</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded bg-orange-500" />
          <span className="text-xs text-gray-600">拼场订场</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded bg-red-500" />
          <span className="text-xs text-gray-600">冲突订场</span>
        </div>
      </div>
    </div>
  );
}

export default WeekView;
