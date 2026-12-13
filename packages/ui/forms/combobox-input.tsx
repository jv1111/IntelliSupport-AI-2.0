'use client';

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from 'react';
import { Check, ChevronDown } from 'lucide-react';

import { Card } from '../display/card';
import { Input, type InputProps } from './input';

export interface ComboboxOption {
  value: string;
  label: string;
}

export type ComboboxInputVariant = 'default' | 'editable-search';

export interface ComboboxInputProps extends Omit<
  InputProps,
  'value' | 'onChange' | 'onClick' | 'onKeyDown' | 'role' | 'trailingAdornment'
> {
  options: readonly ComboboxOption[];
  value: string;
  onValueChange: (value: string) => void;
  onOptionSelect?: (option: ComboboxOption) => void;
  variant?: ComboboxInputVariant;
  invalidOptionMessage?: string;
}

export function ComboboxInput({
  options,
  value,
  onValueChange,
  onOptionSelect,
  variant = 'default',
  invalidOptionMessage = 'Select an option from the available suggestions.',
  id,
  error,
  onBlur,
  onInvalid,
  containerClassName,
  ...inputProps
}: ComboboxInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const listboxId = `${inputId}-listbox`;
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [hasBlurred, setHasBlurred] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const filteredOptions = useMemo(() => {
    const query = value.trim().toLowerCase();
    const isExactMatch = options.some((option) =>
      [option.label, option.value].some(
        (candidate) => candidate.trim().toLowerCase() === query,
      ),
    );

    if (!query || isExactMatch) {
      return options;
    }

    return options.filter((option) =>
      [option.label, option.value].some((candidate) =>
        candidate.toLowerCase().includes(query),
      ),
    );
  }, [options, value]);

  const normalizedValue = value.trim().toLowerCase();

  const isExactMatch = options.some((option) =>
    [option.label, option.value].some(
      (candidate) => candidate.trim().toLowerCase() === normalizedValue,
    ),
  );

  const validationMessage =
    variant === 'editable-search' && (!normalizedValue || !isExactMatch)
      ? invalidOptionMessage
      : undefined;

  const isListVisible = isOpen && filteredOptions.length > 0;

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isOpen]);

  useEffect(() => {
    inputRef.current?.setCustomValidity(validationMessage ?? '');
  }, [validationMessage]);

  const selectOption = (option: ComboboxOption) => {
    onValueChange(option.label);
    onOptionSelect?.(option);
    setIsOpen(false);
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onValueChange(event.target.value);
    setIsOpen(true);
    setActiveIndex(-1);
  };

  const handleToggle = () => {
    setIsOpen((previous) => !previous);
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setIsOpen(true);
        setActiveIndex((previous) =>
          filteredOptions.length === 0
            ? -1
            : (previous + 1) % filteredOptions.length,
        );
        break;
      case 'ArrowUp':
        event.preventDefault();
        setIsOpen(true);
        setActiveIndex((previous) =>
          previous <= 0 ? filteredOptions.length - 1 : previous - 1,
        );
        break;
      case 'Enter': {
        const activeOption = filteredOptions[activeIndex];

        if (isListVisible && activeOption) {
          event.preventDefault();
          selectOption(activeOption);
        }
        break;
      }
      case 'Escape':
        if (isOpen) {
          event.preventDefault();
          setIsOpen(false);
          setActiveIndex(-1);
        }
        break;
      case 'Tab':
        setIsOpen(false);
        setActiveIndex(-1);
        break;
    }
  };

  return (
    <div
      ref={containerRef}
      className={['relative', containerClassName].filter(Boolean).join(' ')}
    >
      <Input
        {...inputProps}
        ref={inputRef}
        id={inputId}
        value={value}
        error={
          error ??
          (variant === 'editable-search' && hasBlurred
            ? validationMessage
            : undefined)
        }
        onBlur={(event) => {
          if (variant === 'editable-search') {
            setHasBlurred(true);
          }

          onBlur?.(event);
        }}
        onInvalid={(event) => {
          setHasBlurred(true);
          onInvalid?.(event);
        }}
        autoComplete="off"
        role="combobox"
        aria-expanded={isListVisible}
        aria-autocomplete="list"
        aria-controls={isListVisible ? listboxId : undefined}
        aria-activedescendant={
          isListVisible && activeIndex >= 0
            ? `${listboxId}-${activeIndex}`
            : undefined
        }
        onChange={handleChange}
        onClick={() => setIsOpen(true)}
        onKeyDown={handleKeyDown}
        trailingAdornment={
          <button
            type="button"
            tabIndex={-1}
            aria-label={isListVisible ? 'Hide options' : 'Show options'}
            onClick={handleToggle}
            className="flex items-center text-text-subtle"
          >
            <ChevronDown
              size={16}
              aria-hidden="true"
              className={[
                'shrink-0 transition-transform duration-150',
                isListVisible ? 'rotate-180' : '',
              ].join(' ')}
            />
          </button>
        }
      />

      {isListVisible && (
        <Card
          variant="panel"
          id={listboxId}
          role="listbox"
          aria-label="Suggestions"
          className="absolute top-full left-0 z-30 mt-1.5 w-full p-1"
        >
          {filteredOptions.map((option, index) => {
            const isSelected = option.label === value;
            const isActive = index === activeIndex;

            return (
              <button
                key={option.value}
                id={`${listboxId}-${index}`}
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={isSelected}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => selectOption(option)}
                className={[
                  'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm font-medium transition-colors duration-150 outline-none',
                  isSelected || isActive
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
