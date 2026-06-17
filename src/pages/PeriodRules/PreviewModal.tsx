import { useMemo } from 'react';
import { Calendar, AlertCircle, CheckCircle2, MapPin, Clock } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useCourtStore } from '@/store';
import { useUserStore } from '@/store';
import { periodService } from '@/services';
import { formatDate, getDayOfWeekName } from '@/utils/dateUtils';
import { cn } from '@/lib/utils';
import type { BookingRule } from '@/mock/rules';

interface PreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  rule?: BookingRule;
  participantIds?: string[];
}

interface PreviewItem {
  date: string;
  courtId: string;
  startTime: string;
  endTime: string;
  price: number;
  isAvailable: boolean;
}

export default function PreviewModal({ isOpen, onClose, rule, participantIds }: PreviewModalProps) {
  const { courts } = useCourtStore();
  const { users } = useUserStore();

  const resolvedParticipantIds = participantIds || rule?.participantIds || [];

  const previewData = useMemo((): PreviewItem[] => {
    if (!rule) return [];

    try {
      const preview = periodService.previewGeneratedBookings({
        courtId: rule.courtId,
        cycleType: rule.cycleType || 'weekly',
        daysOfWeek: rule.daysOfWeek,
        startTime: rule.startTime,
        endTime: rule.endTime,
        duration: rule.duration,
        price: rule.price,
        discountPrice: rule.discountPrice,
        startDate: rule.startDate,
        maxWeeks: rule.maxWeeks,
        endDate: rule.endDate,
        participantIds: resolvedParticipantIds,
      });
      return preview;
    } catch {
      return [];
    }
  }, [rule, resolvedParticipantIds]);

  const groupedByWeek = useMemo(() => {
    const groups: Record<string, PreviewItem[]> = {};

    previewData.forEach((item) => {
      const date = new Date(item.date);
      const weekStart = new Date(date);
      weekStart.setDate(date.getDate() - date.getDay());
      const weekKey = formatDate(weekStart, 'yyyy-MM-dd');

      if (!groups[weekKey]) {
        groups[weekKey] = [];
      }
      groups[weekKey].push(item);
    });

    return groups;
  }, [previewData]);

  const conflictCount = previewData.filter((p) => !p.isAvailable).length;
  const availableCount = previewData.filter((p) => p.isAvailable).length;

  const getCourtName = (courtId: string) => {
    return courts.find((c) => c.id === courtId)?.name || '未知球场';
  };

  const getParticipantNames = () => {
    return resolvedParticipantIds
      .map((id) => users.find((u) => u.id === id)?.realName)
      .filter(Boolean)
      .join('、');
  };

  const handleGenerate = () => {
    if (!rule || rule.id === 'preview') {
      alert('请先保存规则后再生成订场');
      return;
    }
    try {
      periodService.generateBookingsForRule(rule.id, resolvedParticipantIds);
      alert('成功生成 ' + availableCount + ' 个订场');
      onClose();
    } catch (error) {
      console.error('生成订场失败:', error);
      alert('生成订场失败');
    }
  };

  if (!rule) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="订场预览"
      size="xl"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            关闭
          </Button>
          {conflictCount === 0 && rule.id !== 'preview' && (
            <Button onClick={handleGenerate}>
              确认生成 ({availableCount}个订场)
            </Button>
          )}
        </>
      }
    >
      <div className="animate-fade-in">
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">{rule.name}</h3>
          <div className="flex flex-wrap gap-4 text-sm text-gray-600">
            <div className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-gray-400" />
              <span>
                {rule.daysOfWeek.map((d) => getDayOfWeekName(d)).join('、')} {rule.startTime}-{rule.endTime}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-gray-400" />
              <span>{getCourtName(rule.courtId)}</span>
            </div>
          </div>
          {resolvedParticipantIds.length > 0 && (
            <div className="mt-2 text-sm text-gray-600">
              <span className="text-gray-500">参与人：</span>
              {getParticipantNames()}
            </div>
          )}
        </div>

        <div className="flex items-center gap-4 mb-4 pb-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-green-500" />
            <span className="text-sm text-gray-600">
              可预订：<span className="font-medium text-green-600">{availableCount}</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-500" />
            <span className="text-sm text-gray-600">
              冲突：<span className="font-medium text-red-600">{conflictCount}</span>
            </span>
          </div>
          <Badge variant="info">
            共 {previewData.length} 个订场
          </Badge>
        </div>

        <div className="max-h-96 overflow-y-auto space-y-6 pr-2">
          {Object.entries(groupedByWeek).map(([weekStart, items], weekIndex) => (
            <div key={weekStart} className="animate-fade-in-up">
              <div className="flex items-center gap-2 mb-3">
                <Calendar className="w-4 h-4 text-primary-500" />
                <span className="text-sm font-medium text-gray-700">
                  第 {weekIndex + 1} 周
                  <span className="text-gray-400 font-normal ml-2">
                    ({formatDate(weekStart, 'MM月dd日')} 开始)
                  </span>
                </span>
              </div>
              <div className="space-y-2 ml-6">
                {items.map((item, index) => (
                  <div
                    key={item.date + '-' + index}
                    className={cn(
                      'flex items-center justify-between p-3 rounded-lg border transition-all duration-200',
                      item.isAvailable
                        ? 'bg-green-50 border-green-200'
                        : 'bg-red-50 border-red-200'
                    )}
                  >
                    <div className="flex items-center gap-4">
                      {item.isAvailable ? (
                        <CheckCircle2 className="w-5 h-5 text-green-500" />
                      ) : (
                        <AlertCircle className="w-5 h-5 text-red-500" />
                      )}
                      <div>
                        <div className="font-medium text-gray-900">
                          {formatDate(item.date, 'yyyy-MM-dd')}
                          <span className="text-gray-500 font-normal ml-2">
                            {getDayOfWeekName(new Date(item.date))}
                          </span>
                        </div>
                        <div className="text-sm text-gray-500">
                          {item.startTime} - {item.endTime} · {getCourtName(item.courtId)}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-gray-900">¥{item.price}</div>
                      {!item.isAvailable && (
                        <div className="text-xs text-red-600">时段冲突</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {previewData.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              暂无预览数据
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
