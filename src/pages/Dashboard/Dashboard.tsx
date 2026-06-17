import { Calendar, DollarSign, Users, Tag } from 'lucide-react';
import { useBookingStore } from '@/store/bookingStore';
import { useCourtStore } from '@/store/courtStore';
import { useBillStore } from '@/store/billStore';
import { formatDate } from '@/utils/dateUtils';
import type { Booking } from '@/mock/bookings';
import type { Court } from '@/mock/courts';
import type { Bill } from '@/mock/bills';
import {
  StatCard,
  CalendarHeatmap,
  QuickActions,
  RecentBookings,
  PendingBills,
} from './components';

export default function Dashboard() {
  const { bookings } = useBookingStore();
  const { courts } = useCourtStore();
  const { bills } = useBillStore();

  const today = formatDate(new Date(), 'yyyy-MM-dd');
  const todayBookings = bookings.filter(
    (b) => b.bookingDate === today && b.status !== 'cancelled'
  );
  const todayRevenue = todayBookings.reduce((sum, b) => sum + b.finalAmount, 0);
  const totalDiscount = bookings.reduce((sum, b) => sum + (b.discountAmount || 0), 0);

  const totalCourts = courts.length;
  const usageRate = totalCourts > 0 ? Math.round((todayBookings.length / (totalCourts * 14)) * 100) : 0;

  const bookingsData = bookings as Booking[];
  const courtsData = courts as Court[];
  const billsData = bills as Bill[];

  return (
    <div className="space-y-6 p-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">仪表盘</h1>
          <p className="text-gray-500 mt-1">
            {formatDate(new Date(), 'yyyy年MM月dd日 EEEE')}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="今日订场数"
          value={todayBookings.length}
          icon={Calendar}
          color="bg-primary-500"
          delay="stagger-1"
        />
        <StatCard
          title="今日营收"
          value={todayRevenue}
          icon={DollarSign}
          prefix="¥"
          color="bg-green-500"
          delay="stagger-2"
        />
        <StatCard
          title="球场使用率"
          value={usageRate}
          icon={Users}
          prefix=""
          color="bg-blue-500"
          delay="stagger-3"
        />
        <StatCard
          title="优惠金额"
          value={totalDiscount}
          icon={Tag}
          prefix="¥"
          color="bg-orange-500"
          delay="stagger-4"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <CalendarHeatmap bookings={bookingsData} />
          <RecentBookings bookings={bookingsData} courts={courtsData} />
        </div>
        <div className="space-y-6">
          <PendingBills bills={billsData} />
          <QuickActions onQuickBooking={() => {}} />
        </div>
      </div>
    </div>
  );
}
