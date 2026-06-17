import { useState } from 'react';
import { ChevronDown, ChevronUp, Tag } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { CalculationResult, CalculationStep } from '@/types/promotion';
import { PromotionTag } from './PromotionTag';

export interface PriceBreakdownProps {
  originalAmount: number;
  calculationResult?: CalculationResult;
  className?: string;
}

export function PriceBreakdown({
  originalAmount,
  calculationResult,
  className,
}: PriceBreakdownProps) {
  const [expanded, setExpanded] = useState(false);

  const finalAmount = calculationResult?.finalAmount ?? originalAmount;
  const totalDiscount = calculationResult?.totalDiscount ?? 0;
  const steps = calculationResult?.steps ?? [];
  const hasDiscount = totalDiscount > 0;
  const hasSteps = steps.length > 0;

  return (
    <div
      className={cn(
        'bg-white rounded-xl border border-gray-200 overflow-hidden',
        className
      )}
    >
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-gray-700">价格明细</span>
          {hasSteps && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="flex items-center gap-1 text-sm text-primary-600 hover:text-primary-700 transition-colors"
            >
              {expanded ? (
                <>
                  收起优惠
                  <ChevronUp className="w-4 h-4" />
                </>
              ) : (
                <>
                  展开优惠
                  <ChevronDown className="w-4 h-4" />
                </>
              )}
            </button>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">原价</span>
            <span
              className={cn(
                'text-gray-900',
                hasDiscount && 'line-through text-gray-400'
              )}
            >
              ¥{originalAmount.toFixed(2)}
            </span>
          </div>

          {hasDiscount && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">优惠减免</span>
              <span className="text-red-500 font-medium">-¥{totalDiscount.toFixed(2)}</span>
            </div>
          )}

          {calculationResult?.hasNegativeProtection && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">负价保护</span>
              <span className="text-orange-500 text-xs">
                已保护，最低实付¥{calculationResult.negativeProtectedAmount?.toFixed(2)}
              </span>
            </div>
          )}

          <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
            <span className="text-base font-medium text-gray-900">实付金额</span>
            <span className="text-xl font-bold text-primary-600">
              ¥{finalAmount.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {hasSteps && expanded && (
        <div className="px-4 py-3 bg-gray-50 space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
            <Tag className="w-4 h-4 text-primary-500" />
            <span>优惠明细</span>
          </div>

          <div className="space-y-2">
            {steps.map((step: CalculationStep, index: number) => (
              <div
                key={index}
                className="bg-white rounded-lg p-3 border border-gray-100"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-primary-100 text-primary-600 text-xs font-medium flex items-center justify-center">
                      {step.step}
                    </span>
                    <PromotionTag
                      type={step.promotionType}
                      value={step.discountAmount}
                    />
                  </div>
                  <span className="text-red-500 text-sm font-medium">
                    -¥{step.discountAmount.toFixed(2)}
                  </span>
                </div>
                <p className="text-xs text-gray-600 mb-1">{step.promotionName}</p>
                <p className="text-xs text-gray-500">
                  ¥{step.beforeAmount.toFixed(2)} → ¥{step.afterAmount.toFixed(2)}
                </p>
                <p className="text-xs text-gray-400 mt-1">{step.detail}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default PriceBreakdown;
