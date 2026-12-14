import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { RecordsPage } from "@/components/cms/RecordsPage";
import { adminHead } from "@/lib/cms/metadata";
import { articleListSearchSchema, normalizeArticleFilters } from "@/lib/cms/listing";
export const Route = createFileRoute("/_authenticated/admin/articles/")({
  ssr: false,
  validateSearch: articleListSearchSchema,
  head: () => adminHead("Articles"),
  component: ArticlesPage,
});

function ArticlesPage() {
  const api = getRouteApi("/_authenticated/admin/articles/");
  const filters = normalizeArticleFilters(api.useSearch());
  const navigate = api.useNavigate();
  return (
    <RecordsPage
      table="articles"
      title="Articles"
      articleFilters={filters}
      onArticleFiltersChange={(next) => {
        void navigate({ search: (previous) => ({ ...previous, ...next }), replace: true });
      }}
    />
  );
}
