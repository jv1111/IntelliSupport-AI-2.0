export interface NotFoundPageProps {
  homeHref?: string;
  homeLabel?: string;
}

export function NotFoundPage({
  homeHref = '/',
  homeLabel = 'Back to home',
}: NotFoundPageProps) {
  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-canvas px-6 py-16 text-center text-text-primary">
      <div className="flex w-full max-w-xl flex-col items-center">
        <p className="text-8xl leading-none font-extrabold tracking-tight text-brand-600 sm:text-9xl">
          404
        </p>

        <h1 className="mt-6 text-3xl font-bold tracking-tight sm:text-4xl">
          Page not found
        </h1>

        <p className="mt-4 max-w-md text-base leading-7 text-text-secondary">
          The page you are looking for does not exist or may have been moved.
        </p>

        <a
          href={homeHref}
          className="mt-8 inline-flex items-center justify-center rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white shadow-brand transition-colors hover:bg-brand-700 focus-visible:ring-4 focus-visible:ring-brand-200 focus-visible:outline-none"
        >
          {homeLabel}
        </a>
      </div>
    </main>
  );
}
