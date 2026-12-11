'use client';

import {
  useRef,
  type ChangeEvent,
  type ClipboardEvent,
  type FocusEvent,
  type KeyboardEvent,
} from 'react';

export interface CodeInputProps {
  value: string;
  label: string;
  length?: number;
  disabled?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
  onChange: (value: string) => void;
}

const cellBaseClassName =
  'h-12 min-w-0 max-w-11 flex-1 rounded-xl border bg-surface-subtle text-center text-lg font-semibold text-text-primary outline-none transition-[border-color,box-shadow,background-color] duration-150 ease-in hover:border-border-strong focus:bg-surface focus:shadow-focus disabled:cursor-not-allowed disabled:opacity-60';

const cellStateClasses = {
  default: 'border-border focus:border-brand-500',
  invalid: 'border-feedback-danger focus:border-feedback-danger',
};

export function CodeInput({
  value,
  label,
  length = 6,
  disabled = false,
  invalid = false,
  autoFocus = false,
  onChange,
}: CodeInputProps) {
  const cellRefs = useRef<Array<HTMLInputElement | null>>([]);
  const cells = Array.from({ length }, (_, index) => value[index] ?? '');
  const state = invalid ? 'invalid' : 'default';

  const focusCell = (index: number) => {
    cellRefs.current[Math.min(Math.max(index, 0), length - 1)]?.focus();
  };

  const removeDigitAt = (index: number) => {
    onChange(value.slice(0, index) + value.slice(index + 1));
  };

  const handleChange = (
    index: number,
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const digit = event.target.value.replace(/\D/g, '').slice(-1);

    if (!digit) return;

    onChange(
      (value.slice(0, index) + digit + value.slice(index + 1)).slice(0, length),
    );
    focusCell(index + 1);
  };

  const handleKeyDown = (
    index: number,
    event: KeyboardEvent<HTMLInputElement>,
  ) => {
    if (event.key === 'Backspace') {
      event.preventDefault();

      if (cells[index]) {
        removeDigitAt(index);
      } else if (index > 0) {
        removeDigitAt(index - 1);
        focusCell(index - 1);
      }
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focusCell(index - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      focusCell(index + 1);
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pasted = event.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, length);

    if (!pasted) return;

    onChange(pasted);
    focusCell(pasted.length);
  };

  const handleFocus = (index: number, event: FocusEvent<HTMLInputElement>) => {
    if (index > value.length) {
      focusCell(value.length);
      return;
    }

    event.target.select();
  };

  return (
    <div
      role="group"
      aria-label={label}
      className="flex w-full justify-center gap-2"
    >
      {cells.map((digit, index) => (
        <input
          key={index}
          ref={(element) => {
            cellRefs.current[index] = element;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={1}
          value={digit}
          disabled={disabled}
          autoFocus={autoFocus && index === 0}
          aria-label={`Digit ${index + 1} of ${length}`}
          aria-invalid={invalid || undefined}
          className={[cellBaseClassName, cellStateClasses[state]].join(' ')}
          onChange={(event) => handleChange(index, event)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={handlePaste}
          onFocus={(event) => handleFocus(index, event)}
        />
      ))}
    </div>
  );
}
