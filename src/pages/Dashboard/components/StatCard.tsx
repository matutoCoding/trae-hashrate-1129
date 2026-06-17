import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/Card';
import { cn } from '@/lib/utils';

function AnimatedNumber({ value, prefix = '' }: { value: number; prefix?: string }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const duration = 1000;
    const steps = 30;
    const increment = value / steps;
    let current = 0;
    const timer = setInterval(() => {
      current += increment;
      if (current >= value) {
        setDisplay(value);
        clearInterval(timer);
      } else {
        setDisplay(Math.floor(current));
      }
    }, duration / steps);
    return () => clearInterval(timer);
  }, [value]);

  return (
    <span className="number-font">
      {prefix}
      {display.toLocaleString()}
    </span>
  );
}

export interface StatCardProps {
  title: string;
  value: number;
  icon: React.ElementType;
  prefix?: string;
  color: string;
  delay: string;
}

export function StatCard({ title, value, icon: Icon, prefix, color, delay }: StatCardProps) {
  return (
    <Card
      className={cn(
        'animate-fade-in-up opacity-0',
        delay,
        'hover:-translate-y-1 transition-transform duration-300'
      )}
    >
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500 mb-1">{title}</p>
            <p className="text-3xl font-bold text-gray-900">
              <AnimatedNumber value={value} prefix={prefix} />
            </p>
          </div>
          <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center', color)}>
            <Icon className="w-6 h-6 text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default StatCard;
