import { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useCourtStore } from '@/store/courtStore';
import { validateRequired } from '@/utils/validation';
import type { Court, CourtType, CourtStatus, CourtPrice } from '@/mock/courts';

interface CourtFormProps {
  isOpen: boolean;
  onClose: () => void;
  court: Court | null;
}

interface FormData {
  name: string;
  type: CourtType;
  status: CourtStatus;
  description: string;
  morningPrice: string;
  afternoonPrice: string;
  eveningPrice: string;
}

interface FormErrors {
  name?: string;
  type?: string;
  status?: string;
  morningPrice?: string;
  afternoonPrice?: string;
  eveningPrice?: string;
}

const typeOptions: { value: CourtType; label: string }[] = [
  { value: 'indoor', label: '室内' },
  { value: 'outdoor', label: '室外' },
];

const statusOptions: { value: CourtStatus; label: string }[] = [
  { value: 'available', label: '营业中' },
  { value: 'maintenance', label: '维护中' },
  { value: 'closed', label: '已关闭' },
];

const initialFormData: FormData = {
  name: '',
  type: 'indoor',
  status: 'available',
  description: '',
  morningPrice: '',
  afternoonPrice: '',
  eveningPrice: '',
};

export default function CourtForm({ isOpen, onClose, court }: CourtFormProps) {
  const { addCourt, updateCourt, courts } = useCourtStore();
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (court) {
      const morningPrice = court.prices.find((p) => p.timeSlot === 'morning')?.price.toString() || '';
      const afternoonPrice = court.prices.find((p) => p.timeSlot === 'afternoon')?.price.toString() || '';
      const eveningPrice = court.prices.find((p) => p.timeSlot === 'evening')?.price.toString() || '';
      setFormData({
        name: court.name,
        type: court.type,
        status: court.status,
        description: court.description || '',
        morningPrice,
        afternoonPrice,
        eveningPrice,
      });
    } else {
      setFormData(initialFormData);
    }
    setErrors({});
  }, [court, isOpen]);

  const validatePositiveNumber = (value: number, fieldName: string): string | undefined => {
    if (!validateRequired(value.toString())) return `${fieldName}不能为空`;
    if (isNaN(value) || value <= 0) return `${fieldName}必须是正数`;
    return undefined;
  };

  const validate = (): boolean => {
    const newErrors: FormErrors = {};

    if (!validateRequired(formData.name)) {
      newErrors.name = '球场名称不能为空';
    } else if (!court) {
      const nameExists = courts.some((c) => c.name === formData.name.trim());
      if (nameExists) newErrors.name = '该球场名称已存在';
    }

    const morningError = validatePositiveNumber(Number(formData.morningPrice), '早场价格');
    if (morningError) newErrors.morningPrice = morningError;

    const afternoonError = validatePositiveNumber(Number(formData.afternoonPrice), '午场价格');
    if (afternoonError) newErrors.afternoonPrice = afternoonError;

    const eveningError = validatePositiveNumber(Number(formData.eveningPrice), '晚场价格');
    if (eveningError) newErrors.eveningPrice = eveningError;

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    setLoading(true);
    try {
      const prices: CourtPrice[] = [
        { timeSlot: 'morning', price: Number(formData.morningPrice) },
        { timeSlot: 'afternoon', price: Number(formData.afternoonPrice) },
        { timeSlot: 'evening', price: Number(formData.eveningPrice) },
      ];

      if (court) {
        updateCourt(court.id, {
          name: formData.name.trim(),
          type: formData.type,
          status: formData.status,
          description: formData.description.trim(),
          prices,
        });
      } else {
        addCourt({
          name: formData.name.trim(),
          type: formData.type,
          courtNumber: courts.length + 1,
          status: formData.status,
          description: formData.description.trim(),
          prices,
          facilities: [],
        });
      }
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: keyof FormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={court ? '编辑球场' : '新增球场'}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            取消
          </Button>
          <Button onClick={handleSubmit} loading={loading}>
            {court ? '保存修改' : '创建球场'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="球场名称"
            placeholder="请输入球场名称"
            value={formData.name}
            onChange={(e) => handleChange('name', e.target.value)}
            error={errors.name}
          />
          <Select
            label="球场类型"
            options={typeOptions}
            value={formData.type}
            onChange={(v) => handleChange('type', v as string)}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label="早场价格 (元/小时)"
            type="number"
            placeholder="80"
            value={formData.morningPrice}
            onChange={(e) => handleChange('morningPrice', e.target.value)}
            error={errors.morningPrice}
          />
          <Input
            label="午场价格 (元/小时)"
            type="number"
            placeholder="100"
            value={formData.afternoonPrice}
            onChange={(e) => handleChange('afternoonPrice', e.target.value)}
            error={errors.afternoonPrice}
          />
          <Input
            label="晚场价格 (元/小时)"
            type="number"
            placeholder="120"
            value={formData.eveningPrice}
            onChange={(e) => handleChange('eveningPrice', e.target.value)}
            error={errors.eveningPrice}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select
            label="状态"
            options={statusOptions}
            value={formData.status}
            onChange={(v) => handleChange('status', v as string)}
          />
        </div>

        <Input
          label="描述"
          placeholder="请输入球场描述（选填）"
          value={formData.description}
          onChange={(e) => handleChange('description', e.target.value)}
        />
      </div>
    </Modal>
  );
}
