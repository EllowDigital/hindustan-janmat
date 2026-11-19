import { createFileRoute } from "@tanstack/react-router";
import { ArticlePreview } from "@/components/cms/ArticlePreview";
import { adminHead } from "@/lib/cms/metadata";
export const Route = createFileRoute("/_authenticated/admin/articles/$id/preview")({
  head: () => adminHead("Private article preview"),
  component: Preview,
});
function Preview() {
  return <ArticlePreview id={Route.useParams().id} />;
}
