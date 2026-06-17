import { DollarSign } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';
import type { Bill } from '@/mock/bills';

export interface PendingBillsProps {
  bills: Bill[];
}

export function PendingBills({ bills }: PendingBillsProps) {
  const pendingCount = bills.filter((b) => b.status === 'pending' || b.status === 'overdue').length;
  const pendingAmount = bills
    .filter((b) => b.status === 'pending' || b.status === 'overdue')
    .reduce((sum, b) => sum + (b.finalAmount - (b.paidAmount || 0)), 0);

  return (
    <Card
      className={cn(
        'animate-fade-in-up opacity-0 stagger-2',
        'bg-gradient-to-br from-orange-500 to-orange-600 text-white border-0'
      )}
    >
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="warning" className="bg-white/20 text-white">
                待处理
              </Badge>
              <span className="text-white/80 text-sm">待支付账单</span>
            </div>
            <p className="text-3xl font-bold number-font">{pendingCount} 笔</p>
            <p className="text-white/70 text-sm mt-1">
              待付金额: ¥{pendingAmount.toLocaleString()}
            </p>
          </div>
          <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center">
            <DollarSign className="w-8 h-8 text-white" />
          </div>
        </div>
        <Button
          variant="secondary"
          size="sm"
          className="mt-4 w-full bg-white/20 text-white hover:bg-white/30 border-0"
        >
          立即处理
        </Button>
      </CardContent>
    </Card>
  );
}

export default PendingBills;
