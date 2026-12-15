import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, FileText, Image, PenSquare, RefreshCw, Eye } from "lucide-react";
import { dashboardData } from "@/lib/cms/records.functions";
import { articleStatusLabels } from "@/lib/cms/listing";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArticleStatusBadge, CMSPanel, CMSEmptyState } from "./WorkspaceUI";

export default function NewsroomDashboard() {
  const fetch = useServerFn(dashboardData);
  const dashboard = useQuery({ queryKey: ["cms-dashboard"], queryFn: () => fetch(), retry: false });
  const data = dashboard.data;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
            Your daily briefing
          </p>
          <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">Newsroom dashboard</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            A clear view of your stories, publication and recent work.
          </p>
        </div>
        <Button
          variant="outline"
          disabled={dashboard.isFetching}
          onClick={() => dashboard.refetch()}
        >
          <RefreshCw
            className={dashboard.isFetching ? "animate-spin motion-reduce:animate-none" : ""}
          />{" "}
          Refresh overview
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {(
          [
            [
              "/admin/articles/new",
              "Write a story",
              "Start a new language-specific draft",
              PenSquare,
            ],
            [
              "/admin/articles",
              "Manage articles",
              "Review, edit and find your reporting",
              FileText,
            ],
            ["/admin/media", "Media library", "Choose assets for your next story", Image],
          ] as const
        ).map(([to, title, description, Icon]) => (
          <Link
            key={to}
            to={to}
            preload="intent"
            className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-sm border border-border bg-background p-4 transition-colors hover:border-primary/40 hover:bg-accent motion-reduce:transition-none"
          >
            <Icon className="size-5 text-primary" />
            <div className="min-w-0">
              <p className="text-sm font-semibold">{title}</p>
              <p className="mt-1 text-xs text-muted-foreground">{description}</p>
            </div>
            <ArrowUpRight className="size-4 text-muted-foreground" />
          </Link>
        ))}
      </div>
      {dashboard.error && (
        <div
          role="alert"
          className="rounded-sm border border-destructive/30 bg-background p-4 text-sm text-destructive"
        >
          The overview could not be refreshed.{" "}
          {data
            ? "Your last loaded overview is still shown below."
            : "Use Refresh overview to try again."}
        </div>
      )}
      {dashboard.isPending ? (
        <div aria-label="Loading dashboard" aria-busy="true" className="space-y-6">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-28" />
            ))}
          </div>
          <Skeleton className="h-72 w-full" />
        </div>
      ) : (
        data && (
          <>
            <section
              aria-label="Article workflow"
              aria-busy={dashboard.isFetching}
              className="grid grid-cols-2 gap-3 xl:grid-cols-4"
            >
              {data.counts.map((item) => (
                <Link
                  key={item.status}
                  to="/admin/articles"
                  search={{ status: item.status }}
                  preload="intent"
                  className="rounded-sm border border-border border-t-2 border-t-primary bg-background p-4 transition-colors hover:bg-accent motion-reduce:transition-none"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      {articleStatusLabels[item.status] ?? item.status}
                    </span>
                    <ArrowUpRight className="size-3.5 text-muted-foreground" />
                  </div>
                  <p className="mt-3 text-3xl font-semibold tabular-nums">
                    {item.count.toLocaleString()}
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">View articles</p>
                </Link>
              ))}
            </section>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-y border-border py-3 text-sm">
              <span className="inline-flex items-center gap-2">
                <Eye className="size-4 text-muted-foreground" />
                <strong className="tabular-nums">{data.views.toLocaleString()}</strong> article
                views
              </span>
              {data.totals.map((item) => (
                <span key={item.table}>
                  <strong className="tabular-nums">{item.count.toLocaleString()}</strong>{" "}
                  {item.table === "media_assets" ? "media assets" : item.table}
                </span>
              ))}
            </div>
            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
              <CMSPanel
                title="Recently updated"
                description="Pick up where your newsroom left off."
                actions={
                  <Link
                    to="/admin/articles"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    All articles <ArrowUpRight className="size-3.5" />
                  </Link>
                }
              >
                {data.recent.length ? (
                  <ul className="-my-2 divide-y divide-border">
                    {data.recent.map((a) => (
                      <li key={a.id}>
                        <Link
                          to="/admin/articles/$id/edit"
                          params={{ id: a.id }}
                          className="-mx-2 grid gap-2 rounded-sm px-2 py-4 transition-colors hover:bg-secondary sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                        >
                          <div className="min-w-0">
                            <p className="line-clamp-2 text-sm font-semibold">{a.title}</p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              Updated{" "}
                              {new Date(a.updated_at).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                              })}
                            </p>
                          </div>
                          <span className="flex items-center gap-2">
                            <Badge variant="outline" className="text-[10px]">
                              {a.language.toUpperCase()}
                            </Badge>
                            <ArticleStatusBadge status={a.status} />
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <CMSEmptyState
                    title="Your next story starts here"
                    description="Saved drafts and published articles will appear here. No sample reporting is included."
                    icon={FileText}
                    action={
                      <Button asChild>
                        <Link to="/admin/articles/new">
                          <PenSquare /> Write the first story
                        </Link>
                      </Button>
                    }
                  />
                )}
              </CMSPanel>
              <div className="space-y-6">
                <CMSPanel title="Recently published">
                  {data.published.length ? (
                    <div className="divide-y divide-border">
                      {data.published.map((a) => (
                        <Link
                          key={a.id}
                          to="/admin/articles/$id/edit"
                          params={{ id: a.id }}
                          className="block py-3 first:pt-0 last:pb-0 hover:text-primary"
                        >
                          <p className="line-clamp-2 text-sm font-medium">{a.title}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {a.language.toUpperCase()} · Published
                          </p>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="py-4 text-sm text-muted-foreground">
                      Published stories will appear here when your team is ready.
                    </p>
                  )}
                </CMSPanel>
                {data.activity.length > 0 && (
                  <CMSPanel title="Staff activity">
                    <div className="divide-y divide-border">
                      {data.activity.map((a) => (
                        <div key={a.id} className="py-3 first:pt-0 last:pb-0">
                          <p className="text-xs font-medium capitalize">
                            {a.action.replaceAll("_", " ")} · {a.entity_type.replaceAll("_", " ")}
                          </p>
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            {new Date(a.created_at).toLocaleString("en-IN")}
                          </p>
                        </div>
                      ))}
                    </div>
                  </CMSPanel>
                )}
              </div>
            </div>
          </>
        )
      )}
    </div>
  );
}
