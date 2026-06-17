import { Edit2, Trash2, Calendar } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import type { Court, CourtStatus } from '@/mock/courts';

export interface CourtCardProps {
  court: Court;
  onEdit: (court: Court) => void;
  onDelete: (id: string) => void;
  onViewSchedule: (court: Court) => void;
  bookingCount: number;
}

const timeSlotLabels: Record<string, string> = {
  morning: '早场',
  afternoon: '午场',
  evening: '晚场',
};

const statusConfig: Record<CourtStatus, { variant: 'success' | 'warning' | 'danger' | 'info' | 'gray' | 'orange'; label: string }> = {
  available: { variant: 'success', label: '营业中' },
  maintenance: { variant: 'warning', label: '维护中' },
  closed: { variant: 'danger', label: '已关闭' },
};

export function CourtCard({ court, onEdit, onDelete, onViewSchedule, bookingCount }: CourtCardProps) {
  const status = statusConfig[court.status];

  return (
    <Card className="animate-fade-in-up opacity-0 hover:-translate-y-1 transition-all duration-300">
      <CardContent className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-lg font-semibold text-gray-900">{court.name}</h3>
              <Badge variant={court.type === 'indoor' ? 'info' : 'orange'}>
                {court.type === 'indoor' ? '室内' : '室外'}
              </Badge>
            </div>
            <Badge variant={status.variant} dot>
              {status.label}
            </Badge>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-primary-600 number-font">
              ¥{Math.min(...court.prices.map((p) => p.price))}
              <span className="text-sm font-normal text-gray-500">起</span>
            </p>
            <p className="text-xs text-gray-400">今日 {bookingCount} 场</p>
          </div>
        </div>

        <div className="space-y-2 mb-4">
          <p className="text-sm font-medium text-gray-700">时段价格</p>
          <div className="grid grid-cols-3 gap-2">
            {court.prices.map((price) => (
              <div
                key={price.timeSlot}
                className="bg-gray-50 rounded-lg p-2 text-center"
              >
                <p className="text-xs text-gray-500">{timeSlotLabels[price.timeSlot]}</p>
                <p className="text-sm font-semibold text-gray-900">¥{price.price}</p>
              </div>
            ))}
          </div>
        </div>

        {court.description && (
          <p className="text-sm text-gray-500 mb-4 line-clamp-2">{court.description}</p>
        )}

        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            className="flex-1 gap-1"
            onClick={() => onViewSchedule(court)}
          >
            <Calendar className="w-4 h-4" />
            排期
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="gap-1"
            onClick={() => onEdit(court)}
          >
            <Edit2 className="w-4 h-4" />
            编辑
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-red-600 hover:text-red-700 hover:bg-red-50 gap-1"
            onClick={() => onDelete(court.id)}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default CourtCard;
