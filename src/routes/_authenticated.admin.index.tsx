import { createFileRoute } from "@tanstack/react-router";
import { AdminWorkspace } from "@/components/cms/AdminWorkspace";
import { adminHead } from "@/lib/cms/metadata";
export const Route = createFileRoute("/_authenticated/admin/")({
  ssr: false,
  head: () => adminHead("Dashboard"),
  component: AdminWorkspace,
});
