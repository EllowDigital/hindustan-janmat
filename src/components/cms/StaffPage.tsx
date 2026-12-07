import { TableSkeleton } from "@/components/loading/Loaders";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { staffList, inviteStaff, changeStaff } from "@/lib/cms/staff.functions";
import { staffRoles, type StaffRole } from "@/lib/cms/permissions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
export function StaffPage() {
  const list = useServerFn(staffList),
    invite = useServerFn(inviteStaff),
    change = useServerFn(changeStaff);
  const staff = useQuery({ queryKey: ["cms-staff"], queryFn: () => list(), retry: false });
  const [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [role, setRole] = useState<StaffRole>("journalist"),
    [message, setMessage] = useState("");
  return (
    <main className="max-w-5xl mx-auto w-full min-w-0 md:py-2">
      <Link to="/admin" className="text-primary">
        ← Newsroom
      </Link>
      <h1 className="my-6 text-2xl sm:text-3xl">Staff management</h1>
      <form
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await invite({
              data: {
                name,
                email,
                role,
                redirect: `${window.location.origin}/admin/reset-password`,
              },
            });
            setMessage("Invitation sent.");
            await staff.refetch();
          } catch (e) {
            setMessage(e instanceof Error ? e.message : "Invitation failed.");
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
          {staffRoles.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        <Button>Invite staff</Button>
      </form>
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
        <div className="mt-8 space-y-3">
          {staff.data?.map((p) => (
            <div
              key={p.id}
              className="grid grid-cols-2 items-center gap-3 border-b border-border py-4 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto]"
            >
              <div className="col-span-2 min-w-0 sm:col-span-1">
                <strong className="break-words">{p.full_name || p.email}</strong>
                <p className="truncate text-sm text-muted-foreground">{p.email}</p>
              </div>
              <span>{p.is_active ? "Active" : "Inactive"}</span>
              <select
                aria-label={`Role for ${p.full_name}`}
                value={p.role ?? "journalist"}
                className="border border-border p-2 bg-background"
                onChange={async (e) => {
                  if (!window.confirm("Change this staff role?")) return;
                  try {
                    await change({
                      data: { id: p.id, role: e.target.value as StaffRole, active: p.is_active },
                    });
                    await staff.refetch();
                  } catch (e) {
                    setMessage(e instanceof Error ? e.message : "Update failed.");
                  }
                }}
              >
                {staffRoles.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
              <Button
                variant="outline"
                onClick={async () => {
                  if (!window.confirm("Change staff activation?")) return;
                  try {
                    await change({
                      data: { id: p.id, role: p.role ?? "journalist", active: !p.is_active },
                    });
                    await staff.refetch();
                  } catch (e) {
                    setMessage(e instanceof Error ? e.message : "Update failed.");
                  }
                }}
              >
                {p.is_active ? "Deactivate" : "Activate"}
              </Button>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
