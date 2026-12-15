import { useEffect, useState } from "react";
import { useHydrated, useRouterState } from "@tanstack/react-router";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Brand splash shown on the first full page load; hidden after hydration, with a CSS fallback. */
export function SplashScreen() {
  const [phase, setPhase] = useState<"show" | "fade" | "gone">("show");
  useEffect(() => {
    const fade = window.setTimeout(() => setPhase("fade"), 450);
    const gone = window.setTimeout(() => setPhase("gone"), 800);
    return () => {
      window.clearTimeout(fade);
      window.clearTimeout(gone);
    };
  }, []);
  if (phase === "gone") return null;
  return (
    <div
      role="status"
      aria-label="Loading Hindustan Janmat"
      className={cn(
        "splash-fallback fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background transition-opacity duration-300 motion-reduce:transition-none",
        phase === "fade" && "pointer-events-none opacity-0",
      )}
    >
      <div className="h-1 w-16 bg-primary" />
      <p className="mt-5 font-display text-4xl font-bold text-primary sm:text-5xl">
        हिन्दुस्तान जनमत
      </p>
      <p className="mt-2 text-sm font-semibold tracking-[0.35em] text-navy">HINDUSTAN JANMAT</p>
      <p className="mt-4 text-xs text-muted-foreground">Your News. Your Voice. Your Nation.</p>
      <div className="mt-8 h-0.5 w-40 overflow-hidden bg-border">
        <div className="loading-bar h-full w-1/3 bg-primary" />
      </div>
    </div>
  );
}

/** Thin top bar while a page is loading during navigation. */
export function RouteProgress() {
  const hydrated = useHydrated();
  const loading = useRouterState({ select: (s) => s.isLoading });
  if (!hydrated || !loading) return null;
  return (
    <div
      role="progressbar"
      aria-label="Page loading"
      className="fixed inset-x-0 top-0 z-[90] h-0.5 overflow-hidden bg-primary/15"
    >
      <div className="loading-bar h-full w-1/3 bg-primary" />
    </div>
  );
}

export function NewsCardSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="aspect-[16/10] w-full rounded-none" />
      <Skeleton className="h-3 w-20" />
      <Skeleton className="h-5 w-full" />
      <Skeleton className="h-5 w-3/4" />
    </div>
  );
}

/** Public page placeholder used while news pages load. */
export function NewsPageSkeleton() {
  return (
    <div className="container-news py-8" aria-busy="true" aria-label="Loading news">
      <Skeleton className="mb-6 h-8 w-48" />
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <Skeleton className="aspect-[16/9] w-full rounded-none" />
          <Skeleton className="h-8 w-5/6" />
          <Skeleton className="h-4 w-2/3" />
        </div>
        <div className="space-y-5 lg:col-span-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="grid grid-cols-[96px_minmax(0,1fr)] gap-3">
              <Skeleton className="aspect-square rounded-none" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-10 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <NewsCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div
      className="divide-y divide-border border-y border-border"
      aria-busy="true"
      aria-label="Loading records"
    >
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-4">
          <div className="min-w-0 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="h-8 w-20" />
        </div>
      ))}
    </div>
  );
}

export function FormSkeleton({ fields = 5 }: { fields?: number }) {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading form">
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-10 w-full" />
        </div>
      ))}
      <Skeleton className="h-10 w-32" />
    </div>
  );
}

export function GridSkeleton({ items = 6 }: { items?: number }) {
  return (
    <div
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      aria-busy="true"
      aria-label="Loading media"
    >
      {Array.from({ length: items }, (_, i) => (
        <div key={i} className="border border-border bg-background">
          <Skeleton className="aspect-video w-full rounded-none" />
          <div className="space-y-2 p-3">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Staff workspace placeholder that mirrors the sidebar and header layout. */
export function WorkspaceSkeleton() {
  return (
    <div
      className="min-h-dvh bg-secondary lg:grid lg:grid-cols-[232px_minmax(0,1fr)] xl:grid-cols-[248px_minmax(0,1fr)]"
      aria-busy="true"
      aria-label="Loading newsroom"
    >
      <aside className="hidden space-y-3 border-r border-border bg-background p-5 lg:block">
        <Skeleton className="mb-6 h-8 w-36" />
        {Array.from({ length: 9 }, (_, i) => (
          <Skeleton key={i} className="h-8 w-full" />
        ))}
      </aside>
      <div className="min-w-0">
        <div className="flex h-16 items-center justify-between border-b border-border bg-background px-4 md:px-8">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-8 w-24" />
        </div>
        <div className="p-4 md:p-8">
          <Skeleton className="mb-6 h-8 w-56" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
          <Skeleton className="mt-6 h-64 w-full" />
        </div>
      </div>
    </div>
  );
}
