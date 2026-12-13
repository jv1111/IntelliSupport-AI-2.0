import { ImageIcon, Plus } from 'lucide-react';

export interface ImagePlaceholderProps {
  title?: string;
  description?: string;
  className?: string;
  onClick?: () => void;
}

const baseClasses =
  'absolute inset-0 flex flex-col items-center justify-center bg-linear-to-br from-brand-500 to-purple-500 px-6 text-center text-white';

const interactiveClasses =
  'cursor-pointer transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white';

export function ImagePlaceholder({
  title = 'No image uploaded',
  description = 'Upload a photo to showcase this product',
  className,
  onClick,
}: ImagePlaceholderProps) {
  const classes = [baseClasses, onClick && interactiveClasses, className]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      <span className="relative">
        <span
          aria-hidden="true"
          className="absolute inset-0 -translate-x-2 -translate-y-1 -rotate-6 rounded-2xl bg-white/20"
        />
        <span className="relative flex size-20 items-center justify-center rounded-2xl bg-white/25 shadow-lg backdrop-blur-sm">
          <ImageIcon size={40} aria-hidden="true" />
        </span>
        <span className="absolute -right-3 -bottom-3 flex size-8 items-center justify-center rounded-full bg-white text-brand-600 shadow-md">
          <Plus size={18} aria-hidden="true" />
        </span>
      </span>
      <span className="mt-6 block text-lg font-bold">{title}</span>
      <span className="mt-1 block text-sm text-white/80">{description}</span>
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={classes}>
        {content}
      </button>
    );
  }

  return <div className={classes}>{content}</div>;
}
