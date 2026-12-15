import { TableSkeleton } from "@/components/loading/Loaders";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  staffList,
  inviteStaff,
  changeStaff,
  sendStaffPasswordReset,
} from "@/lib/cms/staff.functions";
import { getStaffAccess } from "@/lib/cms/access.functions";
import { canAssignRole, staffRoles, type StaffRole } from "@/lib/cms/permissions";
import { emailCooldownSeconds } from "@/lib/cms/auth-recovery";
import { LoaderCircle, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CMSPageHeader } from "./WorkspaceUI";
export function StaffPage() {
  const list = useServerFn(staffList),
    invite = useServerFn(inviteStaff),
    change = useServerFn(changeStaff),
    resetPassword = useServerFn(sendStaffPasswordReset),
    checkAccess = useServerFn(getStaffAccess);
  const queryClient = useQueryClient();
  const access = useQuery({
    queryKey: ["staff-access"],
    queryFn: () => checkAccess(),
    retry: false,
  });
  const actor = access.data?.role;
  const availableRoles = staffRoles.filter(
    (next) => actor && canAssignRole(actor, null, next, false),
  );
  const roleLabel = (value: StaffRole) =>
    ({ journalist: "Journalist", editor: "Editor", admin: "Admin", super_admin: "Super Admin" })[
      value
    ];
  const staff = useQuery({ queryKey: ["cms-staff"], queryFn: () => list(), retry: false });
  const [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [role, setRole] = useState<StaffRole>("journalist"),
    [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [emailCooldown, setEmailCooldown] = useState(0);
  useEffect(() => {
    if (emailCooldown <= 0) return;
    const timer = window.setTimeout(
      () => setEmailCooldown((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [emailCooldown]);
  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["cms-staff"] }),
      queryClient.invalidateQueries({ queryKey: ["cms-dashboard"] }),
    ]);
  }
  return (
    <main className="max-w-5xl mx-auto w-full min-w-0 md:py-2">
      <CMSPageHeader
        title="Staff management"
        description="Invite your team, manage trusted roles and send private password reset emails."
      />
      <div className="mb-6 rounded-sm border border-border bg-background p-4 sm:p-5">
        <h2 className="mb-1 text-lg font-semibold">Invite a team member</h2>
        <p className="mb-4 text-xs text-muted-foreground">
          Your available roles follow your administrator permissions. Passwords are set privately by
          email.
        </p>
        <form
          className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (pending || emailCooldown > 0) return;
            setPending(true);
            setMessage("");
            setEmailCooldown(emailCooldownSeconds);
            try {
              await invite({
                data: {
                  name,
                  email,
                  role,
                  redirect: `${window.location.origin}/admin/reset-password`,
                },
              });
              setMessage(
                "Invitation sent. The staff member can choose a password privately from their email.",
              );
              setName("");
              setEmail("");
              await refresh();
            } catch (e) {
              setMessage(e instanceof Error ? e.message : "Invitation failed.");
            } finally {
              setPending(false);
            }
          }}
        >
          <Input
            aria-label="Staff name"
            placeholder="Full name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            aria-label="Staff email"
            type="email"
            placeholder="Email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <select
            aria-label="New staff role"
            className="border border-border bg-background p-2"
            value={role}
            onChange={(e) => setRole(e.target.value as StaffRole)}
          >
            {availableRoles.map((r) => (
              <option key={r} value={r}>
                {roleLabel(r)}
              </option>
            ))}
          </select>
          <Button disabled={pending || emailCooldown > 0 || !availableRoles.length}>
            {pending ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <Mail className="size-4" />
            )}
            {pending
              ? "Sending…"
              : emailCooldown > 0
                ? `Send again in ${emailCooldown}s`
                : "Invite staff"}
          </Button>
        </form>
      </div>
      {message && (
        <p role="status" className="my-4">
          {message}
        </p>
      )}
      {staff.error ? (
        <p role="alert">Administrator permission required.</p>
      ) : staff.isPending ? (
        <div className="mt-8">
          <TableSkeleton rows={4} />
        </div>
      ) : (
        <div className="mt-8 rounded-sm border border-border bg-background px-4 sm:px-5">
          {staff.data?.map((p) => (
            <div
              key={p.id}
              className="grid grid-cols-2 items-center gap-3 border-b border-border py-5 last:border-b-0 2xl:grid-cols-[minmax(0,1fr)_auto_auto_auto_auto]"
            >
              <div className="col-span-2 min-w-0 2xl:col-span-1">
                <strong className="break-words">{p.full_name || p.email}</strong>
                <p className="truncate text-sm text-muted-foreground">{p.email}</p>
              </div>
              <span>{p.is_active ? "Active" : "Inactive"}</span>
              <select
                aria-label={`Role for ${p.full_name}`}
                value={p.role ?? "journalist"}
                className="border border-border p-2 bg-background"
                disabled={
                  Boolean(busyId) ||
                  !actor ||
                  p.id === access.data?.profile.id ||
                  !staffRoles.some((next) => canAssignRole(actor, p.role, next, false))
                }
                onChange={async (e) => {
                  const nextRole = e.target.value as StaffRole;
                  if (!window.confirm("Change this staff role?")) return;
                  setBusyId(p.id);
                  try {
                    await change({
                      data: { id: p.id, role: nextRole, active: p.is_active },
                    });
                    await refresh();
                  } catch (e) {
                    setMessage(e instanceof Error ? e.message : "Update failed.");
                  } finally {
                    setBusyId(null);
                  }
                }}
              >
                {staffRoles.map((r) => (
                  <option
                    key={r}
                    value={r}
                    disabled={r !== p.role && (!actor || !canAssignRole(actor, p.role, r, false))}
                  >
                    {roleLabel(r)}
                  </option>
                ))}
              </select>
              <Button
                variant="outline"
                disabled={
                  Boolean(busyId) ||
                  !actor ||
                  !canAssignRole(
                    actor,
                    p.role,
                    p.role ?? "journalist",
                    p.id === access.data?.profile.id,
                  )
                }
                onClick={async () => {
                  if (!window.confirm("Change staff activation?")) return;
                  setBusyId(p.id);
                  try {
                    await change({
                      data: { id: p.id, role: p.role ?? "journalist", active: !p.is_active },
                    });
                    await refresh();
                  } catch (e) {
                    setMessage(e instanceof Error ? e.message : "Update failed.");
                  } finally {
                    setBusyId(null);
                  }
                }}
              >
                {p.is_active ? "Deactivate" : "Activate"}
              </Button>
              <Button
                variant="outline"
                disabled={
                  Boolean(busyId) ||
                  emailCooldown > 0 ||
                  !p.is_active ||
                  !actor ||
                  !(
                    p.id === access.data?.profile.id ||
                    (p.role && canAssignRole(actor, p.role, p.role, false))
                  )
                }
                onClick={async () => {
                  if (!window.confirm(`Send a private password reset email to ${p.email}?`)) return;
                  setBusyId(p.id);
                  setEmailCooldown(emailCooldownSeconds);
                  try {
                    await resetPassword({ data: { id: p.id } });
                    setMessage(
                      "Password reset email sent. The staff member can set their password privately.",
                    );
                  } catch (failure) {
                    setMessage(
                      failure instanceof Error ? failure.message : "Reset email could not be sent.",
                    );
                  } finally {
                    setBusyId(null);
                  }
                }}
              >
                <Mail className="size-4" />
                Send password reset
              </Button>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
