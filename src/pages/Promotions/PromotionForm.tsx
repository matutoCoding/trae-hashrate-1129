import { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Switch } from '@/components/ui/Switch';
import { promotionService } from '@/services/promotionService';
import { formatDate } from '@/utils/dateUtils';
import type { Promotion, PromotionType, PromotionStatus } from '@/mock/promotions';

export interface PromotionFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: () => void;
  promotion: Promotion | null;
}

const promotionTypeOptions = [
  { value: 'discount', label: '折扣' },
  { value: 'full_reduction', label: '满减' },
  { value: 'coupon', label: '优惠券' },
  { value: 'vip_discount', label: 'VIP折扣' },
];

export default function PromotionForm({
  isOpen,
  onClose,
  onSubmit,
  promotion,
}: PromotionFormProps) {
  const [formData, setFormData] = useState({
    name: '',
    type: 'discount' as PromotionType,
    discountValue: 0.8,
    minAmount: 0,
    priority: 1,
    validFrom: formatDate(new Date(), 'yyyy-MM-dd'),
    validTo: formatDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
    description: '',
    isActive: true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (promotion) {
      setFormData({
        name: promotion.name,
        type: promotion.type,
        discountValue: promotion.type === 'discount' || promotion.type === 'vip_discount'
          ? promotion.discountValue
          : promotion.discountValue,
        minAmount: promotion.minAmount || 0,
        priority: promotion.priority,
        validFrom: formatDate(promotion.validFrom, 'yyyy-MM-dd'),
        validTo: formatDate(promotion.validTo, 'yyyy-MM-dd'),
        description: promotion.description || '',
        isActive: promotion.status === 'active',
      });
    } else {
      setFormData({
        name: '',
        type: 'discount',
        discountValue: 0.8,
        minAmount: 0,
        priority: 1,
        validFrom: formatDate(new Date(), 'yyyy-MM-dd'),
        validTo: formatDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
        description: '',
        isActive: true,
      });
    }
    setErrors({});
  }, [promotion, isOpen]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = '请输入优惠名称';
    }

    if (formData.type === 'discount' || formData.type === 'vip_discount') {
      if (formData.discountValue <= 0 || formData.discountValue >= 1) {
        newErrors.discountValue = '折扣值必须在0到1之间（如0.8表示8折）';
      }
    } else {
      if (formData.discountValue <= 0) {
        newErrors.discountValue = '请输入有效的优惠金额';
      }
    }

    if (formData.minAmount < 0) {
      newErrors.minAmount = '最低消费不能为负数';
    }

    if (formData.priority < 0) {
      newErrors.priority = '优先级不能为负数';
    }

    if (!formData.validFrom) {
      newErrors.validFrom = '请选择开始日期';
    }

    if (!formData.validTo) {
      newErrors.validTo = '请选择结束日期';
    }

    if (formData.validFrom && formData.validTo && formData.validFrom >= formData.validTo) {
      newErrors.validTo = '结束日期必须晚于开始日期';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validateForm()) return;

    try {
      const params = {
        name: formData.name,
        type: formData.type,
        description: formData.description,
        discountValue: formData.discountValue,
        minAmount: formData.minAmount,
        priority: formData.priority,
        validFrom: new Date(formData.validFrom).toISOString(),
        validTo: new Date(formData.validTo + 'T23:59:59.999').toISOString(),
        status: (formData.isActive ? 'active' : 'inactive') as PromotionStatus,
      };

      if (promotion) {
        promotionService.updatePromotion(promotion.id, params);
      } else {
        promotionService.createPromotion(params);
      }

      onSubmit();
    } catch (error) {
      alert(error instanceof Error ? error.message : '保存失败');
    }
  };

  const getValueLabel = () => {
    switch (formData.type) {
      case 'discount':
      case 'vip_discount':
        return '折扣值（0-1，如0.8表示8折）';
      case 'full_reduction':
      case 'coupon':
        return '优惠金额（元）';
      default:
        return '面值';
    }
  };

  const getValuePlaceholder = () => {
    switch (formData.type) {
      case 'discount':
      case 'vip_discount':
        return '请输入折扣值，如0.8';
      case 'full_reduction':
      case 'coupon':
        return '请输入优惠金额';
      default:
        return '请输入面值';
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={promotion ? '编辑优惠' : '新增优惠'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            取消
          </Button>
          <Button onClick={handleSubmit}>
            {promotion ? '保存修改' : '创建优惠'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            优惠名称 <span className="text-red-500">*</span>
          </label>
          <Input
            placeholder="请输入优惠名称"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            error={errors.name}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              优惠类型 <span className="text-red-500">*</span>
            </label>
            <Select
              options={promotionTypeOptions}
              value={formData.type}
              onChange={(value) => setFormData({ ...formData, type: value as PromotionType })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {getValueLabel()} <span className="text-red-500">*</span>
            </label>
            <Input
              type="number"
              step={formData.type === 'discount' || formData.type === 'vip_discount' ? '0.01' : '1'}
              placeholder={getValuePlaceholder()}
              value={formData.discountValue}
              onChange={(e) => setFormData({ ...formData, discountValue: parseFloat(e.target.value) || 0 })}
              error={errors.discountValue}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              最低消费金额（元）
            </label>
            <Input
              type="number"
              min="0"
              step="0.01"
              placeholder="0表示无门槛"
              value={formData.minAmount}
              onChange={(e) => setFormData({ ...formData, minAmount: parseFloat(e.target.value) || 0 })}
              error={errors.minAmount}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              优先级 <span className="text-red-500">*</span>
            </label>
            <Input
              type="number"
              min="1"
              placeholder="数字越小越先计算"
              value={formData.priority}
              onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) || 1 })}
              error={errors.priority}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              开始日期 <span className="text-red-500">*</span>
            </label>
            <Input
              type="date"
              value={formData.validFrom}
              onChange={(e) => setFormData({ ...formData, validFrom: e.target.value })}
              error={errors.validFrom}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              结束日期 <span className="text-red-500">*</span>
            </label>
            <Input
              type="date"
              value={formData.validTo}
              onChange={(e) => setFormData({ ...formData, validTo: e.target.value })}
              error={errors.validTo}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            优惠描述
          </label>
          <textarea
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all resize-none"
            rows={3}
            placeholder="请输入优惠描述（选填）"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          />
        </div>

        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
          <div>
            <div className="font-medium text-gray-900">启用状态</div>
            <div className="text-sm text-gray-500">启用后优惠可被使用</div>
          </div>
          <Switch
            checked={formData.isActive}
            onChange={(checked) => setFormData({ ...formData, isActive: checked })}
          />
        </div>
      </div>
    </Modal>
  );
}
