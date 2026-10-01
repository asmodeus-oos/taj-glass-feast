import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Eye, RefreshCw, ShieldAlert, X } from "lucide-react";
import { useState } from "react";

import { useI18n } from "@/i18n";
import { useStaffAuth } from "@/lib/staff-auth";
import { getAuditLogs } from "@/lib/staff-auth.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/staff/audit")({
  head: () => ({
    meta: [{ title: "Audit Log — Staff Portal" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: StaffAuditLogPage,
});

function StaffAuditLogPage() {
  const { lang } = useI18n();
  const { staffUser } = useStaffAuth();
  const fetchLogsFn = useServerFn(getAuditLogs);
  const [entityFilter, setEntityFilter] = useState("all");
  const [selectedLog, setSelectedLog] = useState<any | null>(null);

  const logsQuery = useQuery({
    queryKey: ["staff-audit-logs", staffUser?.id, entityFilter],
    queryFn: () =>
      fetchLogsFn({
        data: {
          userId: staffUser?.id || "",
          entityType: entityFilter,
          limit: 100,
        },
      }),
    enabled: Boolean(staffUser?.permissions.canViewAuditLogs),
  });

  if (!staffUser?.permissions.canViewAuditLogs) {
    return (
      <div className="glass-card flex flex-col items-center justify-center p-12 text-center rounded-3xl">
        <ShieldAlert className="size-12 text-destructive mb-3" />
        <h2 className="text-base font-bold">Access Restricted</h2>
        <p className="text-xs text-muted-foreground mt-1">
          Only Owners and Admins are permitted to inspect security audit logs.
        </p>
      </div>
    );
  }

  const logs = logsQuery.data || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-foreground">
            {lang === "ar" ? "سجل العمليات الأمني (Audit Log)" : "Security Audit Log"}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {lang === "ar"
              ? "سجل موثق لجميع التعديلات، الحذف، واستعادة المنتجات وصلاحيات الفريق."
              : "Immutable trail of all product modifications, deletions, and staff changes."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-bold"
          >
            <option value="all">All Entities</option>
            <option value="product">Products</option>
            <option value="category">Categories</option>
            <option value="staff">Staff Team</option>
            <option value="auth">Logins</option>
          </select>

          <button
            type="button"
            onClick={() => logsQuery.refetch()}
            className="tap flex size-8 items-center justify-center rounded-xl border border-border bg-background hover:bg-muted"
            title="Refresh"
          >
            <RefreshCw
              className={cn("size-3.5", logsQuery.isFetching && "animate-spin text-accent")}
            />
          </button>
        </div>
      </div>

      {/* Logs Table */}
      <div className="glass-card overflow-hidden rounded-3xl border border-border/70 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead className="border-b border-border/60 bg-muted/30 text-muted-foreground font-black uppercase tracking-wider text-[10px]">
              <tr>
                <th className="p-3.5 text-start">Timestamp</th>
                <th className="p-3.5 text-start">Staff Email</th>
                <th className="p-3.5 text-start">Action</th>
                <th className="p-3.5 text-start">Entity</th>
                <th className="p-3.5 text-start">Entity ID</th>
                <th className="p-3.5 text-end">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40 font-medium">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-muted-foreground">
                    No audit records logged yet.
                  </td>
                </tr>
              ) : (
                logs.map((log: any) => (
                  <tr key={log.id} className="hover:bg-accent/5 transition-colors">
                    <td className="p-3.5 num text-muted-foreground whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="p-3.5 font-bold text-foreground truncate max-w-xs">
                      {log.user_email || "System"}
                    </td>
                    <td className="p-3.5">
                      <span
                        className={cn(
                          "rounded-md px-2 py-0.5 text-[10px] font-black uppercase",
                          log.action === "delete"
                            ? "bg-destructive/20 text-destructive"
                            : log.action === "create"
                              ? "bg-emerald-500/20 text-emerald-600"
                              : "bg-accent/20 text-accent",
                        )}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="p-3.5 font-semibold text-foreground uppercase text-[11px]">
                      {log.entity_type}
                    </td>
                    <td className="p-3.5 num text-muted-foreground truncate max-w-xs">
                      {log.entity_id || "—"}
                    </td>
                    <td className="p-3.5 text-end">
                      {(log.before_state || log.after_state) && (
                        <button
                          type="button"
                          onClick={() => setSelectedLog(log)}
                          className="tap inline-flex items-center gap-1 rounded-lg bg-accent/15 px-2.5 py-1 text-[11px] font-bold text-accent hover:bg-accent/25"
                        >
                          <Eye className="size-3" />
                          <span>View Diff</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Log Diff Details Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setSelectedLog(null)}
          />
          <div className="relative z-10 w-full max-w-2xl rounded-3xl bg-background p-6 shadow-2xl border border-border space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-black text-foreground">
                  Audit Event: {selectedLog.action} ({selectedLog.entity_type})
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  {new Date(selectedLog.created_at).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="tap rounded-full p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div>
                <p className="font-bold text-muted-foreground mb-1">State Before:</p>
                <pre className="max-h-60 overflow-auto rounded-xl bg-muted/40 p-3 font-mono text-[11px] text-foreground">
                  {selectedLog.before_state
                    ? JSON.stringify(selectedLog.before_state, null, 2)
                    : "None"}
                </pre>
              </div>

              <div>
                <p className="font-bold text-muted-foreground mb-1">State After:</p>
                <pre className="max-h-60 overflow-auto rounded-xl bg-muted/40 p-3 font-mono text-[11px] text-foreground">
                  {selectedLog.after_state
                    ? JSON.stringify(selectedLog.after_state, null, 2)
                    : "None"}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
