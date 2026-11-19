import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { getStaffAccess } from "@/lib/cms/access.functions";
import { AdminWorkspace } from "@/components/cms/AdminWorkspace";
export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async () => ({ staff: await getStaffAccess() }),
  component: StaffLayout,
});
function StaffLayout() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return path === "/admin" || path === "/admin/" ? (
    <Outlet />
  ) : (
    <AdminWorkspace>
      <Outlet />
    </AdminWorkspace>
  );
}
