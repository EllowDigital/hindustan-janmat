import { createFileRoute } from "@tanstack/react-router";
import { AnalyticsPage } from "@/components/cms/AnalyticsPage";
import { adminHead } from "@/lib/cms/metadata";
export const Route = createFileRoute("/_authenticated/admin/analytics")({
  head: () => adminHead("Analytics"),
  component: AnalyticsPage,
});
