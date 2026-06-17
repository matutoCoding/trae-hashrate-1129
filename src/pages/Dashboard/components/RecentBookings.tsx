import { Clock, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/common/StatusBadge';
import type { Booking } from '@/mock/bookings';
import type { Court } from '@/mock/courts';

export interface RecentBookingsProps {
  bookings: Booking[];
  courts: Court[];
}

export function RecentBookings({ bookings, courts }: RecentBookingsProps) {
  const recentBookings = [...bookings]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  const getCourtName = (courtId: string) => {
    return courts.find((c) => c.id === courtId)?.name || '未知球场';
  };

  if (recentBookings.length === 0) {
    return (
      <Card className="animate-fade-in-up opacity-0 stagger-5">
        <CardHeader>
          <CardTitle>最近订场</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">暂无订场记录</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="animate-fade-in-up opacity-0 stagger-5">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-primary-500" />
          最近订场
        </CardTitle>
        <Button variant="ghost" size="sm" className="gap-1">
          查看全部 <ChevronRight className="w-4 h-4" />
        </Button>
      </CardHeader>
      <CardContent className="p-0">
        <div className="divide-y divide-gray-100">
          {recentBookings.map((booking, index) => (
            <div
              key={booking.id}
              className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center">
                  <span className="text-primary-600 font-bold text-sm">{index + 1}</span>
                </div>
                <div>
                  <p className="font-medium text-gray-900">{getCourtName(booking.courtId)}</p>
                  <p className="text-sm text-gray-500">
                    {booking.bookingDate} {booking.startTime}-{booking.endTime}
                  </p>
                  {booking.playerNames && booking.playerNames.length > 0 && (
                    <p className="text-xs text-gray-400">
                      {booking.playerNames.slice(0, 3).join('、')}
                      {booking.playerNames.length > 3 && ` 等${booking.playerNames.length}人`}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-lg font-bold text-primary-600 number-font">
                  ¥{booking.finalAmount}
                </span>
                <StatusBadge status={booking.status} type="booking" />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default RecentBookings;
