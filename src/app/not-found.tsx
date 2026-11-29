import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="site-shell bg-linear-to-b from-fill to-surface text-ink">
      <div className="mx-auto max-w-4xl px-5 py-20 sm:px-8 sm:py-28">
        <div className="bench-panel p-6 sm:p-10">
          <p className="mb-3 font-scientific text-sm text-accent">404 · Page not found</p>
          <h1 className="max-w-xl text-4xl font-semibold tracking-tight sm:text-5xl">
            This page died at Thermopylae.
          </h1>
          <Link href="/"
            className="mt-8 inline-flex min-h-11 items-center rounded-lg bg-accent px-4 font-semibold text-surface focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
            Return to the line <span className="ml-2" aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </main>
  )
}
