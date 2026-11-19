import { createFileRoute } from "@tanstack/react-router";
import { RecordsPage } from "@/components/cms/RecordsPage";
import { adminHead } from "@/lib/cms/metadata";
export const Route = createFileRoute("/_authenticated/admin/articles/")({
  ssr: false,
  head: () => adminHead("Articles"),
  component: () => <RecordsPage table="articles" title="Articles" />,
});
