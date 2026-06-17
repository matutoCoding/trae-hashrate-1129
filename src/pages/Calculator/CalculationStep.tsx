import { CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/utils/numberUtils';
import type { CalculationStep as CalculationStepType } from '@/services/calculationEngine';

export interface CalculationStepProps {
  step: CalculationStepType;
  isFirst?: boolean;
  isLast?: boolean;
}

export default function CalculationStep({ step, isFirst, isLast }: CalculationStepProps) {
  const isEffective = step.discountAmount > 0;
  const isNegativeProtection = step.detail.includes('兜底') || step.detail.includes('负');

  const getStatusConfig = () => {
    if (isNegativeProtection) {
      return {
        icon: <AlertTriangle className="w-5 h-5 text-red-500" />,
        bgColor: 'bg-red-50',
        borderColor: 'border-red-200',
        textColor: 'text-red-700',
        dotColor: 'bg-red-500',
      };
    }
    if (isEffective) {
      return {
        icon: <CheckCircle className="w-5 h-5 text-green-500" />,
        bgColor: 'bg-green-50',
        borderColor: 'border-green-200',
        textColor: 'text-green-700',
        dotColor: 'bg-green-500',
      };
    }
    return {
      icon: <XCircle className="w-5 h-5 text-gray-400" />,
      bgColor: 'bg-gray-50',
      borderColor: 'border-gray-200',
      textColor: 'text-gray-500',
      dotColor: 'bg-gray-400',
    };
  };

  const config = getStatusConfig();

  return (
    <div className="relative pl-8 pb-6">
      {!isLast && (
        <div
          className={cn(
            'absolute left-[11px] top-6 w-0.5 h-full',
            isEffective ? 'bg-green-200' : 'bg-gray-200'
          )}
        />
      )}

      <div
        className={cn(
          'absolute left-0 top-1 w-6 h-6 rounded-full flex items-center justify-center',
          config.dotColor
        )}
      >
        <span className="text-xs font-bold text-white">{step.step}</span>
      </div>

      <div
        className={cn(
          'rounded-lg border p-4 transition-all duration-300',
          config.bgColor,
          config.borderColor
        )}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              {config.icon}
              <span className={cn('font-medium', config.textColor)}>
                {step.promotionName}
              </span>
            </div>
            <p className={cn('text-sm mb-3', config.textColor)}>
              {step.detail}
            </p>
            <div className="grid grid-cols-3 gap-2 text-sm">
              <div>
                <div className="text-gray-500">计算前</div>
                <div className="font-medium">{formatCurrency(step.beforeAmount)}</div>
              </div>
              <div>
                <div className="text-gray-500">优惠金额</div>
                <div className={cn('font-medium', isEffective ? 'text-red-500' : 'text-gray-400')}>
                  -{formatCurrency(step.discountAmount)}
                </div>
              </div>
              <div>
                <div className="text-gray-500">计算后</div>
                <div className="font-medium">{formatCurrency(step.afterAmount)}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
