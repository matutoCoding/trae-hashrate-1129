import { useState, useMemo, useEffect } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Plus, GripVertical, Edit2, Trash2, Filter, Info } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/Card';
import { Switch } from '@/components/ui/Switch';
import { Badge } from '@/components/ui/Badge';
import { Empty } from '@/components/ui/Empty';
import { PromotionTag } from '@/components/common/PromotionTag';
import { promotionService } from '@/services/promotionService';
import { formatDate } from '@/utils/dateUtils';
import { formatCurrency } from '@/utils/numberUtils';
import { cn } from '@/lib/utils';
import type { Promotion, PromotionStatus } from '@/mock/promotions';
import PromotionForm from './PromotionForm';

interface SortablePromotionCardProps {
  promotion: Promotion;
  onEdit: (promotion: Promotion) => void;
  onDelete: (id: string) => void;
  onToggleStatus: (id: string) => void;
}

function SortablePromotionCard({
  promotion,
  onEdit,
  onDelete,
  onToggleStatus,
}: SortablePromotionCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: promotion.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const getDisplayValue = () => {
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

  const getStatusBadge = (status: PromotionStatus) => {
    const configs = {
      active: { variant: 'success' as const, label: '已启用' },
      inactive: { variant: 'gray' as const, label: '已禁用' },
      expired: { variant: 'warning' as const, label: '已过期' },
    };
    return configs[status];
  };

  const statusBadge = getStatusBadge(promotion.status);

  return (
    <div
      ref={setNodeRef}
      style={style}
    >
      <Card
        className={cn(
          'mb-4 transition-all duration-200',
          isDragging && 'opacity-50 shadow-xl z-50',
          promotion.status !== 'active' && 'opacity-60'
        )}
      >
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div className="flex items-center gap-3">
          <button
            className="p-1 rounded hover:bg-gray-100 cursor-grab active:cursor-grabbing transition-colors"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="w-5 h-5 text-gray-400" />
          </button>
          <div>
            <CardTitle className="text-base">{promotion.name}</CardTitle>
            <div className="flex items-center gap-2 mt-1">
              <PromotionTag type={promotion.type} value={promotion.discountValue * 10} />
              <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-2xl font-bold text-primary-600">{getDisplayValue()}</div>
            <div className="text-xs text-gray-500">面值</div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-2 pb-2">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <div className="text-gray-500">最低消费</div>
            <div className="font-medium">{formatCurrency(promotion.minAmount || 0)}</div>
          </div>
          <div>
            <div className="text-gray-500">有效期</div>
            <div className="font-medium">
              {formatDate(promotion.validFrom, 'MM/dd')} - {formatDate(promotion.validTo, 'MM/dd')}
            </div>
          </div>
          <div>
            <div className="text-gray-500">优先级</div>
            <div className="font-medium">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary-100 text-primary-700 font-bold">
                {promotion.priority}
              </span>
            </div>
          </div>
          <div>
            <div className="text-gray-500">状态</div>
            <div className="flex items-center gap-2 mt-1">
              <Switch
                checked={promotion.status === 'active'}
                onChange={() => onToggleStatus(promotion.id)}
                disabled={promotion.status === 'expired'}
              />
            </div>
          </div>
        </div>
        {promotion.description && (
          <div className="mt-3 text-sm text-gray-500 bg-gray-50 rounded-lg p-2">
            {promotion.description}
          </div>
        )}
      </CardContent>
      <CardFooter className="flex justify-end gap-2 pt-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onEdit(promotion)}
        >
          <Edit2 className="w-4 h-4" />
          编辑
        </Button>
        <Button
          variant="danger"
          size="sm"
          onClick={() => onDelete(promotion.id)}
          disabled={promotion.status === 'active'}
        >
          <Trash2 className="w-4 h-4" />
          删除
        </Button>
      </CardFooter>
      </Card>
    </div>
  );
}

export default function Promotions() {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [filter, setFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPromotion, setEditingPromotion] = useState<Promotion | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    loadPromotions();
  }, []);

  const loadPromotions = () => {
    setIsLoading(true);
    try {
      const data = promotionService.getPromotionList();
      const sorted = [...data].sort((a, b) => a.priority - b.priority);
      setPromotions(sorted);
    } catch (error) {
      console.error('加载优惠列表失败:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredPromotions = useMemo(() => {
    if (filter === 'all') return promotions;
    return promotions.filter((p) =>
      filter === 'active' ? p.status === 'active' : p.status !== 'active'
    );
  }, [promotions, filter]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setPromotions((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        const newItems = arrayMove(items, oldIndex, newIndex);

        const priorityUpdates = newItems.map((item, index) => ({
          id: item.id,
          priority: index + 1,
        }));

        try {
          promotionService.adjustPriorities(priorityUpdates);
        } catch (error) {
          console.error('更新优先级失败:', error);
          return items;
        }

        return newItems.map((item, index) => ({
          ...item,
          priority: index + 1,
        }));
      });
    }
  };

  const handleAdd = () => {
    setEditingPromotion(null);
    setIsFormOpen(true);
  };

  const handleEdit = (promotion: Promotion) => {
    setEditingPromotion(promotion);
    setIsFormOpen(true);
  };

  const handleDelete = (id: string) => {
    if (!confirm('确定要删除这个优惠吗？')) return;
    try {
      promotionService.deletePromotion(id);
      loadPromotions();
    } catch (error) {
      alert(error instanceof Error ? error.message : '删除失败');
    }
  };

  const handleToggleStatus = (id: string) => {
    try {
      promotionService.togglePromotionStatus(id);
      loadPromotions();
    } catch (error) {
      alert(error instanceof Error ? error.message : '操作失败');
    }
  };

  const handleFormSubmit = () => {
    setIsFormOpen(false);
    loadPromotions();
  };

  return (
    <div className="min-h-screen animate-fadeIn p-4 md:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">优惠配置</h1>
          <p className="text-gray-500">管理订单优惠活动，支持拖拽调整计算优先级</p>
        </div>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <div className="flex bg-gray-100 rounded-lg p-1">
              {[
                { key: 'all', label: '全部' },
                { key: 'active', label: '已启用' },
                { key: 'inactive', label: '已禁用' },
              ].map((item) => (
                <button
                  key={item.key}
                  onClick={() => setFilter(item.key as typeof filter)}
                  className={cn(
                    'px-4 py-1.5 text-sm font-medium rounded-md transition-all',
                    filter === item.key
                      ? 'bg-white text-primary-600 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <Button onClick={handleAdd}>
            <Plus className="w-4 h-4" />
            新增优惠
          </Button>
        </div>

        <div className="mb-4 flex items-center gap-2 text-sm text-gray-500 bg-blue-50 rounded-lg p-3">
          <Info className="w-4 h-4 text-blue-500 flex-shrink-0" />
          <span>拖拽卡片调整计算优先级，数字越小越先计算</span>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="h-32">&nbsp;</CardContent>
              </Card>
            ))}
          </div>
        ) : filteredPromotions.length === 0 ? (
          <Empty
            title="暂无优惠活动"
            description="点击上方按钮创建第一个优惠"
            icon={<Plus className="w-12 h-12 text-gray-300" />}
          />
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={filteredPromotions.map((p) => p.id)}
              strategy={verticalListSortingStrategy}
            >
              {filteredPromotions.map((promotion) => (
                <SortablePromotionCard
                  key={promotion.id}
                  promotion={promotion}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onToggleStatus={handleToggleStatus}
                />
              ))}
            </SortableContext>
          </DndContext>
        )}

        <PromotionForm
          isOpen={isFormOpen}
          onClose={() => setIsFormOpen(false)}
          onSubmit={handleFormSubmit}
          promotion={editingPromotion}
        />
      </div>
    </div>
  );
}
