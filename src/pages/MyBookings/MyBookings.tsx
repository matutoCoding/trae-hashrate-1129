import { useState, useMemo } from 'react';
import { Calendar, MapPin, Clock, Users, DollarSign, Eye, X, CreditCard, FileText, ChevronRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Empty } from '@/components/ui/Empty';
import { Badge } from '@/components/ui/Badge';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useBookingStore } from '@/store';
import { useCourtStore } from '@/store';
import { useMatchingStore } from '@/store';
import { useBillStore } from '@/store';
import { useUserStore } from '@/store';
import { bookingService } from '@/services';
import { matchingService } from '@/services';
import { billService } from '@/services';
import { formatDate } from '@/utils/dateUtils';
import { formatCurrency } from '@/utils/numberUtils';
import { cn } from '@/lib/utils';
import type { Booking } from '@/mock/bookings';
import type { Matching } from '@/mock/matching';
import type { Bill } from '@/mock/bills';
import MatchingDetail from '../Matching/MatchingDetail';

type TabType = 'bookings' | 'matchings' | 'bills';

const tabs = [
  { id: 'bookings' as TabType, label: '我的订场', icon: Calendar },
  { id: 'matchings' as TabType, label: '拼场参与', icon: Users },
  { id: 'bills' as TabType, label: '我的账单', icon: FileText },
];

