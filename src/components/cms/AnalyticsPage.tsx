import { TableSkeleton } from "@/components/loading/Loaders";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { analyticsData } from "@/lib/cms/settings.functions";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RefreshCw } from "lucide-react";
import { CMSPageHeader } from "./WorkspaceUI";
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
      <CMSPageHeader
        title="Readership analytics"
        description="Aggregate newsroom and reader activity. No individual visitor records or search terms are stored."
        actions={
          <Button variant="outline" disabled={stats.isFetching} onClick={() => stats.refetch()}>
            <RefreshCw
              className={stats.isFetching ? "animate-spin motion-reduce:animate-none" : ""}
            />{" "}
            Refresh report
          </Button>
        }
      />
      <div
        className="mb-7 grid gap-4 rounded-sm border border-border bg-background p-4 sm:grid-cols-2"
        aria-busy={stats.isFetching}
      >
        <div>
          <Label htmlFor="analytics-from">Start date</Label>
          <Input
            id="analytics-from"
            className="mt-2"
            aria-label="Start date"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="analytics-to">End date</Label>
          <Input
            id="analytics-to"
            className="mt-2"
            aria-label="End date"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
        <p className="text-xs text-muted-foreground sm:col-span-2">
          Choose a range of up to 90 days. Counts reflect recorded activity in this range.
        </p>
      </div>
      {stats.error ? (
        <p role="alert">
          Analytics unavailable. Check permissions and choose a range of up to 90 days.
        </p>
      ) : stats.isPending ? (
        <TableSkeleton rows={5} />
      ) : (
        <>
          <section className="mb-7 rounded-sm border border-border bg-background p-5">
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
          <section className="rounded-sm border border-border bg-background p-5">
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
          <section className="mt-7 rounded-sm border border-border bg-background p-5">
            <h2 className="text-xl mb-4">Most-read articles</h2>
            {!stats.data?.top.length && (
              <p className="text-sm text-muted-foreground">
                No article readership recorded in this range.
              </p>
            )}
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
          <section className="mt-7 rounded-sm border border-border bg-background p-5">
            <h2 className="mb-4 text-xl">Popular categories</h2>
            {!stats.data?.categories.length && (
              <p className="text-sm text-muted-foreground">
                Category readership will appear here as stories are read.
              </p>
            )}
            {stats.data?.categories.map((c) => (
              <div key={c.id} className="flex justify-between gap-4 border-b border-border py-3">
                <span>
                  {c.name_hi} / {c.name_en}
                </span>
                <strong>{c.views}</strong>
              </div>
            ))}
          </section>
          <section className="mt-7 rounded-sm border border-border bg-background p-5">
            <h2 className="mb-4 text-xl">Publication activity</h2>
            {!stats.data?.publication.length && (
              <p className="text-sm text-muted-foreground">
                No publication activity recorded in this range.
              </p>
            )}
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
