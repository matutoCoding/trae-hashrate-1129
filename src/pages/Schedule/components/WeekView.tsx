import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  addWeeks,
  subWeeks,
  format,
  isToday,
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
const SLOT_HEIGHT = 48;

const BOOKING_TYPE_COLORS: Record<string, string> = {
  weekly: 'bg-emerald-500 hover:bg-emerald-600',
  monthly: 'bg-teal-500 hover:bg-teal-600',
  single: 'bg-blue-500 hover:bg-blue-600',
  periodic: 'bg-emerald-500 hover:bg-emerald-600',
  normal: 'bg-blue-500 hover:bg-blue-600',
  matching: 'bg-orange-500 hover:bg-orange-600',
};

const DAY_NAMES = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

export function WeekView({ onBookingClick, onSlotClick }: WeekViewProps) {
  const { courts } = useCourtStore();
  const { bookings } = useBookingStore();
  const [currentWeekStart, setCurrentWeekStart] = useState<Date>(
    startOfWeek(new Date(), { weekStartsOn: 1 })
  );

  const availableCourts = courts.filter((c) => c.status === 'available');

  const weekDays = useMemo(() => {
    return eachDayOfInterval({
      start: currentWeekStart,
      end: endOfWeek(currentWeekStart, { weekStartsOn: 1 }),
    });
  }, [currentWeekStart]);

  const weekRange = `${format(currentWeekStart, 'M月d日', { locale: zhCN })} - ${format(
    endOfWeek(currentWeekStart, { weekStartsOn: 1 }),
    'M月d日',
    { locale: zhCN }
  )}`;

  const getBookingsForDay = (date: Date): Booking[] => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return bookings.filter(
      (b) => b.bookingDate === dateStr && b.status !== 'cancelled'
    );
  };

  const getBookingStyle = (booking: Booking) => {
    const [startH, startM] = booking.startTime.split(':').map(Number);
    const [endH, endM] = booking.endTime.split(':').map(Number);
    const startSlotOffset = (startH - 8) + (startM || 0) / 60;
    const endSlotOffset = (endH - 8) + (endM || 0) / 60;
    const top = startSlotOffset * SLOT_HEIGHT;
    const height = Math.max((endSlotOffset - startSlotOffset) * SLOT_HEIGHT - 2, 20);
    return { top: `${top}px`, height: `${height}px` };
  };

  const hasConflict = (booking: Booking, allBookings: Booking[]) => {
    return allBookings.some(
      (b) =>
        b.id !== booking.id &&
        b.bookingDate === booking.bookingDate &&
        b.courtId === booking.courtId &&
        b.status !== 'cancelled' &&
        parseInt(b.startTime.split(':')[0], 10) < parseInt(booking.endTime.split(':')[0], 10) &&
        parseInt(b.endTime.split(':')[0], 10) > parseInt(booking.startTime.split(':')[0], 10)
    );
  };

  const handleSlotClick = (date: Date, courtId: string, hour: number) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    onSlotClick(dateStr, courtId, `${String(hour).padStart(2, '0')}:00`);
  };

  const goToPrevWeek = () => setCurrentWeekStart((prev) => subWeeks(prev, 1));
  const goToNextWeek = () => setCurrentWeekStart((prev) => addWeeks(prev, 1));
  const goToToday = () => setCurrentWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }));

  const totalGridHeight = HOURS.length * SLOT_HEIGHT;
  const courtCount = availableCourts.length || 1;
  const dayColWidth = courtCount * 90;

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden animate-fade-in-up opacity-0 stagger-2">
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

      <div className="overflow-x-auto scrollbar-thin">
        <div className="min-w-fit">
          <div className="flex border-b border-gray-200 bg-gray-50/50">
            <div className="w-14 flex-shrink-0 border-r border-gray-200">
              <div className="h-10 flex items-center justify-center text-xs text-gray-400">
                时段
              </div>
              <div className="h-6" />
            </div>
            {weekDays.map((date) => {
              const dayOfWeek = date.getDay();
              const today = isToday(date);
              const dayBookings = getBookingsForDay(date);
              const activeCourtIds = [...new Set(dayBookings.map((b) => b.courtId))];
              const courtsToShow = availableCourts.length > 0 ? availableCourts : [];

              return (
                <div
                  key={date.toISOString()}
                  className={cn(
                    'flex-1 border-r border-gray-200 last:border-r-0',
                    today && 'bg-primary-50/30'
                  )}
                  style={{ minWidth: `${dayColWidth}px` }}
                >
                  <div className={cn(
                    'h-10 flex items-center justify-center border-b border-gray-200',
                    today && 'bg-primary-500 -mx-px'
                  )}>
                    <span className={cn(
                      'text-xs font-medium mr-1',
                      today ? 'text-white/80' : 'text-gray-500'
                    )}>
                      {DAY_NAMES[dayOfWeek]}
                    </span>
                    <span className={cn(
                      'text-sm font-bold',
                      today ? 'text-white' : 'text-gray-900'
                    )}>
                      {format(date, 'M/d')}
                    </span>
                  </div>
                  <div className="h-6 flex border-b border-gray-200/60">
                    {courtsToShow.map((court) => (
                      <div
                        key={court.id}
                        className={cn(
                          'flex-1 flex items-center justify-center text-[10px] border-r border-gray-200/40 last:border-r-0',
                          activeCourtIds.includes(court.id) ? 'text-gray-600 font-medium' : 'text-gray-300'
                        )}
                        style={{ minWidth: '90px' }}
                      >
                        {court.name.replace('号场', '#')}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex">
            <div className="w-14 flex-shrink-0 border-r border-gray-200 relative">
              {HOURS.map((hour) => (
                <div
                  key={hour}
                  className="absolute left-0 right-0 flex items-start justify-end pr-2 pt-1 text-xs text-gray-400"
                  style={{ top: `${(hour - 8) * SLOT_HEIGHT}px`, height: `${SLOT_HEIGHT}px` }}
                >
                  {String(hour).padStart(2, '0')}:00
                </div>
              ))}
            </div>

            {weekDays.map((date) => {
              const today = isToday(date);
              const dayBookings = getBookingsForDay(date);
              const courtsToShow = availableCourts.length > 0 ? availableCourts : [];

              return (
                <div
                  key={date.toISOString()}
                  className={cn(
                    'flex-1 border-r border-gray-200 last:border-r-0 relative',
                    today && 'bg-primary-50/10'
                  )}
                  style={{ minWidth: `${dayColWidth}px` }}
                >
                  <div className="flex" style={{ height: `${totalGridHeight}px` }}>
                    {courtsToShow.map((court, courtIdx) => {
                      const courtBookings = dayBookings.filter((b) => b.courtId === court.id);

                      return (
                        <div
                          key={court.id}
                          className={cn(
                            'flex-1 relative',
                            courtIdx > 0 && 'border-l border-gray-100/60',
                            courtIdx % 2 === 1 && 'bg-gray-50/20'
                          )}
                          style={{ minWidth: '90px' }}
                        >
                          {HOURS.map((hour) => (
                            <div
                              key={hour}
                              className="absolute left-0 right-0 border-b border-gray-100/30 cursor-pointer hover:bg-primary-50/40 transition-colors group"
                              style={{ top: `${(hour - 8) * SLOT_HEIGHT}px`, height: `${SLOT_HEIGHT}px` }}
                              onClick={() => handleSlotClick(date, court.id, hour)}
                            >
                              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                <span className="text-[9px] text-primary-400 font-medium bg-white/90 px-1 rounded shadow-sm">
                                  {format(date, 'M/d')} {court.name.replace('号场', '#')} {String(hour).padStart(2, '0')}:00
                                </span>
                              </div>
                            </div>
                          ))}

                          {courtBookings.map((booking) => {
                            const style = getBookingStyle(booking);
                            const isConflict = hasConflict(booking, dayBookings);

                            return (
                              <div
                                key={booking.id}
                                className={cn(
                                  'absolute left-0.5 right-0.5 rounded px-1 py-0.5 text-white text-[9px] cursor-pointer transition-all overflow-hidden z-[2] shadow-sm',
                                  isConflict
                                    ? 'bg-red-500 hover:bg-red-600'
                                    : BOOKING_TYPE_COLORS[booking.bookingType] || BOOKING_TYPE_COLORS.single
                                )}
                                style={style}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onBookingClick(booking);
                                }}
                              >
                                <div className="font-medium truncate leading-tight">
                                  {booking.startTime}-{booking.endTime}
                                </div>
                                {booking.playerNames && booking.playerNames.length > 0 && (
                                  <div className="text-white/70 truncate leading-tight">
                                    {booking.playerNames[0]}
                                    {booking.playerNames.length > 1 && `+${booking.playerNames.length - 1}`}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center gap-6 p-3 border-t border-gray-200 bg-gray-50">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-emerald-500" />
          <span className="text-xs text-gray-600">周期订场</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-blue-500" />
          <span className="text-xs text-gray-600">散客订场</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-orange-500" />
          <span className="text-xs text-gray-600">拼场订场</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-red-500" />
          <span className="text-xs text-gray-600">冲突订场</span>
        </div>
      </div>
    </div>
  );
}

export default WeekView;
