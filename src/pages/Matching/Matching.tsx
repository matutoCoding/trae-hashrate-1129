import { useState, useMemo } from 'react';
import { Search, Calendar, MapPin, Users, Plus, Eye, UserPlus, Filter, Sparkles } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import { Empty } from '@/components/ui/Empty';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useMatchingStore } from '@/store';
import { useCourtStore } from '@/store';
import { useUserStore } from '@/store';
import { matchingService } from '@/services';
import { formatDate } from '@/utils/dateUtils';
import { cn } from '@/lib/utils';
import type { Matching, MatchingLevel } from '@/mock/matching';
import MatchingDetail from './MatchingDetail';
import MatchingForm from './MatchingForm';

type DateFilter = 'today' | 'tomorrow' | 'week' | 'all';
type PlayerFilter = '1' | '2' | 'any';

const dateOptions = [
  { value: 'today', label: '今天' },
  { value: 'tomorrow', label: '明天' },
  { value: 'week', label: '本周' },
  { value: 'all', label: '全部' },
];

const playerOptions = [
  { value: '1', label: '缺1人' },
  { value: '2', label: '缺2人' },
  { value: 'any', label: '随便' },
];

const levelLabelMap: Record<MatchingLevel, string> = {
  beginner: '新手',
  intermediate: '中等',
  advanced: '高手',
  any: '不限',
};

