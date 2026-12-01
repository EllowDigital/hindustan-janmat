import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Menu,
  X,
  Newspaper,
  LogOut,
  LayoutDashboard,
  ArrowUpRight,
  FileText,
  PenSquare,
  Image,
  FolderTree,
  Tags,
  Users,
  Megaphone,
  BarChart3,
  Inbox,
  ShieldCheck,
  Settings,
  UserCircle,
  type LucideIcon,
} from "lucide-react";
import { getStaffAccess } from "@/lib/cms/access.functions";
import { dashboardData } from "@/lib/cms/records.functions";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

type To =
  | "/admin"
  | "/admin/articles"
  | "/admin/articles/new"
  | "/admin/media"
  | "/admin/categories"
  | "/admin/tags"
  | "/admin/authors"
  | "/admin/breaking-news"
  | "/admin/contacts"
  | "/admin/staff"
  | "/admin/settings"
  | "/admin/analytics"
  | "/admin/profile";
type NavItem = { to: To; label: string; icon: LucideIcon };

const statusLabel: Record<string, string> = {
  draft: "Draft",
  in_review: "In review",
  scheduled: "Scheduled",
  published: "Published",
  archived: "Archived",
};
function StatusBadge({ status }: { status: string }) {
  const variant =
    status === "published" ? "default" : status === "archived" ? "outline" : "secondary";
  return <Badge variant={variant}>{statusLabel[status] ?? status}</Badge>;
}

