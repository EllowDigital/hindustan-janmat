import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { updateProfile } from "@/lib/cms/staff.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminHead } from "@/lib/cms/metadata";
export const Route = createFileRoute("/_authenticated/admin/profile")({
  head: () => adminHead("My profile"),
  component: Profile,
});
function Profile() {
  const { staff } = Route.useRouteContext();
  const [name, setName] = useState(staff.profile.full_name),
    [message, setMessage] = useState("");
  const save = useServerFn(updateProfile);
  return (
    <main className="max-w-xl mx-auto w-full min-w-0 md:py-2">
      <h1 className="mb-6 text-2xl sm:text-3xl">My profile</h1>
      <p className="mb-5 text-muted-foreground">
        {staff.profile.email} · {staff.role}
      </p>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await save({ data: { name } });
            setMessage("Profile saved.");
          } catch (e) {
            setMessage(e instanceof Error ? e.message : "Save failed.");
          }
        }}
      >
        <Input
          aria-label="Full name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Button>Save profile</Button>
        {message && <p role="status">{message}</p>}
      </form>
    </main>
  );
}