export default function Matching() {
  const { matchings } = useMatchingStore();
  const { courts } = useCourtStore();
  const { currentUser } = useUserStore();

  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [courtFilter, setCourtFilter] = useState('all');
  const [playerFilter, setPlayerFilter] = useState<PlayerFilter>('any');
  const [searchQuery, setSearchQuery] = useState('');
  const [showDetail, setShowDetail] = useState(false);
  const [selectedMatching, setSelectedMatching] = useState<Matching | undefined>();
  const [showForm, setShowForm] = useState(false);

  const courtOptions = [
    { value: 'all', label: '全部球场' },
    ...courts.map((c) => ({ value: c.id, label: c.name })),
  ];

  const getDateRange = (filter: DateFilter) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const weekEnd = new Date(today);
    weekEnd.setDate(weekEnd.getDate() + 7);

    switch (filter) {
      case 'today':
        return { start: formatDate(today, 'yyyy-MM-dd'), end: formatDate(today, 'yyyy-MM-dd') };
      case 'tomorrow':
        return { start: formatDate(tomorrow, 'yyyy-MM-dd'), end: formatDate(tomorrow, 'yyyy-MM-dd') };
      case 'week':
        return { start: formatDate(today, 'yyyy-MM-dd'), end: formatDate(weekEnd, 'yyyy-MM-dd') };
      default:
        return { start: '', end: '' };
    }
  };

  const filteredMatchings = useMemo(() => {
    let result = [...matchings].filter((m) => m.status !== 'cancelled');

    const { start, end } = getDateRange(dateFilter);
    if (start && end) {
      result = result.filter((m) => m.matchDate >= start && m.matchDate <= end);
    }

    if (courtFilter !== 'all') {
      result = result.filter((m) => m.courtId === courtFilter);
    }

    if (playerFilter !== 'any') {
      const needed = parseInt(playerFilter, 10);
      result = result.filter((m) => m.maxPlayers - m.currentPlayers === needed);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (m) =>
          m.title.toLowerCase().includes(query) ||
          m.description?.toLowerCase().includes(query) ||
          m.courtName.toLowerCase().includes(query) ||
          m.initiatorName.toLowerCase().includes(query)
      );
    }

    result.sort((a, b) => {
      if (a.status === 'recruiting' && b.status !== 'recruiting') return -1;
      if (a.status !== 'recruiting' && b.status === 'recruiting') return 1;
      return new Date(a.matchDate).getTime() - new Date(b.matchDate).getTime();
    });

    return result;
  }, [matchings, dateFilter, courtFilter, playerFilter, searchQuery]);

  const recommendedMatchings = useMemo(() => {
    const joinable = matchings.filter((m) => {
      if (m.status !== 'recruiting') return false;
      if (m.currentPlayers >= m.maxPlayers) return false;
      if (currentUser && m.players.some((p) => p.userId === currentUser.id)) return false;
      return true;
    });

    if (currentUser?.level) {
      const sameLevel = joinable
        .filter((m) => m.level !== 'any' && m.level === currentUser.level)
        .sort((a, b) => {
          const slotsA = a.maxPlayers - a.currentPlayers;
          const slotsB = b.maxPlayers - b.currentPlayers;
          if (slotsB !== slotsA) return slotsB - slotsA;
          return a.matchDate.localeCompare(b.matchDate);
        });
      const others = joinable
        .filter((m) => m.level === 'any' || m.level !== currentUser.level)
        .sort((a, b) => {
          const slotsA = a.maxPlayers - a.currentPlayers;
          const slotsB = b.maxPlayers - b.currentPlayers;
          if (slotsB !== slotsA) return slotsB - slotsA;
          return a.matchDate.localeCompare(b.matchDate);
        });
      return [...sameLevel, ...others].slice(0, 4);
    }

    const sorted = [...joinable].sort((a, b) => {
      const dateDiff = a.matchDate.localeCompare(b.matchDate);
      if (dateDiff !== 0) return dateDiff;
      return (b.maxPlayers - b.currentPlayers) - (a.maxPlayers - a.currentPlayers);
    });
    return sorted.slice(0, 4);
  }, [matchings, currentUser]);

  const handleViewDetail = (matching: Matching) => {
    setSelectedMatching(matching);
    setShowDetail(true);
  };

  const handleJoin = async (matching: Matching) => {
    if (!currentUser) {
      alert('请先登录');
      return;
    }
    try {
      matchingService.joinMatching(matching.id, currentUser.id, currentUser.realName);
      alert('报名成功');
      setShowDetail(false);
    } catch (error) {
      alert(error instanceof Error ? error.message : '报名失败');
    }
  };

  const handleCreateSuccess = () => {
    setShowForm(false);
    alert('发布成功');
  };

  const getMatchTags = (matching: Matching) => {
    const tags: { type: 'level'; label: string }[] = [];
    if (currentUser?.level && matching.level !== 'any' && currentUser.level === matching.level) {
      tags.push({ type: 'level', label: '同水平' });
    }
    return tags;
  };

  const getTagColor = (type: string) => {
    switch (type) {
      case 'friend':
        return 'bg-pink-100 text-pink-700';
      case 'level':
        return 'bg-green-100 text-green-700';
      case 'group':
        return 'bg-purple-100 text-purple-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="animate-fade-in-up">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">拼场广场</h1>
        <p className="text-gray-500 mt-1">找到志同道合的球友，一起打球</p>
      </div>

      <Card className="mb-6">
        <CardContent className="py-4">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-gray-400" />
                <span className="text-sm text-gray-500">筛选：</span>
              </div>
              {dateOptions.map((opt) => (
                <Button
                  key={opt.value}
                  variant={dateFilter === opt.value ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => setDateFilter(opt.value as DateFilter)}
                  className="px-3"
                >
                  {opt.label}
                </Button>
              ))}
            </div>

            <div className="flex-1 flex flex-col sm:flex-row gap-4">
              <Select
                value={courtFilter}
                onChange={(value) => setCourtFilter(value as string)}
                options={courtOptions}
                className="w-full sm:w-40"
              />
              <Select
                value={playerFilter}
                onChange={(value) => setPlayerFilter(value as PlayerFilter)}
                options={playerOptions}
                className="w-full sm:w-32"
              />
              <div className="flex-1 flex gap-2">
                <Input
                  placeholder="搜索拼场、球场、球友"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  prefixIcon={<Search className="w-4 h-4" />}
                />
                <Button variant="primary" onClick={() => setShowForm(true)}>
                  <Plus className="w-4 h-4" />
                  发布拼场
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {recommendedMatchings.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-5 h-5 text-primary-500" />
            <h2 className="text-lg font-bold text-gray-900">为你推荐</h2>
            <span className="text-sm text-gray-500">
              {currentUser?.level ? '根据你的水平优先推荐' : '按时间和空位推荐'}
            </span>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
            {recommendedMatchings.map((matching) => {
              const tags = getMatchTags(matching);
              const remainingSlots = matching.maxPlayers - matching.currentPlayers;
              return (
                <Card
                  key={matching.id}
                  className="flex-shrink-0 w-64 cursor-pointer card-hover"
                  onClick={() => handleViewDetail(matching)}
                >
                  <CardContent className="p-3">
                    <h4 className="font-semibold text-gray-900 text-sm line-clamp-1 mb-2">{matching.title}</h4>
                    <div className="space-y-1 text-xs text-gray-600 mb-2">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-gray-400" />
                        <span>{matching.matchDate}</span>
                        <span className="text-gray-400">·</span>
                        <span>{matching.startTime}-{matching.endTime}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-gray-400" />
                        <span>{matching.courtName}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        <Badge variant="info" className="text-xs">
                          {levelLabelMap[matching.level]}
                        </Badge>
                        {tags.map((tag, i) => (
                          <span
                            key={i}
                            className={cn('px-1.5 py-0.5 rounded-full text-xs font-medium', getTagColor(tag.type))}
                          >
                            {tag.label}
                          </span>
                        ))}
                      </div>
                      <span className="text-xs text-orange-600 font-medium">余{remainingSlots}位</span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {filteredMatchings.length === 0 ? (
        <Card>
          <CardContent className="py-12">
            <Empty
              icon={<Users className="w-16 h-16 text-gray-300" />}
              title="暂无拼场"
              description="根据筛选条件未找到拼场，换个条件试试或发布一个拼场吧"
            />
            <div className="flex justify-center mt-4">
              <Button variant="primary" onClick={() => setShowForm(true)}>
                <Plus className="w-4 h-4" />
                发布拼场
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredMatchings.map((matching, index) => {
            const tags = getMatchTags(matching);
            const remainingSlots = matching.maxPlayers - matching.currentPlayers;
            const isJoined = currentUser
              ? matching.players.some((p) => p.userId === currentUser.id)
              : false;

            return (
              <Card
                key={matching.id}
                className={cn(
                  'overflow-hidden animate-fade-in-up card-hover',
                  matching.status === 'recruiting' && 'border-l-4 border-l-primary-500'
                )}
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
                          <div className="font-medium text-gray-900">{matching.initiatorName}</div>
                          <div className="text-xs text-gray-500">发起人</div>
                        </div>
                      </div>
                      <StatusBadge status={matching.status} type="matching" />
                    </div>

                    <h3 className="font-semibold text-gray-900 mb-2 line-clamp-1">{matching.title}</h3>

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
                      {remainingSlots > 0 && matching.status === 'recruiting' && (
                        <div className="text-xs text-orange-600 mt-1">
                          还缺 {remainingSlots} 人
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-baseline gap-1">
                        <span className="text-lg font-bold text-primary-600">¥{matching.pricePerPerson}</span>
                        <span className="text-sm text-gray-500">/人</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Badge variant="info" className="text-xs">
                          {levelLabelMap[matching.level]}
                        </Badge>
                        {tags.map((tag, i) => (
                          <span
                            key={i}
                            className={cn('px-2 py-0.5 rounded-full text-xs font-medium', getTagColor(tag.type))}
                          >
                            {tag.label}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        className="flex-1"
                        onClick={() => handleViewDetail(matching)}
                      >
                        <Eye className="w-4 h-4" />
                        查看详情
                      </Button>
                      {matching.status === 'recruiting' && !isJoined && (
                        <Button
                          variant="primary"
                          size="sm"
                          className="flex-1"
                          onClick={() => handleJoin(matching)}
                        >
                          <UserPlus className="w-4 h-4" />
                          报名
                        </Button>
                      )}
                      {isJoined && (
                        <Button variant="secondary" size="sm" className="flex-1" disabled>
                          已报名
                        </Button>
                      )}
                      {matching.status === 'full' && (
                        <Button variant="secondary" size="sm" className="flex-1" disabled>
                          已满员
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

      <MatchingDetail
        isOpen={showDetail}
        onClose={() => setShowDetail(false)}
        matching={selectedMatching}
        onJoin={handleJoin}
        currentUser={currentUser}
      />

      <MatchingForm
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        onSuccess={handleCreateSuccess}
      />
    </div>
  );
}
