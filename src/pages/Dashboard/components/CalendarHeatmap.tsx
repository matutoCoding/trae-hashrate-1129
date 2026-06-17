import { Calendar } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { cn } from '@/lib/utils';
import type { Booking } from '@/mock/bookings';

export interface CalendarHeatmapProps {
  bookings: Booking[];
}

export function CalendarHeatmap({ bookings }: CalendarHeatmapProps) {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();

  const getBookingCount = (day: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return bookings.filter((b) => b.bookingDate === dateStr && b.status !== 'cancelled').length;
  };

  const getHeatColor = (count: number) => {
    if (count === 0) return 'bg-gray-100';
    if (count <= 2) return 'bg-green-100';
    if (count <= 4) return 'bg-green-300';
    if (count <= 6) return 'bg-green-500';
    return 'bg-green-700';
  };

  const weekDays = ['日', '一', '二', '三', '四', '五', '六'];

  return (
    <Card className="animate-fade-in-up opacity-0 stagger-4">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-primary-500" />
          本月订场热力图
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-7 gap-1 mb-2">
          {weekDays.map((day) => (
            <div key={day} className="text-center text-xs text-gray-500 py-2">
              {day}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: firstDay }).map((_, i) => (
            <div key={`empty-${i}`} className="aspect-square" />
          ))}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const count = getBookingCount(day);
            const isToday = day === today.getDate();
            return (
              <div
                key={day}
                className={cn(
                  'aspect-square rounded-lg flex items-center justify-center text-xs font-medium transition-all hover:scale-110 cursor-pointer',
                  getHeatColor(count),
                  isToday && 'ring-2 ring-primary-500 ring-offset-1',
                  count > 0 ? 'text-white' : 'text-gray-400'
                )}
                title={`${month + 1}月${day}日: ${count}场`}
              >
                {day}
              </div>
            );
          })}
        </div>
        <div className="flex items-center justify-end gap-2 mt-4 text-xs text-gray-500">
          <span>少</span>
          <div className="flex gap-1">
            <div className="w-4 h-4 rounded bg-gray-100" />
            <div className="w-4 h-4 rounded bg-green-100" />
            <div className="w-4 h-4 rounded bg-green-300" />
            <div className="w-4 h-4 rounded bg-green-500" />
            <div className="w-4 h-4 rounded bg-green-700" />
          </div>
          <span>多</span>
        </div>
      </CardContent>
    </Card>
  );
}

export default CalendarHeatmap;
