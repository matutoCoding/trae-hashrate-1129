import { cn } from '@/lib/utils';
import type { PromotionType } from '@/mock/promotions';

export interface PromotionTagProps {
  type: PromotionType;
  value: number;
  className?: string;
}

const promotionConfig: Record<PromotionType, { bg: string; text: string; label: string; border: string }> = {
  discount: {
    bg: 'bg-red-50',
    text: 'text-red-700',
    label: '折扣',
    border: 'border-red-200',
  },
  full_reduction: {
    bg: 'bg-orange-50',
    text: 'text-orange-700',
    label: '满减',
    border: 'border-orange-200',
  },
  coupon: {
    bg: 'bg-purple-50',
    text: 'text-purple-700',
    label: '优惠券',
    border: 'border-purple-200',
  },
  vip_discount: {
    bg: 'bg-yellow-50',
    text: 'text-yellow-700',
    label: '会员折扣',
    border: 'border-yellow-200',
  },
  package: {
    bg: 'bg-green-50',
    text: 'text-green-700',
    label: '套餐',
    border: 'border-green-200',
  },
};

export function PromotionTag({ type, value, className }: PromotionTagProps) {
  const config = promotionConfig[type];

  const formatValue = () => {
    switch (type) {
      case 'discount':
        return `${value}折`;
      case 'full_reduction':
      case 'coupon':
      case 'package':
        return `¥${value}`;
      case 'vip_discount':
        return `${value}折`;
      default:
        return `¥${value}`;
    }
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium border',
        config.bg,
        config.text,
        config.border,
        className
      )}
    >
      <span className="opacity-80">{config.label}</span>
      <span className="font-bold">{formatValue()}</span>
    </span>
  );
}

export default PromotionTag;
