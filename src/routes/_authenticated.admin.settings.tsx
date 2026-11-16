import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "@/components/cms/SettingsPage";
import { adminHead } from "@/lib/cms/metadata";
export const Route = createFileRoute("/_authenticated/admin/settings")({
  head: () => adminHead("Website settings"),
  component: SettingsPage,
});
