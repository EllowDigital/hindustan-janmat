import { createFileRoute } from "@tanstack/react-router";
import { RecordsPage } from "@/components/cms/RecordsPage";
import { adminHead } from "@/lib/cms/metadata";
export const Route = createFileRoute("/_authenticated/admin/breaking-news")({
  ssr: false,
  head: () => adminHead("Breaking news"),
  component: () => <RecordsPage table="breaking_news" title="Breaking news" />,
});
