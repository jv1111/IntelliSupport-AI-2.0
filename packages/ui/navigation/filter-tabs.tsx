'use client';

import { useRef, type KeyboardEvent, type ReactNode } from 'react';

export interface FilterTabOption<Value extends string = string> {
  value: Value;
  label: ReactNode;
  count?: number;
}

export interface FilterTabsProps<Value extends string = string> {
  ariaLabel: string;
  options: readonly FilterTabOption<Value>[];
  value: Value;
  onValueChange: (value: Value) => void;
  className?: string;
}

export function FilterTabs<Value extends string>({
  ariaLabel,
  options,
  value,
  onValueChange,
  className,
}: FilterTabsProps<Value>) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function handleKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) {
    let nextIndex: number;

    switch (event.key) {
      case 'ArrowRight':
        nextIndex = (currentIndex + 1) % options.length;
        break;
      case 'ArrowLeft':
        nextIndex = (currentIndex - 1 + options.length) % options.length;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = options.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    onValueChange(options[nextIndex].value);
    buttonRefs.current[nextIndex]?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={[
        'flex w-fit max-w-full items-center gap-0.5 overflow-x-auto rounded-xl bg-surface-muted p-1',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {options.map((option, index) => {
        const isSelected = value === option.value;

        return (
          <button
            key={option.value}
            ref={(element) => {
              buttonRefs.current[index] = element;
            }}
            type="button"
            role="tab"
            aria-selected={isSelected}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onValueChange(option.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={[
              'shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-brand-500/30 focus-visible:outline-none',
              isSelected
                ? 'bg-surface text-text-primary shadow-sm'
                : 'text-text-secondary hover:text-text-primary',
            ].join(' ')}
          >
            {option.label}
            {option.count !== undefined && ` (${option.count})`}
          </button>
        );
      })}
    </div>
  );
}
