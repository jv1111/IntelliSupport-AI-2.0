import { forwardRef, type ComponentPropsWithoutRef } from 'react';

export type CardProps = ComponentPropsWithoutRef<'div'>;

const baseClassName = 'rounded-3xl border border-border-subtle bg-surface';

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { className, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={[baseClassName, className].filter(Boolean).join(' ')}
      {...props}
    />
  );
});
