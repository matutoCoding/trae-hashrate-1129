import { useState, useMemo, useEffect } from 'react';
import { ArrowRightLeft, Calculator as CalculatorIcon, AlertTriangle, ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { PromotionTag } from '@/components/common/PromotionTag';
import { promotionService } from '@/services/promotionService';
import { calculatePromotions } from '@/services/calculationEngine';
import { formatCurrency } from '@/utils/numberUtils';
import { cn } from '@/lib/utils';
import type { Promotion } from '@/mock/promotions';
import type { CalculationResult } from '@/services/calculationEngine';
import CalculationStep from './CalculationStep';

export default function Calculator() {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [selectedPromotionIds, setSelectedPromotionIds] = useState<string[]>([]);
  const [originalAmount, setOriginalAmount] = useState<number>(200);
  const [isReversed, setIsReversed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadPromotions();
  }, []);

  const loadPromotions = () => {
    setIsLoading(true);
    try {
      const data = promotionService.getActivePromotions();
      setPromotions(data);
      if (data.length > 0) {
        setSelectedPromotionIds(data.slice(0, 3).map((p) => p.id));
      }
    } catch (error) {
      console.error('加载优惠列表失败:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const selectedPromotions = useMemo(() => {
    const selected = promotions.filter((p) => selectedPromotionIds.includes(p.id));
    const sorted = [...selected].sort((a, b) =>
      isReversed ? b.priority - a.priority : a.priority - b.priority
    );
    return sorted;
  }, [promotions, selectedPromotionIds, isReversed]);

  const calculationResult: CalculationResult | null = useMemo(() => {
    if (originalAmount <= 0 || selectedPromotions.length === 0) {
      return null;
    }
    return calculatePromotions(originalAmount, selectedPromotions);
  }, [originalAmount, selectedPromotions]);

  const togglePromotion = (id: string) => {
    setSelectedPromotionIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const toggleOrder = () => {
    setIsReversed((prev) => !prev);
  };

  const getDisplayValue = (promotion: Promotion) => {
    switch (promotion.type) {
      case 'discount':
      case 'vip_discount':
        return `${promotion.discountValue * 10}折`;
      case 'full_reduction':
      case 'coupon':
      case 'package':
        return `¥${promotion.discountValue}`;
      default:
        return formatCurrency(promotion.discountValue);
    }
  };

  return (
    <div className="min-h-screen animate-fadeIn p-4 md:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2 flex items-center gap-2">
            <CalculatorIcon className="w-7 h-7 text-primary-500" />
            优惠计算器
          </h1>
          <p className="text-gray-500">
            演示优惠叠加计算过程，直观展示优先级对最终价格的影响
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">输入区</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    原始金额
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                      ¥
                    </span>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={originalAmount}
                      onChange={(e) => setOriginalAmount(parseFloat(e.target.value) || 0)}
                      className="pl-8 text-lg font-semibold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    选择优惠（可多选）
                  </label>
                  {isLoading ? (
                    <div className="space-y-2">
                      {[1, 2, 3].map((i) => (
                        <div
                          key={i}
                          className="h-16 bg-gray-100 rounded-lg animate-pulse"
                        />
                      ))}
                    </div>
                  ) : promotions.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <ShoppingCart className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                      <p>暂无可用优惠</p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-96 overflow-y-auto pr-2">
                      {promotions.map((promotion) => (
                        <label
                          key={promotion.id}
                          className={cn(
                            'flex items-start gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all',
                            selectedPromotionIds.includes(promotion.id)
                              ? 'border-primary-500 bg-primary-50'
                              : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={selectedPromotionIds.includes(promotion.id)}
                            onChange={() => togglePromotion(promotion.id)}
                            className="mt-1 w-4 h-4 text-primary-600 rounded focus:ring-primary-500"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-medium text-gray-900 truncate">
                                {promotion.name}
                              </span>
                              <PromotionTag
                                type={promotion.type}
                                value={promotion.discountValue * 10}
                              />
                            </div>
                            <div className="flex items-center gap-3 text-sm text-gray-500">
                              <span className="font-semibold text-primary-600">
                                {getDisplayValue(promotion)}
                              </span>
                              <span>
                                最低消费: {formatCurrency(promotion.minAmount || 0)}
                              </span>
                              <span className="text-xs bg-gray-100 px-1.5 py-0.5 rounded">
                                优先级 {promotion.priority}
                              </span>
                            </div>
                          </div>
                        </label>
                      ))}
                    </div>
                  )}
                </div>

                <Button
                  variant="accent"
                  className="w-full"
                  onClick={toggleOrder}
                  disabled={selectedPromotions.length < 2}
                >
                  <ArrowRightLeft className="w-4 h-4" />
                  切换计算顺序
                  <span className="ml-1 text-xs opacity-80">
                    ({isReversed ? '逆序' : '正序'})
                  </span>
                </Button>

                {selectedPromotions.length >= 2 && (
                  <div className="text-xs text-gray-500 bg-blue-50 rounded-lg p-2">
                    当前计算顺序:{' '}
                    {selectedPromotions.map((p, i) => (
                      <span key={p.id}>
                        {i > 0 && ' → '}
                        <span className="font-medium text-primary-600">{p.name}</span>
                      </span>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-3 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">计算结果</CardTitle>
              </CardHeader>
              <CardContent>
                {!calculationResult ? (
                  <div className="text-center py-16 text-gray-500">
                    <CalculatorIcon className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                    <p className="text-lg">请输入金额并选择优惠</p>
                    <p className="text-sm">实时计算优惠叠加结果</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {calculationResult.hasNegativeProtection && (
                      <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 animate-pulse">
                        <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                        <div>
                          <div className="font-medium">负值兜底提示</div>
                          <div className="text-sm">
                            优惠后金额为负（
                            {formatCurrency(calculationResult.negativeProtectedAmount || 0)}），
                            已兜底为 {formatCurrency(0)}
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      <h3 className="font-medium text-gray-900">计算步骤</h3>
                      <div className="bg-white rounded-lg border border-gray-200 p-4">
                        <div className="relative pl-8 pb-4">
                          <div className="absolute left-[11px] top-6 w-0.5 h-full bg-blue-200" />
                          <div className="absolute left-0 top-1 w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center">
                            <span className="text-xs font-bold text-white">0</span>
                          </div>
                          <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                            <div className="font-medium text-blue-700">原价</div>
                            <div className="text-2xl font-bold text-blue-600">
                              {formatCurrency(calculationResult.originalAmount)}
                            </div>
                          </div>
                        </div>

                        {calculationResult.steps.map((step, index) => (
                          <CalculationStep
                            key={step.promotionId + index}
                            step={step}
                            isFirst={index === 0}
                            isLast={index === calculationResult.steps.length - 1}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="bg-gradient-to-r from-primary-50 to-primary-100 rounded-xl p-6">
                      <div className="grid grid-cols-3 gap-4 text-center">
                        <div>
                          <div className="text-sm text-gray-600 mb-1">原价</div>
                          <div className="text-xl font-bold text-gray-900 line-through opacity-60">
                            {formatCurrency(calculationResult.originalAmount)}
                          </div>
                        </div>
                        <div>
                          <div className="text-sm text-gray-600 mb-1">总优惠</div>
                          <div className="text-xl font-bold text-red-500">
                            -{formatCurrency(calculationResult.totalDiscount)}
                          </div>
                        </div>
                        <div>
                          <div className="text-sm text-gray-600 mb-1">实付</div>
                          <div className="text-2xl font-bold text-primary-600">
                            {formatCurrency(calculationResult.finalAmount)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