export function AdminWorkspace({ children }: { children?: ReactNode }) {
  const accessFn = useServerFn(getStaffAccess);
  const dashboardFn = useServerFn(dashboardData);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  const access = useQuery({ queryKey: ["staff-access"], queryFn: () => accessFn(), retry: false });
  const dashboard = useQuery({
    queryKey: ["cms-dashboard"],
    queryFn: () => dashboardFn(),
    enabled: Boolean(access.data) && !children,
    retry: false,
  });
  async function logout() {
    await client.cancelQueries();
    client.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/admin/login", replace: true });
  }
  if (access.isPending)
    return (
      <div className="p-10">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="mt-6 h-64 w-full" />
      </div>
    );
  if (access.error)
    return (
      <div className="mx-auto max-w-lg p-8 pt-20 text-center">
        <ShieldCheck className="mx-auto mb-4 size-10 text-primary" />
        <h1 className="text-2xl">Staff access required</h1>
        <p className="my-5 text-muted-foreground">
          Sign in with an active Hindustan Janmat staff account.
        </p>
        <Button asChild>
          <Link to="/admin/login">Staff sign in</Link>
        </Button>
      </div>
    );
  const role = access.data?.role ?? "";
  const groups: { title: string; items: NavItem[] }[] = [
    {
      title: "Newsroom",
      items: [
        { to: "/admin", label: "Dashboard", icon: LayoutDashboard },
        { to: "/admin/articles", label: "Articles", icon: FileText },
        { to: "/admin/articles/new", label: "Write news", icon: PenSquare },
        { to: "/admin/media", label: "Media library", icon: Image },
      ],
    },
    ...(role !== "journalist"
      ? [
          {
            title: "Publication",
            items: [
              { to: "/admin/categories", label: "Categories", icon: FolderTree },
              { to: "/admin/tags", label: "Tags", icon: Tags },
              { to: "/admin/authors", label: "Authors", icon: Users },
              { to: "/admin/breaking-news", label: "Breaking news", icon: Megaphone },
              { to: "/admin/analytics", label: "Analytics", icon: BarChart3 },
            ] as NavItem[],
          },
        ]
      : []),
    ...(["admin", "super_admin"].includes(role)
      ? [
          {
            title: "Administration",
            items: [
              { to: "/admin/contacts", label: "Contact inbox", icon: Inbox },
              { to: "/admin/staff", label: "Staff", icon: ShieldCheck },
              { to: "/admin/settings", label: "Website settings", icon: Settings },
            ] as NavItem[],
          },
        ]
      : []),
    { title: "Account", items: [{ to: "/admin/profile", label: "My profile", icon: UserCircle }] },
  ];
  const all = groups.flatMap((g) => g.items);
  const isActive = (to: To) => {
    if (to === "/admin") return pathname === "/admin" || pathname === "/admin/";
    if (to === "/admin/articles")
      return pathname.startsWith("/admin/articles") && !pathname.startsWith("/admin/articles/new");
    return pathname.startsWith(to);
  };
  const current = [...all].reverse().find((i) => isActive(i.to))?.label ?? "Editorial workspace";

  const sidebar = (
    <div className="flex h-full flex-col">
      <Link to="/" className="block border-b-2 border-primary px-5 pb-4 pt-5">
        <span className="block font-serif text-xl font-bold text-primary">हिन्दुस्तान जनमत</span>
        <span className="mt-1 block text-[11px] font-semibold tracking-widest text-muted-foreground">
          EDITORIAL WORKSPACE
        </span>
      </Link>
      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="CMS">
        {groups.map((g) => (
          <div key={g.title} className="mb-5">
            <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {g.title}
            </p>
            {g.items.map((item) => {
              const active = isActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-sm border-l-2 px-3 py-2 text-sm transition-colors ${
                    active
                      ? "border-primary bg-accent font-semibold text-primary"
                      : "border-transparent text-foreground hover:bg-secondary"
                  }`}
                >
                  <item.icon className="size-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        ))}
        <Link
          to="/"
          className="flex items-center gap-3 rounded-sm px-3 py-2 text-sm text-muted-foreground hover:bg-secondary"
        >
          <Newspaper className="size-4" /> Public website <ArrowUpRight className="size-3" />
        </Link>
      </nav>
      <div className="border-t border-border p-4">
        <p className="truncate text-sm font-semibold">
          {access.data?.profile.full_name || "Staff member"}
        </p>
        <p className="text-xs capitalize text-muted-foreground">{role.replace("_", " ")}</p>
        <Button variant="outline" size="sm" onClick={logout} className="mt-3 w-full">
          <LogOut /> Logout
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-secondary md:grid md:grid-cols-[248px_1fr]">
      <aside className="sticky top-0 hidden h-screen border-r border-border bg-background md:block">
        {sidebar}
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            aria-label="Close menu"
            className="absolute inset-0 bg-foreground/40"
            onClick={() => setOpen(false)}
          />
          <aside className="relative h-full w-72 max-w-[85%] bg-background shadow-lg">
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-2 top-3"
              aria-label="Close menu"
              onClick={() => setOpen(false)}
            >
              <X />
            </Button>
            {sidebar}
          </aside>
        </div>
      )}
      <div className="min-w-0">
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-3 border-b border-border bg-background px-4 md:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label="Open menu"
              onClick={() => setOpen(true)}
            >
              <Menu />
            </Button>
            <span className="truncate text-sm font-semibold">{current}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-muted-foreground sm:inline">
              {access.data?.profile.email}
            </span>
            {pathname !== "/admin/articles/new" && (
              <Button size="sm" asChild>
                <Link to="/admin/articles/new">
                  <PenSquare /> <span className="hidden sm:inline">Write news</span>
                </Link>
              </Button>
            )}
          </div>
        </header>
        <main className="mx-auto max-w-7xl p-4 md:p-8">
          {children || (
            <>
              <div className="mb-6 border-b border-border pb-4">
                <p className="text-xs font-semibold tracking-widest text-primary">
                  EDITORIAL OVERVIEW
                </p>
                <h1 className="mt-1 text-3xl">Newsroom dashboard</h1>
              </div>
              {dashboard.isPending ? (
                <Skeleton className="h-36 w-full" />
              ) : dashboard.error ? (
                <div
                  role="alert"
                  className="rounded border border-destructive/40 bg-background p-5 text-destructive"
                >
                  Dashboard could not be loaded.{" "}
                  <button className="underline" onClick={() => dashboard.refetch()}>
                    Try again
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                    {dashboard.data?.counts.map((item) => (
                      <Link
                        key={item.status}
                        to="/admin/articles"
                        className="rounded border border-border border-t-2 border-t-primary bg-background p-4 transition-colors hover:bg-accent"
                      >
                        <p className="text-xs uppercase tracking-wide text-muted-foreground">
                          {statusLabel[item.status] ?? item.status}
                        </p>
                        <p className="mt-2 text-3xl font-semibold">{item.count}</p>
                      </Link>
                    ))}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 rounded border border-border bg-background px-4 py-3 text-sm">
                    <span>
                      <strong>{dashboard.data?.views ?? 0}</strong> article views
                    </span>
                    {dashboard.data?.totals.map((item) => (
                      <span key={item.table} className="capitalize">
                        <strong>{item.count}</strong> {item.table.replaceAll("_", " ")}
                      </span>
                    ))}
                  </div>
                  <div className="mt-6 grid gap-6 lg:grid-cols-3">
                    <section className="rounded border border-border bg-background lg:col-span-2">
                      <div className="flex items-center justify-between border-b border-border px-4 py-3">
                        <h2 className="text-lg">Recently updated</h2>
                        <Link to="/admin/articles" className="text-sm text-primary hover:underline">
                          All articles
                        </Link>
                      </div>
                      {dashboard.data?.recent.length ? (
                        <ul>
                          {dashboard.data.recent.map((a) => (
                            <li key={a.id} className="border-b border-border last:border-0">
                              <Link
                                to="/admin/articles/$id/edit"
                                params={{ id: a.id }}
                                className="flex items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-secondary"
                              >
                                <span className="min-w-0 truncate font-medium">{a.title}</span>
                                <span className="flex shrink-0 items-center gap-2">
                                  <Badge variant="outline">{a.language.toUpperCase()}</Badge>
                                  <StatusBadge status={a.status} />
                                </span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="px-4 py-12 text-center text-sm text-muted-foreground">
                          No articles yet.{" "}
                          <Link to="/admin/articles/new" className="text-primary underline">
                            Write the first story
                          </Link>
                        </div>
                      )}
                    </section>
                    <div className="space-y-6">
                      <section className="rounded border border-border bg-background">
                        <h2 className="border-b border-border px-4 py-3 text-lg">
                          Recently published
                        </h2>
                        {dashboard.data?.published.length ? (
                          dashboard.data.published.map((a) => (
                            <Link
                              key={a.id}
                              to="/admin/articles/$id/edit"
                              params={{ id: a.id }}
                              className="block border-b border-border px-4 py-3 text-sm last:border-0 hover:bg-secondary"
                            >
                              <span className="line-clamp-2">{a.title}</span>
                              <span className="text-xs text-muted-foreground">
                                {a.language.toUpperCase()}
                              </span>
                            </Link>
                          ))
                        ) : (
                          <p className="px-4 py-6 text-sm text-muted-foreground">
                            No published articles.
                          </p>
                        )}
                      </section>
                      {dashboard.data?.activity.length ? (
                        <section className="rounded border border-border bg-background">
                          <h2 className="border-b border-border px-4 py-3 text-lg">Activity</h2>
                          {dashboard.data.activity.map((a) => (
                            <p
                              key={a.id}
                              className="border-b border-border px-4 py-2 text-sm capitalize last:border-0"
                            >
                              {a.action.replaceAll("_", " ")} · {a.entity_type.replaceAll("_", " ")}
                              <span className="block text-xs normal-case text-muted-foreground">
                                {new Date(a.created_at).toLocaleString()}
                              </span>
                            </p>
                          ))}
                        </section>
                      ) : null}
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
