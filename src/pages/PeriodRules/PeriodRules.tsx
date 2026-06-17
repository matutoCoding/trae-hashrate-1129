import { useState, useMemo } from 'react';
import { Plus, Edit, Pause, Play, Calendar, Trash2, Eye, Users, MapPin, Clock, SlidersHorizontal } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Select';
import { Empty } from '@/components/ui/Empty';
import { usePeriodStore } from '@/store';
import { useCourtStore } from '@/store';
import { useUserStore } from '@/store';
import { periodService } from '@/services';
import { bookingService } from '@/services';
import { formatDate, getDayOfWeekName } from '@/utils/dateUtils';
import { cn } from '@/lib/utils';
import type { BookingRule, RuleStatus } from '@/mock/rules';
import RuleForm from './RuleForm';
import PreviewModal from './PreviewModal';
import BatchAdjustModal from './BatchAdjustModal';

type FilterStatus = 'all' | RuleStatus | 'expired';

const statusConfig: Record<string, { variant: 'success' | 'warning' | 'danger' | 'info' | 'gray' | 'orange'; label: string }> = {
  active: { variant: 'success', label: '运行中' },
  inactive: { variant: 'warning', label: '已暂停' },
  expired: { variant: 'gray', label: '已过期' },
};

const getRuleStatus = (rule: BookingRule): FilterStatus => {
  if (rule.endDate && new Date(rule.endDate) < new Date()) {
    return 'expired';
  }
  return rule.status;
};

