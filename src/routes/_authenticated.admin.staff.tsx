import { createFileRoute } from "@tanstack/react-router";
import { StaffPage } from "@/components/cms/StaffPage";
import { adminHead } from "@/lib/cms/metadata";
export const Route = createFileRoute("/_authenticated/admin/staff")({
  head: () => adminHead("Staff management"),
  component: StaffPage,
});
