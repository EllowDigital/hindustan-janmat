import { createFileRoute } from "@tanstack/react-router";
import { RecordsPage } from "@/components/cms/RecordsPage";
import { adminHead } from "@/lib/cms/metadata";
export const Route = createFileRoute("/_authenticated/admin/categories")({
  ssr: false,
  head: () => adminHead("Categories"),
  component: () => <RecordsPage table="categories" title="Categories" />,
});
