import { forgetPasswordEmail, rememberPasswordEmail } from "@/lib/cms/auth-recovery";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  ClientOnly,
  useRouterState,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { LanguageProvider } from "@/lib/i18n";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { supabase } from "@/integrations/supabase/public-client";
import { Toaster } from "@/components/ui/sonner";
import { RouteProgress, SplashScreen, WorkspaceSkeleton } from "@/components/loading/Loaders";

const actionClass =
  "inline-flex min-h-11 items-center justify-center px-5 text-sm font-semibold transition-colors";

function NotFoundComponent() {
  return (
    <div className="container-news py-16 sm:py-24">
      <div className="mx-auto max-w-xl border-y-[3px] border-rule px-4 py-12 text-center">
        <p className="font-display text-6xl font-bold text-primary">404</p>
        <h1 lang="hi" className="mt-4 font-display text-2xl font-bold sm:text-3xl">
          यह पन्ना नहीं मिला
        </h1>
        <p className="mt-2 text-muted-foreground">
          <span lang="hi">यह पता बदल गया है या अब उपलब्ध नहीं है।</span>{" "}
          <span lang="en">This page has moved or is no longer available.</span>
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/"
            className={`${actionClass} bg-primary text-primary-foreground hover:bg-primary-deep`}
          >
            होम | Home
          </Link>
          <Link
            to="/category/$slug"
            params={{ slug: "latest" }}
            search={{ page: 1 }}
            className={`${actionClass} border border-border hover:border-primary hover:text-primary`}
          >
            ताज़ा ख़बरें | Latest
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-xl border-y-[3px] border-rule px-4 py-12 text-center">
        <p className="font-display text-3xl font-bold text-primary">हिन्दुस्तान जनमत</p>
        <h1 lang="hi" className="mt-5 font-display text-2xl font-bold">
          यह पन्ना अभी नहीं खुल सका
        </h1>
        <p className="mt-2 text-muted-foreground">
          <span lang="hi">कृपया दोबारा कोशिश करें या होम पर लौटें।</span>{" "}
          <span lang="en">This page didn't load. Please try again or go back home.</span>
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className={`${actionClass} bg-primary text-primary-foreground hover:bg-primary-deep`}
          >
            दोबारा कोशिश करें | Try again
          </button>
          <a
            href="/"
            className={`${actionClass} border border-border hover:border-primary hover:text-primary`}
          >
            होम | Home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "हिन्दुस्तान जनमत | Hindustan Janmat" },
      { name: "description", content: "Your News. Your Voice. Your Nation." },
      { name: "author", content: "Hindustan Janmat" },
      { name: "theme-color", content: "#af1e25" },
      { property: "og:site_name", content: "Hindustan Janmat | हिन्दुस्तान जनमत" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Mukta:wght@400;500;600;700&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;0,8..60,700;1,8..60,400&family=Tiro+Devanagari+Hindi&display=swap",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon", sizes: "any" },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "icon", href: "/favicon-96x96.png", type: "image/png", sizes: "96x96" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
      { rel: "manifest", href: "/site.webmanifest" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="hi">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") rememberPasswordEmail();
      if (event === "SIGNED_OUT") forgetPasswordEmail();
      if (!["SIGNED_IN", "SIGNED_OUT", "USER_UPDATED"].includes(event)) return;
      if (event === "SIGNED_OUT") queryClient.clear();
      else queryClient.invalidateQueries();
      router.invalidate();
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient, router]);
  const isAdmin = useRouterState({
    select: (state) => state.location.pathname.startsWith("/admin"),
  });

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <LanguageProvider>
        <SplashScreen />
        <RouteProgress />
        {!isAdmin && <Header />}
        <main>
          {isAdmin ? (
            <ClientOnly fallback={<WorkspaceSkeleton />}>
              <Outlet />
            </ClientOnly>
          ) : (
            <Outlet />
          )}
        </main>
        {!isAdmin && <Footer />}
        <Toaster />
      </LanguageProvider>
    </QueryClientProvider>
  );
}