export default function PeriodRules() {
  const { rules } = usePeriodStore();
  const { courts } = useCourtStore();
  const { users } = useUserStore();
  
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [showRuleForm, setShowRuleForm] = useState(false);
  const [editingRule, setEditingRule] = useState<BookingRule | undefined>();
  const [showPreview, setShowPreview] = useState(false);
  const [previewRule, setPreviewRule] = useState<BookingRule | undefined>();
  const [showBatchAdjust, setShowBatchAdjust] = useState(false);
  const [batchAdjustRule, setBatchAdjustRule] = useState<BookingRule | undefined>();

  const filteredRules = useMemo(() => {
    return rules.filter((rule) => {
      const status = getRuleStatus(rule);
      if (filterStatus === 'all') return true;
      return status === filterStatus;
    });
  }, [rules, filterStatus]);

  const filterOptions = [
    { value: 'all', label: '全部' },
    { value: 'active', label: '运行中' },
    { value: 'inactive', label: '已暂停' },
    { value: 'expired', label: '已过期' },
  ];

  const handleAddRule = () => {
    setEditingRule(undefined);
    setShowRuleForm(true);
  };

  const handleEditRule = (rule: BookingRule) => {
    setEditingRule(rule);
    setShowRuleForm(true);
  };

  const handleToggleStatus = async (rule: BookingRule) => {
    const newStatus: RuleStatus = rule.status === 'active' ? 'inactive' : 'active';
    try {
      periodService.updateRuleStatus(rule.id, newStatus);
    } catch (error) {
      console.error('更新状态失败:', error);
    }
  };

  const handleGenerateBookings = (rule: BookingRule) => {
    try {
      periodService.generateBookingsForRule(rule.id, rule.participantIds);
      alert('订场生成成功');
    } catch (error) {
      console.error('生成订场失败:', error);
      alert('生成订场失败');
    }
  };

  const handlePreview = (rule: BookingRule) => {
    setPreviewRule(rule);
    setShowPreview(true);
  };

  const handleBatchAdjust = (rule: BookingRule) => {
    setBatchAdjustRule(rule);
    setShowBatchAdjust(true);
  };

  const handleDeleteRule = (rule: BookingRule) => {
    if (window.confirm('确定要删除此规则吗？')) {
      try {
        periodService.deletePeriodRule(rule.id);
      } catch (error) {
        console.error('删除失败:', error);
        alert('删除失败');
      }
    }
  };

  const getCycleDescription = (rule: BookingRule): string => {
    const days = rule.daysOfWeek.map((d) => getDayOfWeekName(d)).join('、');
    return `每周${days} ${rule.startTime}-${rule.endTime}`;
  };

  const getGeneratedCount = (ruleId: string): number => {
    return bookingService.getBookingsByPeriodRuleId(ruleId).length;
  };

  const getCourtName = (courtId: string): string => {
    return courts.find((c) => c.id === courtId)?.name || '未知球场';
  };

  const getUserAvatar = (userId: string): string | undefined => {
    return users.find((u) => u.id === userId)?.avatar;
  };

  const getUserName = (userId: string): string => {
    return users.find((u) => u.id === userId)?.realName || '未知用户';
  };

  return (
    <div className="animate-fade-in-up">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">周期规则</h1>
          <p className="text-gray-500 mt-1">管理周期性订场规则</p>
        </div>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full sm:w-auto">
          <Select
            value={filterStatus}
            onChange={(value) => setFilterStatus(value as FilterStatus)}
            options={filterOptions}
            className="w-full sm:w-40"
          />
          <Button onClick={handleAddRule} className="w-full sm:w-auto">
            <Plus className="w-4 h-4" />
            新增规则
          </Button>
        </div>
      </div>

      {filteredRules.length === 0 ? (
        <Empty
          icon={<Calendar className="w-16 h-16 text-gray-300" />}
          title="暂无周期规则"
          description="点击上方按钮创建新的周期订场规则"
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredRules.map((rule, index) => {
            const status = getRuleStatus(rule);
            const config = statusConfig[status];
            const generatedCount = getGeneratedCount(rule.id);
            const totalWeeks = rule.maxWeeks || 12;
            
            return (
              <Card
                key={rule.id}
                className={cn(
                  'animate-fade-in-up',
                  'hover:shadow-card-hover transition-all duration-300'
                )}
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <CardTitle className="text-lg">{rule.name}</CardTitle>
                        <Badge variant={config.variant}>{config.label}</Badge>
                      </div>
                      <div className="flex items-center gap-2 text-gray-500 text-sm">
                        <Clock className="w-4 h-4" />
                        <span>{getCycleDescription(rule)}</span>
                      </div>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-600">{getCourtName(rule.courtId)}</span>
                  </div>

                  <div className="flex items-center gap-2 text-sm">
                    <Users className="w-4 h-4 text-gray-400" />
                    <div className="flex -space-x-2">
                      {[rule.userId].slice(0, 4).map((userId, i) => (
                        <div
                          key={userId}
                          className="w-7 h-7 rounded-full bg-primary-100 border-2 border-white flex items-center justify-center text-xs font-medium text-primary-700"
                          title={getUserName(userId)}
                        >
                          {getUserAvatar(userId) ? (
                            <img
                              src={getUserAvatar(userId)}
                              alt={getUserName(userId)}
                              className="w-full h-full rounded-full object-cover"
                            />
                          ) : (
                            getUserName(userId).charAt(0)
                          )}
                        </div>
                      ))}
                    </div>
                    <span className="text-gray-500 ml-2">{getUserName(rule.userId)}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-2 border-t border-gray-100">
                    <div>
                      <p className="text-xs text-gray-500">生成周数</p>
                      <p className="text-lg font-semibold text-gray-900">{totalWeeks}周</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">已生成订场</p>
                      <p className="text-lg font-semibold text-gray-900">{generatedCount}次</p>
                    </div>
                  </div>

                  <div className="text-xs text-gray-400">
                    开始日期：{formatDate(rule.startDate, 'yyyy-MM-dd')}
                    {rule.endDate && ` · 结束日期：${formatDate(rule.endDate, 'yyyy-MM-dd')}`}
                  </div>
                </CardContent>

                <CardFooter className="flex flex-wrap items-center justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handlePreview(rule)}
                  >
                    <Eye className="w-4 h-4" />
                    预览
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleGenerateBookings(rule)}
                    disabled={status === 'expired'}
                  >
                    <Calendar className="w-4 h-4" />
                    生成订场
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleToggleStatus(rule)}
                    disabled={status === 'expired'}
                  >
                    {rule.status === 'active' ? (
                      <>
                        <Pause className="w-4 h-4" />
                        暂停
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" />
                        启用
                      </>
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleBatchAdjust(rule)}
                    disabled={status === 'expired' || getGeneratedCount(rule.id) === 0}
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    批量调整
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEditRule(rule)}
                  >
                    <Edit className="w-4 h-4" />
                    编辑
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteRule(rule)}
                    className="text-red-500 hover:text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                    删除
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      <RuleForm
        isOpen={showRuleForm}
        onClose={() => setShowRuleForm(false)}
        editingRule={editingRule}
      />

      <PreviewModal
        isOpen={showPreview}
        onClose={() => setShowPreview(false)}
        rule={previewRule}
        participantIds={previewRule?.participantIds}
      />

      {batchAdjustRule && (
        <BatchAdjustModal
          isOpen={showBatchAdjust}
          onClose={() => setShowBatchAdjust(false)}
          rule={batchAdjustRule}
          onSuccess={() => setShowBatchAdjust(false)}
        />
      )}
    </div>
  );
}
