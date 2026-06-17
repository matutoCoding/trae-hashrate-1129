import { cn } from '@/lib/utils';

export type InputType = 'text' | 'number' | 'date' | 'time' | 'email' | 'password';

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  type?: InputType;
  label?: string;
  error?: string;
  prefixIcon?: React.ReactNode;
  suffixIcon?: React.ReactNode;
  wrapperClassName?: string;
}

export function Input({
  type = 'text',
  label,
  error,
  prefixIcon,
  suffixIcon,
  className,
  wrapperClassName,
  disabled,
  ...props
}: InputProps) {
  return (
    <div className={cn('w-full', wrapperClassName)}>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          {label}
        </label>
      )}
      <div className="relative">
        {prefixIcon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
            {prefixIcon}
          </div>
        )}
        <input
          type={type}
          disabled={disabled}
          className={cn(
            'w-full px-4 py-2.5 rounded-lg border text-sm transition-all duration-200',
            'bg-white text-gray-900 placeholder-gray-400',
            'focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500',
            prefixIcon && 'pl-10',
            suffixIcon && 'pr-10',
            error
              ? 'border-red-300 focus:border-red-500 focus:ring-red-200'
              : 'border-gray-300 hover:border-gray-400',
            disabled && 'bg-gray-50 cursor-not-allowed opacity-60',
            className
          )}
          {...props}
        />
        {suffixIcon && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
            {suffixIcon}
          </div>
        )}
      </div>
      {error && <p className="mt-1.5 text-sm text-red-600">{error}</p>}
    </div>
  );
}

export default Input;
