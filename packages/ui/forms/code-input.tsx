'use client';

import {
  useEffect,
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
  const valueRef = useRef(value);
  const cells = Array.from({ length }, (_, index) => value[index] ?? '');
  const state = invalid ? 'invalid' : 'default';

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  const focusCell = (index: number) => {
    cellRefs.current[Math.min(Math.max(index, 0), length - 1)]?.focus();
  };

  const commitValue = (nextValue: string) => {
    valueRef.current = nextValue;
    onChange(nextValue);
  };

  const removeDigitAt = (index: number) => {
    const current = valueRef.current;

    commitValue(current.slice(0, index) + current.slice(index + 1));
  };

  const handleChange = (
    index: number,
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const digit = event.target.value.replace(/\D/g, '').slice(-1);

    if (!digit) return;

    const current = valueRef.current;

    commitValue(
      (current.slice(0, index) + digit + current.slice(index + 1)).slice(
        0,
        length,
      ),
    );
    focusCell(index + 1);
  };

  const handleKeyDown = (
    index: number,
    event: KeyboardEvent<HTMLInputElement>,
  ) => {
    if (event.key === 'Backspace') {
      event.preventDefault();

      if (valueRef.current[index]) {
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

    commitValue(pasted);
    focusCell(pasted.length);
  };

  const handleFocus = (index: number, event: FocusEvent<HTMLInputElement>) => {
    if (index > valueRef.current.length) {
      focusCell(valueRef.current.length);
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
