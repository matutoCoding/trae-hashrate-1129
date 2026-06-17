import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { useBookingStore } from '@/store/bookingStore';
import type { Booking } from '@/mock/bookings';
import {
  WeekView,
  BookingDetailModal,
  NewBookingModal,
} from './components';

type BookingType = Booking;

export default function Schedule() {
  const { cancelBooking } = useBookingStore();
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [newBookingModalOpen, setNewBookingModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [quickCreateData, setQuickCreateData] = useState<{
    date: string;
    courtId: string;
    startTime: string;
  } | null>(null);

  const handleBookingClick = (booking: Booking) => {
    setSelectedBooking(booking);
    setDetailModalOpen(true);
  };

  const handleSlotClick = (date: string, courtId: string, startTime: string) => {
    setQuickCreateData({ date, courtId, startTime });
    setNewBookingModalOpen(true);
  };

  const handleEditBooking = (booking: Booking) => {
    setDetailModalOpen(false);
    setSelectedBooking(booking);
    setQuickCreateData({
      date: booking.bookingDate,
      courtId: booking.courtId,
      startTime: booking.startTime,
    });
    setNewBookingModalOpen(true);
  };

  const handleCancelBooking = (booking: Booking) => {
    if (window.confirm('确定要取消这个订场吗？')) {
      cancelBooking(booking.id, '用户取消');
      setDetailModalOpen(false);
    }
  };

  const handleNewBookingClose = () => {
    setNewBookingModalOpen(false);
    setQuickCreateData(null);
    setSelectedBooking(null);
  };

  return (
    <div className="space-y-6 p-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">排期日历</h1>
          <p className="text-gray-500 mt-1">拖拽时间段快速创建订场</p>
        </div>
        <Button onClick={() => setNewBookingModalOpen(true)} className="gap-2">
          <Plus className="w-4 h-4" />
          新建订场
        </Button>
      </div>

      <Card className="animate-fade-in-up opacity-0 stagger-1">
        <CardContent className="p-0">
          <WeekView
            onBookingClick={handleBookingClick}
            onSlotClick={handleSlotClick}
          />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <LegendItem
          color="bg-green-500"
          label="周期订场"
          description="每周固定时间"
        />
        <LegendItem
          color="bg-blue-500"
          label="散客订场"
          description="单次预订"
        />
        <LegendItem
          color="bg-orange-500"
          label="拼场订场"
          description="多人拼场"
        />
        <LegendItem
          color="bg-red-500"
          label="冲突订场"
          description="时间重叠"
        />
      </div>

      <BookingDetailModal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        booking={selectedBooking}
        onEdit={handleEditBooking}
        onCancel={handleCancelBooking}
      />

      <NewBookingModal
        isOpen={newBookingModalOpen}
        onClose={handleNewBookingClose}
        initialDate={quickCreateData?.date}
        initialCourtId={quickCreateData?.courtId}
        initialStartTime={quickCreateData?.startTime}
        initialEndTime={
          quickCreateData?.startTime
            ? `${String(parseInt(quickCreateData.startTime.split(':')[0], 10) + 2).padStart(2, '0')}:00`
            : undefined
        }
      />
    </div>
  );
}

function LegendItem({
  color,
  label,
  description,
}: {
  color: string;
  label: string;
  description: string;
}) {
  return (
    <Card className="animate-fade-in-up opacity-0 stagger-2">
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className={`w-4 h-4 rounded ${color}`} />
          <div>
            <p className="font-medium text-gray-900">{label}</p>
            <p className="text-xs text-gray-500">{description}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
