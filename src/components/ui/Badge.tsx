import { cn } from '@/lib/utils';

export type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'gray' | 'orange';

export interface BadgeProps {
  variant?: BadgeVariant;
  dot?: boolean;
  children: React.ReactNode;
  className?: string;
}

const variantClasses: Record<BadgeVariant, { bg: string; text: string; dot: string }> = {
  success: {
    bg: 'bg-green-50 text-green-700',
    text: 'text-green-700',
    dot: 'bg-green-500',
  },
  warning: {
    bg: 'bg-yellow-50 text-yellow-700',
    text: 'text-yellow-700',
    dot: 'bg-yellow-500',
  },
  danger: {
    bg: 'bg-red-50 text-red-700',
    text: 'text-red-700',
    dot: 'bg-red-500',
  },
  info: {
    bg: 'bg-blue-50 text-blue-700',
    text: 'text-blue-700',
    dot: 'bg-blue-500',
  },
  gray: {
    bg: 'bg-gray-100 text-gray-700',
    text: 'text-gray-700',
    dot: 'bg-gray-500',
  },
  orange: {
    bg: 'bg-orange-50 text-orange-700',
    text: 'text-orange-700',
    dot: 'bg-orange-500',
  },
};

export function Badge({ variant = 'gray', dot = false, children, className }: BadgeProps) {
  const classes = variantClasses[variant];

  if (dot) {
    return (
      <span className={cn('inline-flex items-center gap-1.5', classes.text, className)}>
        <span className={cn('w-2 h-2 rounded-full', classes.dot)} />
        <span className="text-sm font-medium">{children}</span>
      </span>
    );
  }

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium',
        classes.bg,
        className
      )}
    >
      {children}
    </span>
  );
}

export default Badge;
