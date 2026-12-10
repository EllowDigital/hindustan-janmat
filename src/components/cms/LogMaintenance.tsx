import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2, Loader2 } from "lucide-react";
import { getAuditLogCount, clearAuditLogs } from "@/lib/cms/logs.functions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

export function LogMaintenance() {
  const client = useQueryClient();
  const countFn = useServerFn(getAuditLogCount);
  const clearFn = useServerFn(clearAuditLogs);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const logs = useQuery({ queryKey: ["cms-audit-count"], queryFn: () => countFn(), retry: false });
  const clear = useMutation({
    mutationFn: () => clearFn({ data: { confirmed: true } }),
    onSuccess: async (result) => {
      setOpen(false);
      setMessage(`${result.deleted} log entries deleted.`);
      await Promise.all([
        client.invalidateQueries({ queryKey: ["cms-audit-count"] }),
        client.invalidateQueries({ queryKey: ["cms-dashboard"] }),
        client.invalidateQueries({ queryKey: ["cms-records", "audit_logs"] }),
      ]);
    },
  });
  return (
    <section className="mt-10 border-t-2 border-border pt-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <h2 className="text-xl">Activity logs</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {logs.isPending
              ? "Checking logs…"
              : logs.error
                ? "Log count unavailable."
                : `${logs.data?.count ?? 0} saved entries`}
          </p>
        </div>
        <Button
          variant="outline"
          disabled={!logs.data?.count || clear.isPending}
          onClick={() => {
            clear.reset();
            setOpen(true);
          }}
        >
          <Trash2 /> Clear logs
        </Button>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        Clears editorial activity history only. Articles, staff, messages and analytics are kept.
        Deleted space can be reused by the database; its reported size may not immediately decrease.
      </p>
      {message && (
        <p role="status" className="mt-3 text-sm">
          {message}
        </p>
      )}
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!clear.isPending) setOpen(next);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Permanently clear activity logs?</DialogTitle>
            <DialogDescription>
              This removes existing editorial audit history and cannot be undone. New activity will
              continue to be logged.
            </DialogDescription>
          </DialogHeader>
          {clear.error && (
            <p role="alert" className="text-sm text-destructive">
              {clear.error instanceof Error ? clear.error.message : "Could not clear logs."}
            </p>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" disabled={clear.isPending} onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" disabled={clear.isPending} onClick={() => clear.mutate()}>
              {clear.isPending ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" />
              ) : (
                <Trash2 />
              )}
              {clear.isPending ? "Clearing…" : "Delete logs permanently"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
