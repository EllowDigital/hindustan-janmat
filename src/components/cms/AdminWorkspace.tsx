import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Menu,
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
import { supabase } from "@/integrations/supabase/public-client";
import { Button } from "@/components/ui/button";
import { TableSkeleton } from "@/components/loading/Loaders";
import { WorkspaceSkeleton } from "@/components/loading/Loaders";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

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

const NewsroomDashboard = lazy(() => import("./NewsroomDashboard"));

export function AdminWorkspace({
  children,
  showDashboard = false,
}: {
  children?: ReactNode;
  showDashboard?: boolean;
}) {
  const accessFn = useServerFn(getStaffAccess);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  const access = useQuery({ queryKey: ["staff-access"], queryFn: () => accessFn(), retry: false });
  async function logout() {
    await client.cancelQueries();
    client.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/admin/login", replace: true });
  }
  if (access.isPending) return <WorkspaceSkeleton />;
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
    <div className="flex h-full min-h-0 flex-col">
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
                  preload="intent"
                  className={`flex min-h-11 items-center gap-3 rounded-sm border-l-2 px-3 py-2 text-sm transition-colors motion-reduce:transition-none ${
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
    <div className="cms-workspace min-h-dvh bg-secondary lg:grid lg:grid-cols-[232px_minmax(0,1fr)] xl:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh border-r border-border bg-background lg:block">
        {sidebar}
      </aside>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          aria-describedby={undefined}
          className="cms-drawer left-0 top-0 flex h-dvh w-80 max-w-[88vw] translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-y-0 border-l-0 p-0"
        >
          <DialogTitle className="sr-only">Newsroom navigation</DialogTitle>
          {sidebar}
        </DialogContent>
      </Dialog>
      <div className="min-w-0">
        <header className="sticky top-0 z-40 grid h-16 min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-background px-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0 lg:hidden"
              aria-label="Open menu"
              aria-expanded={open}
              onClick={() => setOpen(true)}
            >
              <Menu />
            </Button>
            <div className="min-w-0">
              <p className="hidden text-[10px] uppercase tracking-widest text-muted-foreground sm:block">
                Hindustan Janmat / Newsroom
              </p>
              <span className="block truncate text-sm font-semibold">{current}</span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden max-w-56 truncate text-xs capitalize text-muted-foreground xl:inline">
              {role.replaceAll("_", " ")}
            </span>
            {pathname !== "/admin/articles/new" && (
              <Button size="sm" asChild>
                <Link to="/admin/articles/new" aria-label="Write news" preload="intent">
                  <PenSquare /> <span className="hidden sm:inline">Write news</span>
                </Link>
              </Button>
            )}
          </div>
        </header>
        <a
          href="#cms-content"
          className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-background focus:p-3"
        >
          Skip to workspace content
        </a>
        <main
          tabIndex={-1}
          id="cms-content"
          className="mx-auto min-w-0 max-w-7xl px-4 py-5 sm:p-6 lg:p-8"
        >
          {showDashboard ? (
            <Suspense fallback={<TableSkeleton />}>
              <NewsroomDashboard />
            </Suspense>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
