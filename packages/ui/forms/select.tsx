'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

import { Card } from '../display/card';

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
  prefix?: string;
}

export function Select<Value extends string>({
  ariaLabel,
  options,
  value,
  onValueChange,
  className,
  prefix,
}: SelectProps<Value>) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const selectedLabel =
    options.find((option) => option.value === value)?.label ?? ariaLabel;

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div
      ref={containerRef}
      className={['relative', className].filter(Boolean).join(' ')}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((previous) => !previous)}
        className={[
          'flex h-10 w-full items-center justify-between gap-2 rounded-xl border px-3 text-left text-sm text-text-primary transition-[border-color,box-shadow,background-color] duration-150 ease-in outline-none',
          isOpen
            ? 'border-brand-500 bg-surface'
            : 'border-border bg-surface-subtle hover:border-border-strong focus:border-brand-500 focus:bg-surface',
          'focus-visible:ring-2 focus-visible:ring-brand-500/30',
        ].join(' ')}
      >
        <span className="truncate">
          {prefix && <span className="text-text-muted">{prefix}: </span>}
          {selectedLabel}
        </span>

        <ChevronDown
          size={16}
          aria-hidden="true"
          className={[
            'shrink-0 text-text-subtle transition-transform duration-150',
            isOpen ? 'rotate-180' : '',
          ].join(' ')}
        />
      </button>

      {isOpen && (
        <Card
          variant="panel"
          role="menu"
          aria-label={`${ariaLabel} options`}
          className="absolute top-full left-0 z-30 mt-1.5 w-full p-1"
        >
          {options.map((option) => {
            const isSelected = option.value === value;

            return (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={isSelected}
                onClick={() => {
                  onValueChange(option.value);
                  setIsOpen(false);
                  triggerRef.current?.focus();
                }}
                className={[
                  'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-brand-500/30 focus-visible:outline-none',
                  isSelected
                    ? 'bg-surface-subtle text-text-primary'
                    : 'text-text-secondary hover:bg-surface-subtle hover:text-text-primary',
                ].join(' ')}
              >
                <span>{option.label}</span>

                {isSelected && (
                  <Check
                    size={15}
                    aria-hidden="true"
                    className="shrink-0 text-text-subtle"
                  />
                )}
              </button>
            );
          })}
        </Card>
      )}
    </div>
  );
}
