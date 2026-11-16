import { createFileRoute } from "@tanstack/react-router";
import { RecordsPage } from "@/components/cms/RecordsPage";
import { adminHead } from "@/lib/cms/metadata";
export const Route = createFileRoute("/_authenticated/admin/authors")({
  ssr: false,
  head: () => adminHead("Authors"),
  component: () => <RecordsPage table="authors" title="Authors" />,
});
