'use client';

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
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
import { Badge, Button, Card, Input } from '@intellisupport/ui';
import {
  fallbackStoreDescription,
  featuredStores,
  visitStatus,
  type StoreCategory,
} from '@/sample/stores';
import type { StoreSearchResult } from '@/services/store/types';

interface HomePageProps {
  onSearchStores: (query: string) => Promise<StoreSearchResult[]>;
}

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

export function HomePage({ onSearchStores }: HomePageProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [selectedStore, setSelectedStore] = useState<string | null>(null);
  const [selectedStoreSlug, setSelectedStoreSlug] = useState<string | null>(
    null,
  );
  const [selectedStoreDescription, setSelectedStoreDescription] = useState('');
  const [searchResults, setSearchResults] = useState<StoreSearchResult[]>([]);
  const [searchError, setSearchError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const normalizedQuery = query.trim();

    if (!normalizedQuery) {
      return;
    }

    let isActive = true;

    const timeout = window.setTimeout(async () => {
      try {
        const results = await onSearchStores(normalizedQuery);

        if (isActive) {
          setSearchResults(results.slice(0, 3));
          setSearchError('');
          setHasSearched(true);
        }
      } catch (cause) {
        if (isActive) {
          setSearchResults([]);
          setSearchError(
            cause instanceof Error
              ? cause.message
              : 'Unable to search stores. Please try again.',
          );
          setHasSearched(true);
        }
      }
    }, 300);

    return () => {
      isActive = false;
      window.clearTimeout(timeout);
    };
  }, [query, onSearchStores]);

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

  const confirmStore = (store: StoreSearchResult) => {
    setQuery(store.name);
    setSelectedStore(store.name);
    setSelectedStoreSlug(store.slug);
    setSelectedStoreDescription(store.description);
    setSearchResults([]);
    setSearchError('');
    setHasSearched(false);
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

    const matchingStore =
      searchResults.find(
        (store) => store.name.trim().toLowerCase() === name.toLowerCase(),
      ) ?? (searchResults.length === 1 ? searchResults[0] : null);

    if (matchingStore) {
      confirmStore(matchingStore);
      return;
    }

    if (searchError) {
      setError(searchError);
      return;
    }

    if (searchResults.length > 1) {
      setError('Select a store from the search results.');
      inputRef.current?.focus();
      return;
    }

    if (hasSearched) {
      setError('No stores found matching your search.');
      inputRef.current?.focus();
      return;
    }

    setError('Store search is still in progress. Please try again.');
    inputRef.current?.focus();
  };

  const handleQueryChange = (event: ChangeEvent<HTMLInputElement>) => {
    setQuery(event.target.value);
    setSelectedStore(null);
    setSelectedStoreSlug(null);
    setSelectedStoreDescription('');
    setSearchResults([]);
    setSearchError('');
    setHasSearched(false);
    setError('');
  };

  const handleClear = () => {
    setQuery('');
    setSelectedStore(null);
    setSelectedStoreSlug(null);
    setSelectedStoreDescription('');
    setSearchResults([]);
    setSearchError('');
    setHasSearched(false);
    setError('');
    inputRef.current?.focus();
  };

  return (
    <main className="flex-1">
      <section className="mx-auto flex max-w-3xl flex-col items-center px-6 pt-16 pb-20 text-center sm:pt-20">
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

          {hasSearched && query.trim() && !selectedStore && (
            <div
              role="listbox"
              aria-label="Store search results"
              className="mt-3 overflow-hidden rounded-xl border border-brand-200 bg-white"
            >
              {searchError ? (
                <p
                  role="alert"
                  className="px-4 py-3 text-sm text-text-secondary"
                >
                  {searchError}
                </p>
              ) : searchResults.length > 0 ? (
                searchResults.map((store) => (
                  <button
                    key={store.id}
                    type="button"
                    role="option"
                    aria-selected={false}
                    onClick={() => confirmStore(store)}
                    className="flex w-full flex-col items-start gap-1 px-4 py-3 text-left transition-colors hover:bg-brand-50 focus-visible:bg-brand-50 focus-visible:outline-none"
                  >
                    <span className="font-semibold text-text-primary">
                      {store.name}
                    </span>
                    <span className="text-sm leading-relaxed text-text-secondary">
                      {store.description}
                    </span>
                  </button>
                ))
              ) : (
                <p className="px-4 py-3 text-sm text-text-secondary">
                  No stores found.
                </p>
              )}
            </div>
          )}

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
                    <Badge size="small" variant="active" className="shrink-0">
                      {visitStatus.statusLabel}
                    </Badge>
                  </div>

                  <p className="mt-1 text-sm leading-relaxed text-text-secondary">
                    {selectedStoreDescription ||
                      selectedDetails?.description ||
                      fallbackStoreDescription}
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => {
                  if (selectedStoreSlug) {
                    navigateToStore(selectedStoreSlug);
                  }
                }}
                className="w-full shrink-0 sm:w-auto"
              >
                Select Store
              </Button>
            </div>
          )}
        </Card>
      </section>

      <section className="client-container ui-divider-border-t relative py-24">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-widest text-brand-600 uppercase">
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
                    'flex h-full flex-col p-6 transition duration-200 ease-in-out hover:-translate-y-0.5 hover:shadow-auth-card',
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

                    <Badge size="small" variant="muted">
                      {store.category}
                    </Badge>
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
