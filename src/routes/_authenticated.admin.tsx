import { createFileRoute, Outlet } from "@tanstack/react-router";
import { getStaffAccess } from "@/lib/cms/access.functions";
export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async () => ({ staff: await getStaffAccess() }),
  component: () => <Outlet />,
});
