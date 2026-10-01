import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { KeyRound, UserPlus, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useI18n } from "@/i18n";
import { useStaffAuth } from "@/lib/staff-auth";
import { inviteStaffMember, resetStaffPassword } from "@/lib/staff-auth.functions";

export const Route = createFileRoute("/staff/team")({
  head: () => ({
    meta: [
      { title: "Staff Team & Invites — Staff Portal" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: StaffTeamPage,
});

function StaffTeamPage() {
  const { lang } = useI18n();
  const { staffUser } = useStaffAuth();
  const inviteFn = useServerFn(inviteStaffMember);
  const resetFn = useServerFn(resetStaffPassword);

  // Invite state
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"admin" | "manager" | "staff">("staff");
  const [loading, setLoading] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);

  // Reset Password state
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetLoading, setResetLoading] = useState(false);

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !staffUser) return;

    setLoading(true);
    try {
      const res = await inviteFn({
        data: {
          invitedByUserId: staffUser.id,
          email: email.trim().toLowerCase(),
          role,
        },
      });
      if (res.success) {
        toast.success(
          lang === "ar"
            ? `تم إرسال دعوة الانضمام بنجاح إلى ${email}`
            : `Invite successfully created for ${email}`,
        );
        setEmail("");
        setInviteModalOpen(false);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to invite staff member");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim() || !newPassword || !staffUser) return;

    if (newPassword.length < 8) {
      toast.error(
        lang === "ar"
          ? "يجب أن تكون كلمة المرور 8 خانات على الأقل"
          : "Password must be at least 8 characters",
      );
      return;
    }

    setResetLoading(true);
    try {
      const res = await resetFn({
        data: {
          callerUserId: staffUser.id,
          targetEmail: resetEmail.trim().toLowerCase(),
          newPassword,
        },
      });

      if (res.success) {
        toast.success(
          lang === "ar"
            ? `تم تحديث كلمة المرور بنجاح للموظف ${resetEmail}`
            : `Password reset successfully for ${resetEmail}`,
        );
        setResetEmail("");
        setNewPassword("");
        setResetModalOpen(false);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to reset staff password");
    } finally {
      setResetLoading(false);
    }
  };

  if (!staffUser?.permissions.canManageStaff) {
    return (
      <div className="glass-card flex flex-col items-center justify-center p-12 text-center rounded-3xl">
        <Users className="size-12 text-destructive mb-3" />
        <h2 className="text-base font-bold">Access Restricted</h2>
        <p className="text-xs text-muted-foreground mt-1">
          Only Owners and Admins can manage staff members and invites.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-foreground">
            {lang === "ar" ? "طاقم العمل والدعوات" : "Staff Team & Invitations"}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {lang === "ar"
              ? "إدارة صلاحيات فريق العمل، مديري المنيو، ودعوة وتحديث بيانات الموظفين."
              : "Manage team permissions, catalog managers, and staff credentials."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Reset Password Button */}
          <button
            type="button"
            onClick={() => setResetModalOpen(true)}
            className="tap inline-flex items-center gap-2 rounded-full border border-border/80 glass-2 px-4 py-2.5 text-xs font-bold text-foreground shadow-xs hover:border-accent/40"
          >
            <KeyRound className="size-3.5 text-accent" />
            <span>{lang === "ar" ? "تغيير كلمة مرور موظف" : "Reset Credentials"}</span>
          </button>

          {/* Invite Staff Member Button */}
          <button
            type="button"
            onClick={() => setInviteModalOpen(true)}
            className="tap inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-xs font-black text-accent-foreground shadow-md hover:scale-105 active:scale-95"
          >
            <UserPlus className="size-4" />
            <span>{lang === "ar" ? "دعوة موظف جديد" : "Invite Staff Member"}</span>
          </button>
        </div>
      </div>

      {/* Roles Legend Card */}
      <div className="glass-card rounded-3xl p-5 border border-border/70 space-y-3">
        <h2 className="text-xs font-black uppercase text-muted-foreground tracking-wider">
          {lang === "ar" ? "مستويات الصلاحيات في النظام" : "Role Permission Levels"}
        </h2>
        <div className="grid gap-3 sm:grid-cols-3 text-xs">
          <div className="rounded-2xl bg-rose-500/10 border border-rose-500/20 p-3.5 space-y-1">
            <span className="font-extrabold text-rose-600 dark:text-rose-400">Owner & Admin</span>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Full control: create, edit, delete products, manage staff accounts, inspect audit
              logs, and view cost prices.
            </p>
          </div>

          <div className="rounded-2xl bg-blue-500/10 border border-blue-500/20 p-3.5 space-y-1">
            <span className="font-extrabold text-blue-600 dark:text-blue-400">Manager</span>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Catalog management: create and edit products and categories, toggle availability. No
              permanent delete or staff control.
            </p>
          </div>

          <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/20 p-3.5 space-y-1">
            <span className="font-extrabold text-emerald-600 dark:text-emerald-400">Staff</span>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Frontline operations: toggle dish availability (Available / Sold Out) only.
            </p>
          </div>
        </div>
      </div>

      {/* Invite Modal */}
      {inviteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setInviteModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-3xl bg-background p-6 shadow-2xl border border-border space-y-4">
            <h3 className="text-base font-black text-foreground">
              {lang === "ar" ? "دعوة عضو جديد لفريق العمل" : "Send Staff Invitation"}
            </h3>

            <form onSubmit={handleSendInvite} className="space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1">Staff Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="employee@tajrestaurant.com"
                  className="w-full rounded-2xl border border-border bg-background px-4 py-2.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Assigned Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as any)}
                  className="w-full rounded-2xl border border-border bg-background px-4 py-2.5 text-xs font-bold outline-none"
                >
                  <option value="staff">Staff (Toggle availability only)</option>
                  <option value="manager">Manager (Create/Edit catalog)</option>
                  <option value="admin">Admin (Full access)</option>
                </select>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setInviteModalOpen(false)}
                  className="tap flex-1 rounded-full border border-border py-2.5 text-xs font-bold hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="tap flex-1 rounded-full bg-accent py-2.5 text-xs font-black text-accent-foreground shadow-sm disabled:opacity-50"
                >
                  {loading ? "Sending…" : "Send Invite"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Staff Credentials Modal */}
      {resetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setResetModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-3xl bg-background p-6 shadow-2xl border border-border space-y-4">
            <div className="flex items-center gap-2.5 pb-2 border-b border-border/60">
              <div className="flex size-9 items-center justify-center rounded-xl bg-accent/15 text-accent">
                <KeyRound className="size-4.5" />
              </div>
              <div>
                <h3 className="text-base font-black text-foreground">
                  {lang === "ar" ? "إعادة تعيين كلمة مرور موظف" : "Reset Staff Credentials"}
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  {lang === "ar"
                    ? "تحديث كلمة المرور لحساب أي موظف مسجل"
                    : "Update the password for any registered staff account"}
                </p>
              </div>
            </div>

            <form onSubmit={handleResetPassword} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold mb-1">
                  {lang === "ar" ? "البريد الإلكتروني للموظف" : "Staff Email Address"}
                </label>
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="employee@tajrestaurant.com"
                  className="w-full rounded-2xl border border-border bg-background px-4 py-2.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  {lang === "ar"
                    ? "كلمة المرور الجديدة (8 خانات على الأقل)"
                    : "New Password (min 8 characters)"}
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-2xl border border-border bg-background px-4 py-2.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setResetModalOpen(false)}
                  className="tap flex-1 rounded-full border border-border py-2.5 text-xs font-bold hover:bg-muted"
                >
                  {lang === "ar" ? "إلغاء" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={resetLoading}
                  className="tap flex-1 rounded-full bg-accent py-2.5 text-xs font-black text-accent-foreground shadow-sm disabled:opacity-50"
                >
                  {resetLoading
                    ? lang === "ar"
                      ? "جاري التحديث…"
                      : "Updating…"
                    : lang === "ar"
                      ? "تحديث كلمة المرور"
                      : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
