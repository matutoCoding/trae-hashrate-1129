import { Plus, Clock, Users, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { cn } from '@/lib/utils';

interface QuickActionsProps {
  onQuickBooking: () => void;
}

export function QuickActions({ onQuickBooking }: QuickActionsProps) {
  const actions = [
    { label: '快速订场', icon: Plus, color: 'bg-primary-500 hover:bg-primary-600' },
    { label: '新增周期规则', icon: Clock, color: 'bg-blue-500 hover:bg-blue-600' },
    { label: '发布拼场', icon: Users, color: 'bg-orange-500 hover:bg-orange-600' },
  ];

  return (
    <Card className="animate-fade-in-up opacity-0 stagger-3">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-primary-500" />
          快捷操作
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-3">
          {actions.map((action, index) => (
            <button
              key={action.label}
              onClick={index === 0 ? onQuickBooking : undefined}
              className={cn(
                'flex flex-col items-center gap-2 p-4 rounded-xl text-white transition-all hover:scale-105 active:scale-95',
                action.color
              )}
            >
              <action.icon className="w-6 h-6" />
              <span className="text-sm font-medium">{action.label}</span>
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default QuickActions;
