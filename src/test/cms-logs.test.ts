import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { clearAuditHistory } from "@/lib/cms/logs.server";

function staffClient(role: string, active = true) {
  return {
    from: (table: string) => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: table === "profiles" ? { id: "staff", is_active: active } : { role },
          }),
        }),
      }),
    }),
  } as unknown as SupabaseClient<Database>;
}

describe("Audit cleanup", () => {
  for (const role of ["journalist", "editor"]) {
    it(`rejects ${role} before privileged access`, async () => {
      const getAdmin = vi.fn();
      await expect(clearAuditHistory(staffClient(role), "staff", getAdmin)).rejects.toThrow(
        "permission",
      );
      expect(getAdmin).not.toHaveBeenCalled();
    });
  }
  it("rejects inactive administrators", async () => {
    const getAdmin = vi.fn();
    await expect(clearAuditHistory(staffClient("admin", false), "staff", getAdmin)).rejects.toThrow(
      "permission",
    );
    expect(getAdmin).not.toHaveBeenCalled();
  });
  for (const role of ["admin", "super_admin"]) {
    it(`lets ${role} delete only existing audit rows and returns the exact count`, async () => {
      const lte = vi.fn().mockResolvedValue({ error: null, count: 5 });
      const remove = vi.fn(() => ({ lte }));
      const from = vi.fn(() => ({ delete: remove }));
      const admin = { from } as unknown as SupabaseClient<Database>;
      const before = Date.now();
      expect(await clearAuditHistory(staffClient(role), "staff", async () => admin)).toEqual({
        deleted: 5,
      });
      expect(from).toHaveBeenCalledExactlyOnceWith("audit_logs");
      expect(remove).toHaveBeenCalledWith({ count: "exact" });
      expect(lte).toHaveBeenCalledWith("created_at", expect.any(String));
      const cutoff: unknown = lte.mock.calls[0]?.[1];
      if (typeof cutoff !== "string") throw new Error("Missing cleanup cutoff");
      expect(Date.parse(cutoff)).toBeGreaterThanOrEqual(before);
      expect(Date.parse(cutoff)).toBeLessThanOrEqual(Date.now());
    });
  }
});
