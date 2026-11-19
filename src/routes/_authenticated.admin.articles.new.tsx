import { createFileRoute } from "@tanstack/react-router";
import { ArticleEditor } from "@/components/cms/ArticleEditor";
import { adminHead } from "@/lib/cms/metadata";
export const Route = createFileRoute("/_authenticated/admin/articles/new")({
  ssr: false,
  head: () => adminHead("Write news"),
  component: ArticleEditor,
});
