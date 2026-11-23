import { getBuildInfo } from "@/lib/build-info";

/**
 * Phase 0 walking skeleton.
 *
 * Deliberately undesigned: Phase 1 establishes the visual language with the
 * unslop skill before any page is built (docs/14 Phase 1). This page exists to
 * prove the deployment path end to end — it renders on the host, over HTTPS,
 * from the standalone bundle, and links to the health check.
 */
export default function HomePage() {
  const build = getBuildInfo();

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center px-4 py-16">
      <p className="font-mono text-xs tracking-[0.08em] text-ink-3 uppercase">Phase 0 · skeleton</p>

      <h1 className="mt-3 text-4xl font-bold tracking-tight text-ink sm:text-5xl">
        Your Company Ltd
      </h1>

      <p className="mt-4 max-w-[68ch] text-ink-2">
        Foundation and walking skeleton. The design system arrives in Phase 1, the section library
        in Phase 2, and the public pages in Phase 3.
      </p>

      <dl className="mt-10 grid grid-cols-1 gap-px border border-rule bg-rule sm:grid-cols-3">
        <div className="bg-paper p-4">
          <dt className="font-mono text-xs tracking-[0.08em] text-ink-3 uppercase">Version</dt>
          <dd className="mt-1 font-mono text-sm text-ink">{build.version}</dd>
        </div>
        <div className="bg-paper p-4">
          <dt className="font-mono text-xs tracking-[0.08em] text-ink-3 uppercase">Commit</dt>
          <dd className="mt-1 font-mono text-sm text-ink">{build.commit}</dd>
        </div>
        <div className="bg-paper p-4">
          <dt className="font-mono text-xs tracking-[0.08em] text-ink-3 uppercase">Built</dt>
          <dd className="mt-1 font-mono text-sm text-ink">{build.builtAt}</dd>
        </div>
      </dl>

      <p className="mt-8">
        <a
          className="text-brand underline underline-offset-4 hover:no-underline"
          href="/api/health"
          rel="nofollow"
        >
          Check database health
        </a>
      </p>
    </main>
  );
}
