import { createFileRoute } from "@tanstack/react-router";
import { RecordsPage } from "@/components/cms/RecordsPage";
import { adminHead } from "@/lib/cms/metadata";
export const Route = createFileRoute("/_authenticated/admin/tags")({
  ssr: false,
  head: () => adminHead("Tags"),
  component: () => <RecordsPage table="tags" title="Tags" />,
});
