import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Menu, Newspaper, LogOut, LayoutDashboard, ArrowUpRight } from "lucide-react";
import { getStaffAccess } from "@/lib/cms/access.functions";
import { dashboardData } from "@/lib/cms/records.functions";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function AdminWorkspace({ children }: { children?: ReactNode }) {
  const accessFn = useServerFn(getStaffAccess);
  const dashboardFn = useServerFn(dashboardData);
  const navigate = useNavigate();
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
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
      <div className="mx-auto max-w-lg p-8 pt-20">
        <h1 className="text-2xl">Staff access required</h1>
        <p className="my-5 text-muted-foreground">
          Sign in with an active Hindustan Janmat staff account.
        </p>
        <Button asChild>
          <Link to="/admin/login">Staff sign in</Link>
        </Button>
      </div>
    );
  const links = [
    { to: "/admin/articles", label: "Articles" },
    { to: "/admin/articles/new", label: "Write news" },
    { to: "/admin/media", label: "Media library" },
    ...(access.data?.role !== "journalist"
      ? [
          { to: "/admin/categories", label: "Categories" },
          { to: "/admin/tags", label: "Tags" },
          { to: "/admin/authors", label: "Authors" },
          { to: "/admin/breaking-news", label: "Breaking news" },
          { to: "/admin/analytics", label: "Analytics" },
        ]
      : []),
    ...(["admin", "super_admin"].includes(access.data?.role ?? "")
      ? [
          { to: "/admin/contacts", label: "Contact inbox" },
          { to: "/admin/staff", label: "Staff" },
          { to: "/admin/settings", label: "Website settings" },
        ]
      : []),
    { to: "/admin/profile", label: "My profile" },
  ] as {
    to:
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
    label: string;
  }[];
  return (
    <div className="min-h-screen bg-secondary md:grid md:grid-cols-[230px_1fr]">
      <aside
        className={`${open ? "block" : "hidden"} border-r border-border bg-background p-5 md:block`}
      >
        <Link
          to="/"
          className="block border-b border-border pb-6 text-primary font-serif text-xl font-bold"
        >
          हिन्दुस्तान जनमत
          <span className="mt-1 block font-sans text-xs text-muted-foreground">
            EDITORIAL WORKSPACE
          </span>
        </Link>
        <nav className="mt-7 space-y-2">
          <Button variant="secondary" asChild className="w-full justify-start">
            <Link to="/admin">
              <LayoutDashboard />
              Dashboard
            </Link>
          </Button>
          {links.map((link) => (
            <Button key={link.to} variant="ghost" asChild className="w-full justify-start">
              <Link to={link.to}>{link.label}</Link>
            </Button>
          ))}
          <Button variant="ghost" asChild className="w-full justify-start">
            <Link to="/">
              <Newspaper />
              Public website
              <ArrowUpRight />
            </Link>
          </Button>
        </nav>
        <div className="mt-12 border-t border-border pt-4">
          <p className="text-sm font-semibold">
            {access.data?.profile.full_name || "Staff member"}
          </p>
          <p className="text-xs text-muted-foreground">{access.data?.role.replace("_", " ")}</p>
          <Button variant="ghost" onClick={logout} className="mt-4 w-full justify-start">
            <LogOut />
            Logout
          </Button>
        </div>
      </aside>
      <div>
        <header className="flex h-16 items-center justify-between border-b border-border bg-background px-5 md:px-8">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label="Toggle sidebar"
              onClick={() => setOpen(!open)}
            >
              <Menu />
            </Button>
            <span className="text-sm font-semibold">Editorial workspace</span>
          </div>
          <span className="text-xs text-muted-foreground">{access.data?.profile.email}</span>
        </header>
        <main className="p-5 md:p-8">
          {children || (
            <>
              <div className="mb-8">
                <p className="text-sm text-primary">EDITORIAL OVERVIEW</p>
                <h1 className="mt-1 text-3xl">Newsroom dashboard</h1>
              </div>
              {dashboard.isPending ? (
                <Skeleton className="h-36 w-full" />
              ) : dashboard.error ? (
                <p role="alert" className="text-destructive">
                  Dashboard could not be loaded.
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    {dashboard.data?.counts.map((item) => (
                      <div
                        key={item.status}
                        className="rounded border border-border bg-background p-5"
                      >
                        <p className="text-xs uppercase text-muted-foreground">
                          {item.status.replace("_", " ")}
                        </p>
                        <p className="mt-3 text-3xl font-semibold">{item.count}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 flex flex-wrap gap-6 border-b border-border pb-6">
                    <span className="text-sm">
                      <strong>{dashboard.data?.views ?? 0}</strong> article views
                    </span>
                    {dashboard.data?.totals.map((item) => (
                      <span key={item.table} className="text-sm">
                        <strong>{item.count}</strong> {item.table.replace("_", " ")}
                      </span>
                    ))}
                  </div>
                  <section className="mt-8">
                    <h2 className="mb-4 text-xl">Recently updated articles</h2>
                    {dashboard.data?.recent.length ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="border-b border-border text-muted-foreground">
                            <tr>
                              <th className="py-3">Headline</th>
                              <th>Language</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {dashboard.data.recent.map((a) => (
                              <tr key={a.id} className="border-b border-border">
                                <td className="py-4">{a.title}</td>
                                <td>{a.language.toUpperCase()}</td>
                                <td>{a.status.replace("_", " ")}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="border-y border-border py-12 text-center text-muted-foreground">
                        No articles yet.
                      </div>
                    )}
                  </section>
                  <section className="mt-8">
                    <h2 className="mb-4 text-xl">Recent published articles</h2>
                    {dashboard.data?.published.length ? (
                      dashboard.data.published.map((a) => (
                        <Link
                          key={a.id}
                          to="/admin/articles/$id/edit"
                          params={{ id: a.id }}
                          className="block border-b border-border py-3 text-sm text-primary"
                        >
                          {a.title} · {a.language.toUpperCase()}
                        </Link>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground">No published articles.</p>
                    )}
                  </section>
                  {dashboard.data?.activity.length ? (
                    <section className="mt-8">
                      <h2 className="mb-4 text-xl">Recent editorial activity</h2>
                      {dashboard.data.activity.map((a) => (
                        <p key={a.id} className="border-b border-border py-3 text-sm">
                          {a.action.replaceAll("_", " ")} · {a.entity_type.replaceAll("_", " ")} ·{" "}
                          {new Date(a.created_at).toLocaleDateString()}
                        </p>
                      ))}
                    </section>
                  ) : null}
                </>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
