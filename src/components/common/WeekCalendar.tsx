import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  addWeeks,
  subWeeks,
  format,
  isSameDay,
  isToday,
} from 'date-fns';
import { zhCN } from 'date-fns/locale';

export interface DayBookingCount {
  date: string;
  count: number;
}

export interface WeekCalendarProps {
  selectedDate: Date;
  onDateChange: (date: Date) => void;
  bookingCounts?: DayBookingCount[];
  className?: string;
}

const weekDays = ['日', '一', '二', '三', '四', '五', '六'];

export function WeekCalendar({
  selectedDate,
  onDateChange,
  bookingCounts = [],
  className,
}: WeekCalendarProps) {
  const [currentWeekStart, setCurrentWeekStart] = useState<Date>(
    startOfWeek(new Date(), { weekStartsOn: 0 })
  );

  const days = useMemo(() => {
    return eachDayOfInterval({
      start: currentWeekStart,
      end: endOfWeek(currentWeekStart, { weekStartsOn: 0 }),
    });
  }, [currentWeekStart]);

  const goToPrevWeek = () => {
    setCurrentWeekStart((prev) => subWeeks(prev, 1));
  };

  const goToNextWeek = () => {
    setCurrentWeekStart((prev) => addWeeks(prev, 1));
  };

  const goToToday = () => {
    const today = new Date();
    setCurrentWeekStart(startOfWeek(today, { weekStartsOn: 0 }));
    onDateChange(today);
  };

  const getBookingCount = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return bookingCounts.find((b) => b.date === dateStr)?.count || 0;
  };

  const weekRange = `${format(currentWeekStart, 'M月d日', { locale: zhCN })} - ${format(
    endOfWeek(currentWeekStart, { weekStartsOn: 0 }),
    'M月d日',
    { locale: zhCN }
  )}`;

  return (
    <div className={cn('bg-white rounded-xl border border-gray-200 p-4', className)}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <button
            onClick={goToPrevWeek}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <ChevronLeft className="w-5 h-5 text-gray-600" />
          </button>
          <span className="text-sm font-medium text-gray-900 min-w-[120px] text-center">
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

      <div className="grid grid-cols-7 gap-1">
        {weekDays.map((day) => (
          <div
            key={day}
            className="text-center text-xs font-medium text-gray-500 py-2"
          >
            {day}
          </div>
        ))}

        {days.map((date) => {
          const isSelected = isSameDay(date, selectedDate);
          const isCurrentToday = isToday(date);
          const count = getBookingCount(date);

          return (
            <button
              key={date.toISOString()}
              onClick={() => onDateChange(date)}
              className={cn(
                'relative flex flex-col items-center py-2 rounded-lg transition-all duration-200',
                isSelected && 'bg-primary-500 text-white',
                !isSelected && isCurrentToday && 'bg-primary-50 text-primary-600',
                !isSelected && !isCurrentToday && 'hover:bg-gray-100 text-gray-700'
              )}
            >
              <span
                className={cn(
                  'text-sm font-medium',
                  isSelected && 'text-white',
                  isCurrentToday && !isSelected && 'text-primary-600'
                )}
              >
                {format(date, 'd')}
              </span>
              {count > 0 && (
                <span
                  className={cn(
                    'mt-1 text-xs',
                    isSelected ? 'text-white/80' : 'text-primary-600'
                  )}
                >
                  {count}场
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default WeekCalendar;
