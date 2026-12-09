'use client';

import { ChevronDown } from 'lucide-react';

export interface SelectOption<Value extends string = string> {
  value: Value;
  label: string;
}

export interface SelectProps<Value extends string = string> {
  ariaLabel: string;
  options: readonly SelectOption<Value>[];
  value: Value;
  onValueChange: (value: Value) => void;
  className?: string;
}

export function Select<Value extends string>({
  ariaLabel,
  options,
  value,
  onValueChange,
  className,
}: SelectProps<Value>) {
  return (
    <div className={['relative', className].filter(Boolean).join(' ')}>
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(event) => onValueChange(event.target.value as Value)}
        className="h-10 w-full appearance-none rounded-xl border border-border bg-surface-subtle pr-9 pl-3 text-sm text-text-primary transition-[border-color,box-shadow,background-color] duration-150 ease-in outline-none hover:border-border-strong focus:border-brand-500 focus:bg-surface"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      <ChevronDown
        size={16}
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-text-subtle"
      />
    </div>
  );
}
