'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { Card, Input } from '@intellisupport/ui';
import { priceSortOptions, type PriceSort } from '@/lib/product-filter';

export interface PriceFilterProps {
  sort: PriceSort;
  onSortChange: (sort: PriceSort) => void;
  minPrice: string;
  onMinPriceChange: (value: string) => void;
  maxPrice: string;
  onMaxPriceChange: (value: string) => void;
}

function PriceSortDropdown({
  sort,
  onSortChange,
}: Pick<PriceFilterProps, 'sort' | 'onSortChange'>) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const selectedLabel =
    priceSortOptions.find((option) => option.value === sort)?.label ??
    'Sort by price';

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (!dropdownRef.current?.contains(event.target as Node)) {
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
    <div ref={dropdownRef} className="relative w-full sm:w-48">
      <button
        ref={triggerRef}
        type="button"
        aria-label="Sort by price"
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
        <span className="truncate">{selectedLabel}</span>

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
          aria-label="Price sort options"
          className="absolute top-full left-0 z-30 mt-1.5 w-full p-1"
        >
          {priceSortOptions.map((option) => {
            const isSelected = option.value === sort;

            return (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={isSelected}
                onClick={() => {
                  onSortChange(option.value);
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

export function PriceFilter({
  sort,
  onSortChange,
  minPrice,
  onMinPriceChange,
  maxPrice,
  onMaxPriceChange,
}: PriceFilterProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <PriceSortDropdown sort={sort} onSortChange={onSortChange} />

      <div className="flex items-center gap-2">
        <Input
          size="sm"
          type="number"
          min={0}
          inputMode="numeric"
          value={minPrice}
          onChange={(event) => onMinPriceChange(event.target.value)}
          placeholder="Min"
          aria-label="Minimum price"
          containerClassName="w-24"
        />
        <span aria-hidden="true" className="text-text-subtle">
          –
        </span>
        <Input
          size="sm"
          type="number"
          min={0}
          inputMode="numeric"
          value={maxPrice}
          onChange={(event) => onMaxPriceChange(event.target.value)}
          placeholder="Max"
          aria-label="Maximum price"
          containerClassName="w-24"
        />
      </div>
    </div>
  );
}