export default function MyBookings() {
  const { bookings } = useBookingStore();
  const { courts } = useCourtStore();
  const { matchings } = useMatchingStore();
  const { bills } = useBillStore();
  const { currentUser } = useUserStore();

  const [activeTab, setActiveTab] = useState<TabType>('bookings');
  const [showMatchingDetail, setShowMatchingDetail] = useState(false);
  const [selectedMatching, setSelectedMatching] = useState<Matching | undefined>();

  const userId = currentUser?.id || '';

  const myBookings = useMemo(() => {
    if (!userId) return [];
    return bookingService.getBookingsByUser(userId).sort(
      (a, b) => new Date(b.bookingDate).getTime() - new Date(a.bookingDate).getTime()
    );
  }, [bookings, userId]);

  const myMatchings = useMemo(() => {
    if (!userId) return { initiated: [], joined: [] };
    return matchingService.getMyMatchings(userId);
  }, [matchings, userId]);

  const myBills = useMemo(() => {
    if (!userId) return [];
    return billService.getBillsByUser(userId).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [bills, userId]);

  const handleViewBookingDetail = (booking: Booking) => {
    console.log('查看订场详情:', booking);
  };

  const handleCancelBooking = (booking: Booking) => {
    if (!window.confirm('确定要取消此订场吗？')) return;
    try {
      bookingService.cancelBooking(booking.id);
      alert('取消成功');
    } catch (error) {
      alert(error instanceof Error ? error.message : '取消失败');
    }
  };

  const handleViewMatchingDetail = (matching: Matching) => {
    setSelectedMatching(matching);
    setShowMatchingDetail(true);
  };

  const handleLeaveMatching = (matching: Matching) => {
    if (!window.confirm('确定要退出此拼场吗？')) return;
    try {
      if (!userId) return;
      matchingService.leaveMatching(matching.id, userId);
      alert('退出成功');
    } catch (error) {
      alert(error instanceof Error ? error.message : '退出失败');
    }
  };

  const handleCancelMatching = (matching: Matching) => {
    if (!window.confirm('确定要取消此拼场吗？取消后将通知所有已报名的球友。')) return;
    try {
      matchingService.cancelMatching(matching.id);
      alert('取消成功');
    } catch (error) {
      alert(error instanceof Error ? error.message : '取消失败');
    }
  };

  const handlePayBill = (bill: Bill) => {
    if (!window.confirm(`确定要支付账单 ${bill.billNo}，金额 ${formatCurrency(bill.finalAmount)} 吗？`)) return;
    try {
      billService.processPayment(bill.id, bill.finalAmount, 'wechat');
      alert('支付成功');
    } catch (error) {
      alert(error instanceof Error ? error.message : '支付失败');
    }
  };

  const handleViewBillDetail = (bill: Bill) => {
    console.log('查看账单详情:', bill);
  };

  const getCourtName = (courtId: string) => {
    return courts.find((c) => c.id === courtId)?.name || '未知球场';
  };

  const getMatchingTypeLabel = (isInitiator: boolean) => {
    return isInitiator ? '我发起的' : '我参与的';
  };

  const avatarColors = [
    'bg-primary-500',
    'bg-blue-500',
    'bg-green-500',
    'bg-orange-500',
    'bg-purple-500',
    'bg-pink-500',
  ];

  return (
    <div className="animate-fade-in-up">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">我的订场</h1>
        <p className="text-gray-500 mt-1">查看和管理您的订场、拼场和账单</p>
      </div>

      <Card className="mb-6">
        <CardContent className="p-0">
          <div className="flex border-b border-gray-100">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'flex-1 flex items-center justify-center gap-2 px-4 py-4 text-sm font-medium transition-colors relative',
                    isActive
                      ? 'text-primary-600'
                      : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                  {isActive && (
                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-500" />
                  )}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {activeTab === 'bookings' && (
        <div className="space-y-4">
          {myBookings.length === 0 ? (
            <Card>
              <CardContent className="py-12">
                <Empty
                  icon={<Calendar className="w-16 h-16 text-gray-300" />}
                  title="暂无订场记录"
                  description="您还没有订场记录，快去预订场地吧"
                />
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {myBookings.map((booking, index) => {
                const court = courts.find((c) => c.id === booking.courtId);
                const canEdit = booking.status === 'pending' || booking.status === 'confirmed';
                const canCancel = booking.status === 'pending' || booking.status === 'confirmed';
                
                return (
                  <Card
                    key={booking.id}
                    className="overflow-hidden animate-fade-in-up card-hover"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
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
                                包月订场
                              </span>
                            )}
                          </div>
                          <StatusBadge status={booking.status} type="booking" />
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

                      {booking.playerNames && booking.playerNames.length > 0 && (
                        <div className="px-4 py-3 border-b border-gray-100">
                          <div className="flex items-center gap-2">
                            <Users className="w-4 h-4 text-gray-400" />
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
                          {canEdit && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleViewBookingDetail(booking)}
                              className="gap-1"
                            >
                              <Eye className="w-4 h-4" />
                              详情
                            </Button>
                          )}
                          {canCancel && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleCancelBooking(booking)}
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
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'matchings' && (
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">我发起的拼场</h3>
            {myMatchings.initiated.length === 0 ? (
              <Card>
                <CardContent className="py-8">
                  <Empty
                    icon={<Users className="w-12 h-12 text-gray-300" />}
                    title="暂无发起的拼场"
                    description="您还没有发起过拼场，去拼场广场发布一个吧"
                  />
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {myMatchings.initiated.map((matching, index) => (
                  <Card
                    key={matching.id}
                    className="overflow-hidden animate-fade-in-up card-hover"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <CardContent className="p-0">
                      <div className="p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-600 font-semibold">
                              {matching.initiatorName.charAt(0)}
                            </div>
                            <div>
                              <div className="font-medium text-gray-900">{matching.title}</div>
                              <div className="text-xs text-gray-500">
                                {getMatchingTypeLabel(true)}
                              </div>
                            </div>
                          </div>
                          <StatusBadge status={matching.status} type="matching" />
                        </div>

                        <div className="space-y-2 mb-3 text-sm">
                          <div className="flex items-center gap-2 text-gray-600">
                            <Calendar className="w-4 h-4 text-gray-400" />
                            <span>{matching.matchDate}</span>
                            <span className="text-gray-400">·</span>
                            <span>
                              {matching.startTime} - {matching.endTime}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-gray-600">
                            <MapPin className="w-4 h-4 text-gray-400" />
                            <span>{matching.courtName}</span>
                          </div>
                        </div>

                        <div className="mb-3">
                          <div className="flex items-center justify-between mb-1 text-sm">
                            <span className="text-gray-600">
                              <Users className="w-4 h-4 inline mr-1" />
                              人数进度
                            </span>
                            <span className="font-medium text-gray-900">
                              {matching.currentPlayers}/{matching.maxPlayers}人
                            </span>
                          </div>
                          <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-primary-500 rounded-full transition-all duration-300"
                              style={{ width: `${(matching.currentPlayers / matching.maxPlayers) * 100}%` }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            className="flex-1"
                            onClick={() => handleViewMatchingDetail(matching)}
                          >
                            <Eye className="w-4 h-4" />
                            查看详情
                          </Button>
                          {(matching.status === 'recruiting' || matching.status === 'full') && (
                            <Button
                              variant="danger"
                              size="sm"
                              className="flex-1"
                              onClick={() => handleCancelMatching(matching)}
                            >
                              <X className="w-4 h-4" />
                              取消拼场
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">我参与的拼场</h3>
            {myMatchings.joined.length === 0 ? (
              <Card>
                <CardContent className="py-8">
                  <Empty
                    icon={<Users className="w-12 h-12 text-gray-300" />}
                    title="暂无参与的拼场"
                    description="您还没有参与任何拼场，去拼场广场看看吧"
                  />
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {myMatchings.joined.map((matching, index) => (
                  <Card
                    key={matching.id}
                    className="overflow-hidden animate-fade-in-up card-hover"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <CardContent className="p-0">
                      <div className="p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-semibold">
                              {matching.initiatorName.charAt(0)}
                            </div>
                            <div>
                              <div className="font-medium text-gray-900">{matching.title}</div>
                              <div className="text-xs text-gray-500">
                                发起人：{matching.initiatorName}
                              </div>
                            </div>
                          </div>
                          <StatusBadge status={matching.status} type="matching" />
                        </div>

                        <div className="space-y-2 mb-3 text-sm">
                          <div className="flex items-center gap-2 text-gray-600">
                            <Calendar className="w-4 h-4 text-gray-400" />
                            <span>{matching.matchDate}</span>
                            <span className="text-gray-400">·</span>
                            <span>
                              {matching.startTime} - {matching.endTime}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-gray-600">
                            <MapPin className="w-4 h-4 text-gray-400" />
                            <span>{matching.courtName}</span>
                          </div>
                        </div>

                        <div className="mb-3">
                          <div className="flex items-center justify-between mb-1 text-sm">
                            <span className="text-gray-600">
                              <Users className="w-4 h-4 inline mr-1" />
                              人数进度
                            </span>
                            <span className="font-medium text-gray-900">
                              {matching.currentPlayers}/{matching.maxPlayers}人
                            </span>
                          </div>
                          <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-primary-500 rounded-full transition-all duration-300"
                              style={{ width: `${(matching.currentPlayers / matching.maxPlayers) * 100}%` }}
                            />
                          </div>
                        </div>

                        <div className="mb-3">
                          <div className="text-xs text-gray-500 mb-1">已报名成员</div>
                          <div className="flex -space-x-2">
                            {matching.players.slice(0, 5).map((player, i) => (
                              <div
                                key={player.userId}
                                className={cn(
                                  'w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-medium ring-2 ring-white',
                                  avatarColors[i % avatarColors.length]
                                )}
                                title={player.realName}
                              >
                                {player.realName.charAt(0)}
                              </div>
                            ))}
                            {matching.players.length > 5 && (
                              <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-xs font-medium text-gray-600 ring-2 ring-white">
                                +{matching.players.length - 5}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            className="flex-1"
                            onClick={() => handleViewMatchingDetail(matching)}
                          >
                            <Eye className="w-4 h-4" />
                            查看详情
                          </Button>
                          {matching.status === 'recruiting' && (
                            <Button
                              variant="secondary"
                              size="sm"
                              className="flex-1 text-red-600 hover:text-red-700 hover:bg-red-50"
                              onClick={() => handleLeaveMatching(matching)}
                            >
                              <X className="w-4 h-4" />
                              取消报名
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'bills' && (
        <div className="space-y-4">
          {myBills.length === 0 ? (
            <Card>
              <CardContent className="py-12">
                <Empty
                  icon={<FileText className="w-16 h-16 text-gray-300" />}
                  title="暂无账单记录"
                  description="您还没有账单记录"
                />
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {myBills.map((bill, index) => (
                <Card
                  key={bill.id}
                  className="animate-fade-in-up card-hover"
                  style={{ animationDelay: `${index * 30}ms` }}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="font-medium text-gray-900">{bill.title}</div>
                        <div className="text-xs text-gray-500 font-mono">
                          账单号：{bill.billNo}
                        </div>
                      </div>
                      <StatusBadge status={bill.status} type="bill" />
                    </div>

                    <div className="space-y-2 mb-3 text-sm">
                      <div className="flex items-center gap-2 text-gray-600">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        <span>{formatDate(bill.createdAt, 'yyyy-MM-dd HH:mm')}</span>
                      </div>
                      {bill.description && (
                        <div className="text-gray-600 line-clamp-1">
                          {bill.description}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                      <div className="flex items-baseline gap-2">
                        {bill.originalAmount > bill.finalAmount && (
                          <span className="text-sm text-gray-400 line-through">
                            {formatCurrency(bill.originalAmount)}
                          </span>
                        )}
                        <span className="text-xl font-bold text-primary-600">
                          {formatCurrency(bill.finalAmount)}
                        </span>
                        {bill.discountAmount && bill.discountAmount > 0 && (
                          <Badge variant="success" className="text-xs">
                            已优惠 {formatCurrency(bill.discountAmount)}
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewBillDetail(bill)}
                        >
                          <Eye className="w-4 h-4" />
                          详情
                        </Button>
                        {(bill.status === 'pending' || bill.status === 'overdue') && (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => handlePayBill(bill)}
                          >
                            <CreditCard className="w-4 h-4" />
                            去支付
                          </Button>
                        )}
                        <ChevronRight className="w-4 h-4 text-gray-400" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      <MatchingDetail
        isOpen={showMatchingDetail}
        onClose={() => setShowMatchingDetail(false)}
        matching={selectedMatching}
      />
    </div>
  );
}
