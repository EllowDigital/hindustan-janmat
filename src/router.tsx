import { QueryClient, dehydrate, hydrate } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { NewsPageSkeleton } from "./components/loading/Loaders";

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  const queryClient = new QueryClient();
  // UI caches never replace the route guard or per-operation server authorization.
  for (const key of [
    "staff-access",
    "cms-dashboard",
    "cms-records",
    "cms-media",
    "cms-staff",
    "cms-analytics",
    "article-options",
    "editorial-article",
    "publication-settings",
  ]) {
    queryClient.setQueryDefaults([key], { staleTime: 20_000, refetchOnWindowFocus: false });
  }

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPendingComponent: NewsPageSkeleton,
    defaultPendingMs: 200,
    defaultPendingMinMs: 0,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
    dehydrate: () => ({
      queryState: JSON.stringify(dehydrate(queryClient, { shouldDehydrateMutation: () => false })),
    }),
    hydrate: (state) => {
      hydrate(queryClient, JSON.parse(state.queryState));
    },
  });

  return router;
};
