'use client';

import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  BookOpen,
  Coffee,
  Search,
  ShoppingCart,
  Smartphone,
  Store,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Badge, Button, Card, Input, SmallBadge } from '@intellisupport/ui';
import {
  fallbackStoreDescription,
  featuredStores,
  popularStores,
  visitStatus,
  type StoreCategory,
} from '@/sample/stores';

const categoryStyles: Record<
  StoreCategory,
  { icon: LucideIcon; iconWrapper: string }
> = {
  Grocery: {
    icon: ShoppingCart,
    iconWrapper: 'bg-brand-50 text-brand-600',
  },
  Electronics: {
    icon: Smartphone,
    iconWrapper: 'bg-brand-50 text-brand-600',
  },
  Cafe: {
    icon: Coffee,
    iconWrapper: 'bg-brand-50 text-brand-600',
  },
  Books: {
    icon: BookOpen,
    iconWrapper: 'bg-brand-50 text-brand-600',
  },
};

export default function Home() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [selectedStore, setSelectedStore] = useState<string | null>(null);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const navigateToStore = (name: string) => {
    window.sessionStorage.setItem('selectedStoreName', name);
    window.dispatchEvent(new Event('selected-store-change'));
    router.push(`/store/${encodeURIComponent(name)}`);
  };

  const selectedDetails = featuredStores.find(
    (store) => store.name === selectedStore,
  );
  const SelectedIcon = selectedDetails
    ? categoryStyles[selectedDetails.category].icon
    : Store;

  const confirmStore = (name: string) => {
    setQuery(name);
    setSelectedStore(name);
    setError('');
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = query.trim();

    if (!name) {
      setError('Please enter the store you would like to visit.');
      inputRef.current?.focus();
      return;
    }

    confirmStore(name);
  };

  const handleQueryChange = (event: ChangeEvent<HTMLInputElement>) => {
    setQuery(event.target.value);
    setSelectedStore(null);
    setError('');
  };

  const handleClear = () => {
    setQuery('');
    setSelectedStore(null);
    setError('');
    inputRef.current?.focus();
  };

  const handlePopularSelect = (name: string) => {
    setQuery(name);
    setSelectedStore(null);
    setError('');
    inputRef.current?.focus();
  };

  return (
    <main className="relative flex-1 overflow-hidden bg-canvas">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-160 bg-[radial-gradient(60%_60%_at_75%_0%,var(--color-brand-soft),transparent),radial-gradient(40%_50%_at_10%_20%,var(--color-brand-soft),transparent)]"
      />

      <section className="relative mx-auto flex max-w-3xl flex-col items-center px-6 pt-16 pb-20 text-center sm:pt-20">
        <Badge variant="accent" className="mb-0 px-3.5 py-1.5">
          Instant In-Store Visit Concierge
        </Badge>

        <h1 className="mt-6 text-5xl font-extrabold tracking-tight text-text-primary sm:text-6xl">
          Discover &amp; Visit Your
          <span className="block bg-linear-to-r from-brand-600 to-brand-700 bg-clip-text text-transparent">
            Favorite Stores
          </span>
        </h1>

        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-text-secondary">
          Enter your destination below to check store readiness, reserve your
          visit pass, and get instant directions to any retail spot in town.
        </p>

        <Card className="mt-12 w-full p-6 text-left shadow-auth-card sm:p-8">
          <form onSubmit={handleSubmit} noValidate>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
              <Input
                ref={inputRef}
                id="store-name"
                label="Which store would you like to visit?"
                labelAction={
                  <span className="text-xs font-medium text-text-subtle">
                    Required
                  </span>
                }
                size="lg"
                containerClassName="min-w-0 flex-1"
                leadingIcon={<Store className="h-5 w-5 text-text-subtle" />}
                trailingAdornment={
                  query ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={handleClear}
                      aria-label="Clear store name"
                      className="text-text-subtle hover:text-text-primary"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  ) : undefined
                }
                value={query}
                onChange={handleQueryChange}
                placeholder="e.g., Target, Whole Foods, Blue Bottle Coffee"
                autoComplete="off"
                error={error || undefined}
              />

              <Button
                type="submit"
                size="lg"
                rightIcon={<Search className="h-4 w-4" aria-hidden="true" />}
                className="shrink-0 sm:mt-7"
              >
                Find Store
              </Button>
            </div>
          </form>

          <div className="mt-8 flex flex-wrap items-center gap-2.5 border-t border-border-subtle pt-6">
            <span className="text-xs font-semibold text-text-subtle">
              Popular right now:
            </span>

            {popularStores.map((name) => (
              <Button
                key={name}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handlePopularSelect(name)}
                className="rounded-full bg-surface-muted text-text-label hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700"
              >
                {name}
              </Button>
            ))}
          </div>

          {selectedStore && (
            <div
              role="status"
              className="mt-6 flex flex-col gap-4 rounded-2xl border border-brand-200 bg-brand-50 p-5 sm:flex-row sm:items-center sm:gap-6"
            >
              <div className="flex min-w-0 flex-1 items-start gap-4">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-text-inverse">
                  <SelectedIcon className="h-5 w-5" aria-hidden="true" />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2.5">
                    <p className="min-w-0 truncate text-xl font-bold text-text-primary">
                      {selectedStore}
                    </p>
                    <SmallBadge variant="active" className="shrink-0">
                      {visitStatus.statusLabel}
                    </SmallBadge>
                  </div>

                  <p className="mt-1 text-sm leading-relaxed text-text-secondary">
                    {selectedDetails?.description ?? fallbackStoreDescription}
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => navigateToStore(selectedStore)}
                className="w-full shrink-0 sm:w-auto"
              >
                Select Store
              </Button>
            </div>
          )}
        </Card>
      </section>

      <section className="relative mx-auto max-w-6xl border-t border-border-subtle px-6 py-24">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-brand-600 uppercase">
              Curated Spotlight
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-text-primary">
              Featured Destinations
            </h2>
          </div>

          <p className="max-w-sm text-sm leading-relaxed text-text-muted">
            Click any featured location below to automatically load it into your
            visit planner above.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featuredStores.map((store) => {
            const { icon: Icon, iconWrapper } = categoryStyles[store.category];
            const isSelected = selectedStore === store.name;

            return (
              <article key={store.id}>
                <Card
                  className={[
                    'flex h-full flex-col p-6 transition-[border-color,box-shadow,translate] duration-200 ease-in-out hover:-translate-y-0.5 hover:shadow-auth-card',
                    isSelected ? 'border-brand-300' : '',
                  ].join(' ')}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className={[
                        'inline-flex h-11 w-11 items-center justify-center rounded-xl',
                        iconWrapper,
                      ].join(' ')}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>

                    <SmallBadge variant="muted">{store.category}</SmallBadge>
                  </div>

                  <h3
                    className={[
                      'mt-5 text-lg font-bold',
                      isSelected ? 'text-brand-600' : 'text-text-primary',
                    ].join(' ')}
                  >
                    {store.name}
                  </h3>

                  <p className="mt-2 flex-1 text-sm leading-relaxed text-text-secondary">
                    {store.description}
                  </p>

                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    fullWidth
                    onClick={() => navigateToStore(store.name)}
                    className="mt-6"
                  >
                    Select Store
                  </Button>
                </Card>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
