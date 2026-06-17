import { MapPin, Calendar, Clock, User, Edit, X } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from './StatusBadge';
import { PromotionTag } from './PromotionTag';
import { cn } from '@/lib/utils';
import type { Booking } from '@/mock/bookings';
import type { Court } from '@/mock/courts';
import type { Promotion } from '@/mock/promotions';

export interface BookingCardProps {
  booking: Booking;
  court?: Court;
  promotions?: Promotion[];
  onEdit?: (booking: Booking) => void;
  onCancel?: (booking: Booking) => void;
  className?: string;
}

export function BookingCard({
  booking,
  court,
  promotions,
  onEdit,
  onCancel,
  className,
}: BookingCardProps) {
  const canEdit = booking.status === 'pending' || booking.status === 'confirmed';
  const canCancel = booking.status === 'pending' || booking.status === 'confirmed';

  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardContent className="p-0">
        <div className="p-4 border-b border-gray-100">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-gray-900">
                {court?.name || '未知球场'}
              </h3>
              {booking.bookingType === 'weekly' && (
                <span className="px-2 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-medium">
                  周期订场
                </span>
              )}
              {booking.bookingType === 'monthly' && (
                <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xs font-medium">
                  拼场
                </span>
              )}
            </div>
            <StatusBadge status={booking.status as any} type="booking" />
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2 text-gray-600">
              <Calendar className="w-4 h-4 text-gray-400" />
              <span>{booking.bookingDate}</span>
            </div>
            <div className="flex items-center gap-2 text-gray-600">
              <Clock className="w-4 h-4 text-gray-400" />
              <span>
                {booking.startTime} - {booking.endTime}
              </span>
            </div>
          </div>
        </div>

        {promotions && promotions.length > 0 && (
          <div className="px-4 py-3 bg-gray-50 border-b border-gray-100">
            <div className="flex flex-wrap gap-2">
              {promotions.map((promo) => (
                <PromotionTag
                  key={promo.id}
                  type={promo.type}
                  value={promo.discountValue}
                />
              ))}
            </div>
          </div>
        )}

        {booking.playerNames && booking.playerNames.length > 0 && (
          <div className="px-4 py-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-gray-400" />
              <span className="text-sm text-gray-600">参与人：</span>
              <div className="flex -space-x-2">
                {booking.playerNames.slice(0, 5).map((name, i) => (
                  <div
                    key={i}
                    className={cn(
                      'w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium text-white',
                      i % 3 === 0 && 'bg-primary-500',
                      i % 3 === 1 && 'bg-blue-500',
                      i % 3 === 2 && 'bg-orange-500',
                      'ring-2 ring-white'
                    )}
                    title={name}
                  >
                    {name.charAt(0)}
                  </div>
                ))}
                {booking.playerNames.length > 5 && (
                  <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center text-xs font-medium text-gray-600 ring-2 ring-white">
                    +{booking.playerNames.length - 5}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-baseline gap-2">
            {booking.price > booking.finalAmount && (
              <span className="text-sm text-gray-400 line-through">
                ¥{booking.price}
              </span>
            )}
            <span className="text-lg font-bold text-primary-600">
              ¥{booking.finalAmount}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {canEdit && onEdit && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onEdit(booking)}
                className="gap-1"
              >
                <Edit className="w-4 h-4" />
                编辑
              </Button>
            )}
            {canCancel && onCancel && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onCancel(booking)}
                className="text-red-600 hover:text-red-700 hover:bg-red-50 gap-1"
              >
                <X className="w-4 h-4" />
                取消
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default BookingCard;
