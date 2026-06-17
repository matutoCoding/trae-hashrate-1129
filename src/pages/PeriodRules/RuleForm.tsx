import { useState, useEffect } from 'react';
import { Eye } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useCourtStore } from '@/store';
import { useUserStore } from '@/store';
import { usePeriodStore } from '@/store';
import { periodService } from '@/services';
import { calculateDuration, getDayOfWeekName } from '@/utils/dateUtils';
import { cn } from '@/lib/utils';
import type { BookingRule, DayOfWeek } from '@/mock/rules';
import PreviewModal from './PreviewModal';

interface RuleFormProps {
  isOpen: boolean;
  onClose: () => void;
  editingRule?: BookingRule;
}

type CycleType = 'weekly' | 'biweekly' | 'monthly';

const cycleOptions = [
  { value: 'weekly', label: '每周' },
  { value: 'biweekly', label: '每两周' },
  { value: 'monthly', label: '每月' },
];

const weekDays: DayOfWeek[] = [0, 1, 2, 3, 4, 5, 6];

interface FormData {
  name: string;
  cycleType: CycleType;
  daysOfWeek: DayOfWeek[];
  startTime: string;
  endTime: string;
  courtIds: string[];
  participantIds: string[];
  weeksCount: number;
  startDate: string;
}

const initialFormData: FormData = {
  name: '',
  cycleType: 'weekly',
  daysOfWeek: [],
  startTime: '18:00',
  endTime: '20:00',
  courtIds: [],
  participantIds: [],
  weeksCount: 12,
  startDate: new Date().toISOString().split('T')[0],
};

