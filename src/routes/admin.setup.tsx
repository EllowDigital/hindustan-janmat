import { createFileRoute } from "@tanstack/react-router";
import { FirstAdminSetup } from "@/components/cms/FirstAdminSetup";
import { adminHead } from "@/lib/cms/metadata";
export const Route = createFileRoute("/admin/setup")({
  head: () => adminHead("First administrator setup"),
  component: FirstAdminSetup,
});
