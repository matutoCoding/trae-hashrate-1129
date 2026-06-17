import { X, Calendar, MapPin, Users, Clock, DollarSign, UserCheck, UserX } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { StatusBadge } from '@/components/common';
import { formatDate } from '@/utils/dateUtils';
import { cn } from '@/lib/utils';
import type { Matching, MatchingLevel } from '@/mock/matching';
import type { User } from '@/mock/users';

const levelLabelMap: Record<MatchingLevel, string> = {
  beginner: '新手',
  intermediate: '中等',
  advanced: '高手',
  any: '不限',
};

interface MatchingDetailProps {
  isOpen: boolean;
  onClose: () => void;
  matching?: Matching;
  onJoin?: (matching: Matching) => void;
  currentUser?: User | null;
}

export default function MatchingDetail({ isOpen, onClose, matching, onJoin, currentUser }: MatchingDetailProps) {
  if (!isOpen || !matching) return null;

  const isJoined = currentUser
    ? matching.players.some((p) => p.userId === currentUser.id)
    : false;
  const isInitiator = currentUser && matching.initiatorId === currentUser.id;
  const canJoin = matching.status === 'recruiting' && !isJoined && !isInitiator;
  const remainingSlots = matching.maxPlayers - matching.currentPlayers;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto animate-fade-in">
        <Card className="border-0 shadow-none">
          <CardHeader className="pb-4 border-b border-gray-100">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl">拼场详情</CardTitle>
              <Button variant="ghost" size="sm" onClick={onClose}>
                <X className="w-5 h-5" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-6 pt-6">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-xl font-bold text-gray-900">{matching.title}</h2>
                <StatusBadge status={matching.status as any} type="matching" />
              </div>
              {matching.description && (
                <p className="text-gray-600">{matching.description}</p>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-3 text-gray-600">
                <Calendar className="w-5 h-5 text-gray-400" />
                <span>{formatDate(matching.matchDate, 'yyyy年MM月dd日 EEEE')}</span>
              </div>
              <div className="flex items-center gap-3 text-gray-600">
                <Clock className="w-5 h-5 text-gray-400" />
                <span>{matching.startTime} - {matching.endTime} ({matching.duration}小时)</span>
              </div>
              <div className="flex items-center gap-3 text-gray-600">
                <MapPin className="w-5 h-5 text-gray-400" />
                <span>{matching.courtName}</span>
              </div>
              <div className="flex items-center gap-3 text-gray-600">
                <Users className="w-5 h-5 text-gray-400" />
                <span>发起人：{matching.initiatorName}</span>
              </div>
              <div className="flex items-center gap-3 text-gray-600">
                <DollarSign className="w-5 h-5 text-gray-400" />
                <span className="text-xl font-bold text-primary-600">¥{matching.pricePerPerson}</span>
                <span className="text-gray-500">/人</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Badge variant="info">{levelLabelMap[matching.level]}</Badge>
              {matching.requireApproval && (
                <Badge variant="warning">需要审核</Badge>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">报名进度</span>
                <span className="font-medium">
                  {matching.currentPlayers}/{matching.maxPlayers}人
                </span>
              </div>
              <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-300',
                    remainingSlots === 0 ? 'bg-orange-500' : 'bg-primary-500'
                  )}
                  style={{ width: `${(matching.currentPlayers / matching.maxPlayers) * 100}%` }}
                />
              </div>
              {remainingSlots > 0 && matching.status === 'recruiting' && (
                <div className="text-sm text-orange-600 mt-1">
                  还缺 {remainingSlots} 人
                </div>
              )}
            </div>

            <div>
              <h3 className="font-medium text-gray-900 mb-3">已报名球友</h3>
              <div className="space-y-2">
                {matching.players.map((player, index) => (
                  <div
                    key={player.userId}
                    className={cn(
                      'flex items-center justify-between p-3 rounded-lg',
                      index === 0 ? 'bg-primary-50' : 'bg-gray-50'
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        'w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium',
                        index === 0 ? 'bg-primary-500 text-white' : 'bg-gray-200 text-gray-600'
                      )}>
                        {player.realName.charAt(0)}
                      </div>
                      <div>
                        <div className="font-medium text-gray-900">{player.realName}</div>
                        {player.level && (
                          <div className="text-xs text-gray-500">{levelLabelMap[player.level]}</div>
                        )}
                      </div>
                    </div>
                    {index === 0 && (
                      <Badge variant="info" className="text-xs">发起人</Badge>
                    )}
                    {currentUser && player.userId === currentUser.id && (
                      <Badge variant="success" className="text-xs">我</Badge>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {matching.remark && (
              <div className="p-3 bg-gray-50 rounded-lg">
                <span className="text-sm text-gray-500">备注</span>
                <p className="text-gray-700 mt-1">{matching.remark}</p>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <Button variant="secondary" className="flex-1" onClick={onClose}>
                关闭
              </Button>
              {isInitiator ? (
                <Button variant="primary" className="flex-1" disabled>
                  <UserCheck className="w-4 h-4 mr-2" />
                  我发起的
                </Button>
              ) : isJoined ? (
                <Button variant="secondary" className="flex-1" disabled>
                  <UserCheck className="w-4 h-4 mr-2" />
                  已报名
                </Button>
              ) : canJoin ? (
                <Button
                  variant="primary"
                  className="flex-1"
                  onClick={() => onJoin && onJoin(matching)}
                >
                  <UserCheck className="w-4 h-4 mr-2" />
                  立即报名
                </Button>
              ) : (
                <Button variant="secondary" className="flex-1" disabled>
                  <UserX className="w-4 h-4 mr-2" />
                  不可报名
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