export default function RuleForm({ isOpen, onClose, editingRule }: RuleFormProps) {
  const { courts } = useCourtStore();
  const { users } = useUserStore();
  const { rules } = usePeriodStore();
  const { currentUser } = useUserStore();

  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});
  const [showPreview, setShowPreview] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (editingRule && isOpen) {
      setFormData({
        name: editingRule.name,
        cycleType: editingRule.cycleType || 'weekly',
        daysOfWeek: editingRule.daysOfWeek,
        startTime: editingRule.startTime,
        endTime: editingRule.endTime,
        courtIds: [editingRule.courtId],
        participantIds: editingRule.participantIds || [],
        weeksCount: editingRule.maxWeeks || 12,
        startDate: editingRule.startDate,
      });
    } else if (isOpen) {
      setFormData(initialFormData);
    }
    setErrors({});
  }, [editingRule, isOpen]);

  const courtOptions = courts.map((c) => ({
    value: c.id,
    label: c.name,
  }));

  const participantOptions = users
    .filter((u) => u.role === 'member' || u.role === 'vip')
    .map((u) => ({
      value: u.id,
      label: u.realName,
    }));

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof FormData, string>> = {};

    if (!formData.name.trim()) {
      newErrors.name = '请输入规则名称';
    }
    if (formData.daysOfWeek.length === 0) {
      newErrors.daysOfWeek = '请选择星期';
    }
    if (!formData.startTime) {
      newErrors.startTime = '请选择开始时间';
    }
    if (!formData.endTime) {
      newErrors.endTime = '请选择结束时间';
    }
    if (formData.startTime && formData.endTime && formData.startTime >= formData.endTime) {
      newErrors.endTime = '结束时间必须晚于开始时间';
    }
    if (formData.courtIds.length === 0) {
      newErrors.courtIds = '请选择球场';
    }
    if (formData.weeksCount < 1 || formData.weeksCount > 520) {
      newErrors.weeksCount = '周数必须在1-520之间';
    }
    if (!formData.startDate) {
      newErrors.startDate = '请选择开始日期';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const duration = calculateDuration(formData.startTime, formData.endTime);
      const court = courts.find((c) => c.id === formData.courtIds[0]);
      const timeSlot = parseInt(formData.startTime) < 12 ? 'morning' : parseInt(formData.startTime) < 18 ? 'afternoon' : 'evening';
      const price = court?.prices.find((p) => p.timeSlot === timeSlot)?.price || 100;

      const ruleData = {
        name: formData.name,
        description: formData.name,
        courtId: formData.courtIds[0],
        cycleType: formData.cycleType,
        daysOfWeek: formData.daysOfWeek,
        startTime: formData.startTime,
        endTime: formData.endTime,
        duration,
        price: price * duration,
        discountPrice: price * duration * 0.9,
        userId: currentUser?.id || users[0].id,
        maxWeeks: formData.weeksCount,
        startDate: formData.startDate,
        autoRenew: false,
        participantIds: formData.participantIds,
      };

      if (editingRule) {
        periodService.updatePeriodRule(editingRule.id, ruleData);
      } else {
        periodService.createPeriodRule(ruleData);
      }

      onClose();
    } catch (error) {
      console.error('保存规则失败:', error);
      alert(error instanceof Error ? error.message : '保存失败');
    } finally {
      setLoading(false);
    }
  };

  const handleDayToggle = (day: DayOfWeek) => {
    setFormData((prev) => ({
      ...prev,
      daysOfWeek: prev.daysOfWeek.includes(day)
        ? prev.daysOfWeek.filter((d) => d !== day)
        : [...prev.daysOfWeek, day],
    }));
  };

  const handlePreview = () => {
    if (!validateForm()) return;
    setShowPreview(true);
  };

  const previewRule = editingRule
    ? {
        ...editingRule,
        cycleType: formData.cycleType,
        daysOfWeek: formData.daysOfWeek,
        startTime: formData.startTime,
        endTime: formData.endTime,
        courtId: formData.courtIds[0] || editingRule.courtId,
        maxWeeks: formData.weeksCount,
        startDate: formData.startDate,
      }
    : {
        id: 'preview',
        name: formData.name,
        description: formData.name,
        courtId: formData.courtIds[0] || '',
        cycleType: formData.cycleType,
        daysOfWeek: formData.daysOfWeek,
        startTime: formData.startTime,
        endTime: formData.endTime,
        duration: calculateDuration(formData.startTime, formData.endTime),
        price: 100,
        userId: currentUser?.id || users[0].id,
        maxWeeks: formData.weeksCount,
        startDate: formData.startDate,
        autoRenew: false,
        status: 'active' as const,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={editingRule ? '编辑周期规则' : '新增周期规则'}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={onClose} disabled={loading}>
              取消
            </Button>
            <Button variant="secondary" onClick={handlePreview} disabled={loading}>
              <Eye className="w-4 h-4" />
              预览
            </Button>
            <Button onClick={handleSubmit} loading={loading}>
              {editingRule ? '保存修改' : '创建规则'}
            </Button>
          </>
        }
      >
        <div className="space-y-5 animate-fade-in">
          <Input
            label="规则名称"
            placeholder="请输入规则名称"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            error={errors.name}
          />

          <Select
            label="周期类型"
            value={formData.cycleType}
            onChange={(value) => setFormData({ ...formData, cycleType: value as CycleType })}
            options={cycleOptions}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              星期选择
            </label>
            <div className="flex flex-wrap gap-2">
              {weekDays.map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleDayToggle(day)}
                  className={cn(
                    'px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200',
                    formData.daysOfWeek.includes(day)
                      ? 'bg-primary-500 text-white shadow-btn'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  )}
                >
                  {getDayOfWeekName(day)}
                </button>
              ))}
            </div>
            {errors.daysOfWeek && (
              <p className="mt-1.5 text-sm text-red-600">{errors.daysOfWeek}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="开始时间"
              type="time"
              value={formData.startTime}
              onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
              error={errors.startTime}
            />
            <Input
              label="结束时间"
              type="time"
              value={formData.endTime}
              onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
              error={errors.endTime}
            />
          </div>

          <Select
            label="球场选择（可多选）"
            value={formData.courtIds}
            onChange={(value) => setFormData({ ...formData, courtIds: value as string[] })}
            options={courtOptions}
            multiple
            searchable
          />
          {errors.courtIds && (
            <p className="mt-1.5 text-sm text-red-600">{errors.courtIds}</p>
          )}

          <Select
            label="参与人选择（可多选）"
            value={formData.participantIds}
            onChange={(value) => setFormData({ ...formData, participantIds: value as string[] })}
            options={participantOptions}
            multiple
            searchable
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="生成周数"
              type="number"
              min={1}
              max={520}
              value={formData.weeksCount}
              onChange={(e) => setFormData({ ...formData, weeksCount: parseInt(e.target.value) || 1 })}
              error={errors.weeksCount}
            />
            <Input
              label="开始日期"
              type="date"
              value={formData.startDate}
              onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
              error={errors.startDate}
            />
          </div>
        </div>
      </Modal>

      <PreviewModal
        isOpen={showPreview}
        onClose={() => setShowPreview(false)}
        rule={previewRule}
        participantIds={formData.participantIds}
      />
    </>
  );
}
