import { Fragment, useState, useMemo } from 'react';
import { Listbox, Transition } from '@headlessui/react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  options: SelectOption[];
  value: string | string[];
  onChange: (value: string | string[]) => void;
  placeholder?: string;
  label?: string;
  multiple?: boolean;
  searchable?: boolean;
  className?: string;
  disabled?: boolean;
}

export function Select({
  options,
  value,
  onChange,
  placeholder = '请选择',
  label,
  multiple = false,
  searchable = false,
  className,
  disabled = false,
}: SelectProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredOptions = useMemo(() => {
    if (!searchable || !searchQuery) return options;
    return options.filter((opt) =>
      opt.label.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [options, searchQuery, searchable]);

  const getDisplayText = () => {
    if (multiple && Array.isArray(value)) {
      if (value.length === 0) return placeholder;
      if (value.length === 1) {
        const selected = options.find((opt) => opt.value === value[0]);
        return selected?.label || placeholder;
      }
      return `已选择 ${value.length} 项`;
    }
    if (!multiple && typeof value === 'string') {
      const selected = options.find((opt) => opt.value === value);
      return selected?.label || placeholder;
    }
    return placeholder;
  };

  const handleSelect = (optionValue: string) => {
    if (multiple && Array.isArray(value)) {
      if (value.includes(optionValue)) {
        onChange(value.filter((v) => v !== optionValue));
      } else {
        onChange([...value, optionValue]);
      }
    } else {
      onChange(optionValue);
    }
  };

  const handleRemove = (e: React.MouseEvent, optionValue: string) => {
    e.stopPropagation();
    if (multiple && Array.isArray(value)) {
      onChange(value.filter((v) => v !== optionValue));
    }
  };

  return (
    <div className={cn('w-full', className)}>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          {label}
        </label>
      )}
      <Listbox
        value={value}
        onChange={handleSelect}
        disabled={disabled}
        multiple={multiple}
      >
        <div className="relative">
          <Listbox.Button
            className={cn(
              'w-full px-4 py-2.5 rounded-lg border border-gray-300 text-left text-sm bg-white',
              'hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500',
              'transition-all duration-200',
              disabled && 'bg-gray-50 cursor-not-allowed opacity-60',
              multiple && Array.isArray(value) && value.length > 0
                ? 'min-h-[42px]'
                : ''
            )}
          >
            <div className="flex items-center justify-between">
              <div className="flex flex-wrap gap-1">
                {multiple && Array.isArray(value) && value.length > 0 ? (
                  value.slice(0, 2).map((v) => {
                    const opt = options.find((o) => o.value === v);
                    return opt ? (
                      <span
                        key={v}
                        className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary-50 text-primary-700 rounded text-xs"
                      >
                        {opt.label}
                        <button onClick={(e) => handleRemove(e, v)}>
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ) : null;
                  })
                ) : (
                  <span
                    className={cn(
                      'truncate',
                      (!value || (Array.isArray(value) && value.length === 0)) &&
                        'text-gray-400'
                    )}
                  >
                    {getDisplayText()}
                  </span>
                )}
                {multiple && Array.isArray(value) && value.length > 2 && (
                  <span className="text-xs text-gray-500">+{value.length - 2}</span>
                )}
              </div>
              <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />
            </div>
          </Listbox.Button>

          <Transition
            as={Fragment}
            leave="transition ease-in duration-100"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <Listbox.Options className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden max-h-60">
              {searchable && (
                <div className="p-2 border-b border-gray-100">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="搜索..."
                      className="w-full pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
                    />
                  </div>
                </div>
              )}
              <div className="overflow-y-auto max-h-48">
                {filteredOptions.length === 0 ? (
                  <div className="px-4 py-3 text-sm text-gray-500 text-center">
                    暂无选项
                  </div>
                ) : (
                  filteredOptions.map((option) => (
                    <Listbox.Option
                      key={option.value}
                      value={option.value}
                      disabled={option.disabled}
                      className={({ active, selected }) =>
                        cn(
                          'relative px-4 py-2.5 cursor-pointer select-none text-sm',
                          active && 'bg-primary-50',
                          selected && 'bg-primary-50/50',
                          option.disabled && 'opacity-50 cursor-not-allowed'
                        )
                      }
                    >
                      {({ selected }) => (
                        <div className="flex items-center justify-between">
                          <span
                            className={cn(
                              selected ? 'font-medium text-primary-700' : 'text-gray-900'
                            )}
                          >
                            {option.label}
                          </span>
                          {selected && <Check className="w-4 h-4 text-primary-600" />}
                        </div>
                      )}
                    </Listbox.Option>
                  ))
                )}
              </div>
            </Listbox.Options>
          </Transition>
        </div>
      </Listbox>
    </div>
  );
}

export default Select;
