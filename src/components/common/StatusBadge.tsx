import { Badge } from '@/components/ui/Badge';
import type { BookingStatus } from '@/mock/bookings';
import type { BillStatus } from '@/mock/bills';
import type { MatchingPostStatus } from '@/types/matching';

export type StatusType = BookingStatus | BillStatus | MatchingPostStatus;

export interface StatusBadgeProps {
  status: StatusType;
  type?: 'booking' | 'bill' | 'matching';
  dot?: boolean;
}

const bookingStatusConfig: Record<BookingStatus, { variant: 'success' | 'warning' | 'danger' | 'info' | 'gray' | 'orange'; label: string }> = {
  pending: { variant: 'warning', label: '待确认' },
  confirmed: { variant: 'success', label: '已确认' },
  cancelled: { variant: 'danger', label: '已取消' },
  completed: { variant: 'info', label: '已完成' },
  no_show: { variant: 'gray', label: '未到场' },
};

const billStatusConfig: Record<BillStatus, { variant: 'success' | 'warning' | 'danger' | 'info' | 'gray' | 'orange'; label: string }> = {
  pending: { variant: 'warning', label: '待支付' },
  paid: { variant: 'success', label: '已支付' },
  refunded: { variant: 'info', label: '已退款' },
  cancelled: { variant: 'danger', label: '已取消' },
  overdue: { variant: 'danger', label: '已逾期' },
};

const matchingStatusConfig: Record<MatchingPostStatus, { variant: 'success' | 'warning' | 'danger' | 'info' | 'gray' | 'orange'; label: string }> = {
  recruiting: { variant: 'info', label: '招募中' },
  full: { variant: 'success', label: '已满员' },
  cancelled: { variant: 'danger', label: '已取消' },
  completed: { variant: 'gray', label: '已完成' },
};

export function StatusBadge({ status, type = 'booking', dot = false }: StatusBadgeProps) {
  let config;

  switch (type) {
    case 'bill':
      config = billStatusConfig[status as BillStatus];
      break;
    case 'matching':
      config = matchingStatusConfig[status as MatchingPostStatus];
      break;
    default:
      config = bookingStatusConfig[status as BookingStatus];
  }

  return (
    <Badge variant={config.variant} dot={dot}>
      {config.label}
    </Badge>
  );
}

export default StatusBadge;
