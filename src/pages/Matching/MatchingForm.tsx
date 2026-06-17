import { useState } from 'react';
import { X, MapPin, Calendar, Clock, Users, DollarSign, FileText } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Switch } from '@/components/ui/Switch';
import { useCourtStore } from '@/store';
import { useUserStore } from '@/store';
import { matchingService } from '@/services';
import { formatDate } from '@/utils/dateUtils';
import type { MatchingLevel } from '@/mock/matching';

const levelOptions = [
  { value: 'beginner', label: '新手' },
  { value: 'intermediate', label: '中等' },
  { value: 'advanced', label: '高手' },
  { value: 'any', label: '不限' },
];

const maxPlayersOptions = [
  { value: '2', label: '2人' },
  { value: '3', label: '3人' },
  { value: '4', label: '4人' },
  { value: '5', label: '5人' },
  { value: '6', label: '6人' },
];

interface MatchingFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function MatchingForm({ isOpen, onClose, onSuccess }: MatchingFormProps) {
  const { courts } = useCourtStore();
  const { currentUser } = useUserStore();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    courtId: '',
    matchDate: formatDate(new Date(), 'yyyy-MM-dd'),
    startTime: '18:00',
    endTime: '20:00',
    level: 'any' as MatchingLevel,
    maxPlayers: '4',
    pricePerPerson: '50',
    requireApproval: false,
    remark: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const courtOptions = courts.map((c) => ({
    value: c.id,
    label: c.name,
  }));

  const handleChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = '请输入拼场标题';
    }
    if (!formData.courtId) {
      newErrors.courtId = '请选择球场';
    }
    if (!formData.matchDate) {
      newErrors.matchDate = '请选择日期';
    }
    if (!formData.startTime || !formData.endTime) {
      newErrors.time = '请选择时间';
    } else if (formData.startTime >= formData.endTime) {
      newErrors.time = '结束时间必须晚于开始时间';
    }
    if (!formData.maxPlayers || parseInt(formData.maxPlayers) < 2) {
      newErrors.maxPlayers = '人数至少为2人';
    }
    if (!formData.pricePerPerson || parseFloat(formData.pricePerPerson) < 0) {
      newErrors.pricePerPerson = '请输入有效的费用';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!currentUser) {
      alert('请先登录');
      return;
    }

    if (!validate()) {
      return;
    }

    try {
      const court = courts.find((c) => c.id === formData.courtId);
      if (!court) {
        alert('球场不存在');
        return;
      }

      const startTime = parseInt(formData.startTime.split(':')[0]);
      const endTime = parseInt(formData.endTime.split(':')[0]);
      const duration = endTime - startTime;

      matchingService.createMatching({
        initiatorId: currentUser.id,
        initiatorName: currentUser.realName,
        courtId: formData.courtId,
        courtName: court.name,
        title: formData.title,
        description: formData.description || undefined,
        matchDate: formData.matchDate,
        startTime: formData.startTime,
        endTime: formData.endTime,
        duration,
        level: formData.level,
        maxPlayers: parseInt(formData.maxPlayers),
        pricePerPerson: parseFloat(formData.pricePerPerson),
        requireApproval: formData.requireApproval,
        remark: formData.remark || undefined,
      });

      setFormData({
        title: '',
        description: '',
        courtId: '',
        matchDate: formatDate(new Date(), 'yyyy-MM-dd'),
        startTime: '18:00',
        endTime: '20:00',
        level: 'any',
        maxPlayers: '4',
        pricePerPerson: '50',
        requireApproval: false,
        remark: '',
      });

      onSuccess?.();
    } catch (error) {
      alert(error instanceof Error ? error.message : '发布失败');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-fade-in">
        <Card className="border-0 shadow-none">
          <CardHeader className="pb-4 border-b border-gray-100">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl">发布拼场</CardTitle>
              <Button variant="ghost" size="sm" onClick={onClose}>
                <X className="w-5 h-5" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-5 pt-6">
            <Input
              label="拼场标题"
              placeholder="例如：周三晚双打招募"
              value={formData.title}
              onChange={(e) => handleChange('title', e.target.value)}
              error={errors.title}
              prefixIcon={<FileText className="w-4 h-4" />}
            />

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">球场</label>
              <Select
                value={formData.courtId}
                onChange={(value) => handleChange('courtId', value)}
                options={courtOptions}
                placeholder="请选择球场"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input
                label="日期"
                type="date"
                value={formData.matchDate}
                onChange={(e) => handleChange('matchDate', e.target.value)}
                error={errors.matchDate}
                prefixIcon={<Calendar className="w-4 h-4" />}
              />
              <Input
                label="开始时间"
                type="time"
                value={formData.startTime}
                onChange={(e) => handleChange('startTime', e.target.value)}
                error={errors.time}
                prefixIcon={<Clock className="w-4 h-4" />}
              />
              <Input
                label="结束时间"
                type="time"
                value={formData.endTime}
                onChange={(e) => handleChange('endTime', e.target.value)}
                error={errors.time}
                prefixIcon={<Clock className="w-4 h-4" />}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">水平要求</label>
                <Select
                  value={formData.level}
                  onChange={(value) => handleChange('level', value)}
                  options={levelOptions}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">总人数</label>
                <Select
                  value={formData.maxPlayers}
                  onChange={(value) => handleChange('maxPlayers', value)}
                  options={maxPlayersOptions}
                />
              </div>
              <Input
                label="人均费用(元)"
                type="number"
                min="0"
                value={formData.pricePerPerson}
                onChange={(e) => handleChange('pricePerPerson', e.target.value)}
                error={errors.pricePerPerson}
                prefixIcon={<DollarSign className="w-4 h-4" />}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">描述</label>
              <textarea
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all resize-none"
                rows={3}
                placeholder="介绍一下拼场的情况..."
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">备注</label>
              <textarea
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all resize-none"
                rows={2}
                placeholder="其他需要说明的事项..."
                value={formData.remark}
                onChange={(e) => handleChange('remark', e.target.value)}
              />
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-gray-400" />
                <span className="text-gray-700">需要审核</span>
              </div>
              <Switch
                checked={formData.requireApproval}
                onChange={(checked) => handleChange('requireApproval', checked)}
              />
            </div>

            <div className="flex gap-3 pt-2">
              <Button variant="secondary" className="flex-1" onClick={onClose}>
                取消
              </Button>
              <Button variant="primary" className="flex-1" onClick={handleSubmit}>
                发布拼场
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
