import { TableSkeleton } from "@/components/loading/Loaders";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { analyticsData } from "@/lib/cms/settings.functions";
import { Input } from "@/components/ui/input";
export function AnalyticsPage() {
  const fetch = useServerFn(analyticsData);
  const [from, setFrom] = useState(new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10)),
    [to, setTo] = useState(new Date().toISOString().slice(0, 10));
  const stats = useQuery({
    queryKey: ["cms-analytics", from, to],
    queryFn: () => fetch({ data: { from, to } }),
    placeholderData: keepPreviousData,
    retry: false,
  });
  return (
    <main className="max-w-5xl mx-auto w-full min-w-0 md:py-2">
      <Link to="/admin" className="text-primary">
        ← Newsroom
      </Link>
      <h1 className="my-6 text-2xl sm:text-3xl">Readership analytics</h1>
      <div className="mb-7 grid gap-3 sm:grid-cols-2 sm:gap-4" aria-busy={stats.isFetching}>
        <Input
          aria-label="Start date"
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
        />
        <Input
          aria-label="End date"
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
        />
      </div>
      {stats.error ? (
        <p role="alert">
          Analytics unavailable. Check permissions and choose a range of up to 90 days.
        </p>
      ) : stats.isPending ? (
        <TableSkeleton rows={5} />
      ) : (
        <>
          <section className="mb-7 border-y border-border py-6">
            <h2 className="mb-4 text-xl">Newsroom and reader activity</h2>
            {(
              [
                ["article_created", "Articles created"],
                ["article_submitted", "Submitted for review"],
                ["article_published", "Articles published"],
                ["contact_submitted", "Contact submissions"],
                ["reader_search", "Reader searches"],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="flex justify-between gap-4 py-2">
                <span>{label}</span>
                <strong>{stats.data?.activity.find((a) => a.activity === key)?.count ?? 0}</strong>
              </div>
            ))}
          </section>
          <section className="border-y border-border py-6">
            <h2 className="text-xl mb-4">Daily article views</h2>
            {stats.data?.daily.length ? (
              stats.data.daily.map((d) => (
                <div className="flex justify-between py-2" key={d.date}>
                  <span>{d.date}</span>
                  <strong>{d.views}</strong>
                </div>
              ))
            ) : (
              <p className="text-muted-foreground">No recorded views in this range.</p>
            )}
          </section>
          <section className="mt-7">
            <h2 className="text-xl mb-4">Most-read articles</h2>
            {stats.data?.top.map((a) => (
              <div
                key={a.id}
                className="border-b border-border grid grid-cols-[minmax(0,1fr)_auto] py-3 gap-5"
              >
                <span className="min-w-0 break-words">{a.title}</span>
                <strong className="tabular-nums">{a.views}</strong>
              </div>
            ))}
          </section>
          <section className="mt-7">
            <h2 className="mb-4 text-xl">Popular categories</h2>
            {stats.data?.categories.map((c) => (
              <div key={c.id} className="flex justify-between gap-4 border-b border-border py-3">
                <span>
                  {c.name_hi} / {c.name_en}
                </span>
                <strong>{c.views}</strong>
              </div>
            ))}
          </section>
          <section className="mt-7">
            <h2 className="mb-4 text-xl">Publication activity</h2>
            {stats.data?.publication.map((p) => (
              <div key={p.date} className="flex justify-between gap-4 border-b border-border py-3">
                <span>{p.date}</span>
                <strong>{p.articles} articles</strong>
              </div>
            ))}
          </section>
        </>
      )}
    </main>
  );
}
