import type { HTMLAttributes } from 'react';

export type DividerOrientation = 'horizontal' | 'vertical';

export interface DividerProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'role'
> {
  orientation?: DividerOrientation;
}

export function Divider({
  orientation = 'horizontal',
  className,
  ...props
}: DividerProps) {
  return (
    <div
      role="separator"
      aria-orientation={orientation}
      className={['ui-divider', `ui-divider-${orientation}`, className]
        .filter(Boolean)
        .join(' ')}
      {...props}
    />
  );
}
