import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// In-Memory sliding window rate limiter for staff logins
const loginAttempts = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_ATTEMPTS = 5;

function checkLoginRateLimit(identifier: string): boolean {
  const now = Date.now();
  const attempts = loginAttempts.get(identifier) || [];
  const recent = attempts.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= MAX_ATTEMPTS) {
    return false;
  }
  recent.push(now);
  loginAttempts.set(identifier, recent);
  return true;
}

export type StaffRole = "owner" | "admin" | "manager" | "staff";

export interface StaffPermissions {
  role: StaffRole;
  canDelete: boolean;
  canDeleteProducts: boolean;
  canEdit: boolean;
  canManageProducts: boolean;
  canToggleAvailability: boolean;
  canManageStaff: boolean;
  canViewAuditLogs: boolean;
  canViewCostPrice: boolean;
}

export function computePermissions(role: StaffRole): StaffPermissions {
  const isOwnerOrAdmin = role === "owner" || role === "admin";
  const isManagerOrHigher = isOwnerOrAdmin || role === "manager";

  return {
    role,
    canDelete: isOwnerOrAdmin,
    canDeleteProducts: isOwnerOrAdmin,
    canEdit: isManagerOrHigher,
    canManageProducts: isManagerOrHigher,
    canToggleAvailability: true, // all staff can toggle availability
    canManageStaff: isOwnerOrAdmin,
    canViewAuditLogs: isOwnerOrAdmin,
    canViewCostPrice: isOwnerOrAdmin,
  };
}

export const staffLogin = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        email: z.string().email(),
        password: z.string().min(8),
      })
      .parse(data)
  )
  .handler(async ({ data }) => {
    // 1. Rate Limiting Check
    if (!checkLoginRateLimit(data.email.toLowerCase())) {
      throw new Error("Too many failed attempts. Please wait 10 minutes before trying again.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 2. Authenticate user with Supabase Auth
    const { data: authData, error: authError } = await supabaseAdmin.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    });

    if (authError || !authData.user) {
      // Generic error message to prevent account enumeration
      throw new Error("Invalid credentials or unauthorized access.");
    }

    const userId = authData.user.id;

    // 3. Check Role in user_roles table
    const { data: roleData, error: roleError } = await supabaseAdmin
      .from("user_roles" as any)
      .select("role")
      .eq("user_id", userId)
      .maybeSingle();

    const role = (roleData as any)?.role as string | undefined;

    // Customers and non-staff are strictly forbidden
    if (roleError || !role || !["owner", "admin", "manager", "staff"].includes(role)) {
      // Immediately sign out customer
      await supabaseAdmin.auth.admin.signOut(userId);
      throw new Error("Invalid credentials or unauthorized access.");
    }

    const staffRole = role as StaffRole;
    const permissions = computePermissions(staffRole);

    // 4. Record Audit Log for successful login
    try {
      await supabaseAdmin.from("audit_logs" as any).insert({
        user_id: userId,
        user_email: data.email,
        action: "login",
        entity_type: "auth",
        entity_id: userId,
        after_state: { role: staffRole },
        created_at: new Date().toISOString(),
      });
    } catch {
      // Non-critical audit failure
    }

    return {
      success: true,
      token: authData.session?.access_token,
      user: {
        id: userId,
        email: authData.user.email,
        role: staffRole,
        permissions,
      },
    };
  });

export const getStaffSession = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        userId: z.string().uuid(),
      })
      .parse(data)
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: roleData } = await supabaseAdmin
      .from("user_roles" as any)
      .select("role")
      .eq("user_id", data.userId)
      .maybeSingle();

    const role = (roleData as any)?.role as string | undefined;
    if (!role || !["owner", "admin", "manager", "staff"].includes(role)) {
      return null;
    }

    const staffRole = role as StaffRole;
    return {
      role: staffRole,
      permissions: computePermissions(staffRole),
    };
  });

export const inviteStaffMember = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        invitedByUserId: z.string().uuid(),
        email: z.string().email(),
        role: z.enum(["admin", "manager", "staff"]),
      })
      .parse(data)
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Verify caller is admin or owner
    const { data: callerRole } = await supabaseAdmin
      .from("user_roles" as any)
      .select("role")
      .eq("user_id", data.invitedByUserId)
      .maybeSingle();

    const callerRoleName = (callerRole as any)?.role;
    if (callerRoleName !== "owner" && callerRoleName !== "admin") {
      throw new Error("Forbidden: Only owners and admins can invite staff members.");
    }

    // Insert or update staff invite
    const { data: invite, error } = await supabaseAdmin
      .from("staff_invites" as any)
      .upsert(
        {
          email: data.email.toLowerCase().trim(),
          role: data.role,
          invited_by: data.invitedByUserId,
          expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        },
        { onConflict: "email" }
      )
      .select("id, email, role, token, expires_at")
      .single();

    if (error || !invite) {
      console.error("[Staff Invite Error]", error);
      throw new Error("Could not create staff invite.");
    }

    // Audit log
    await supabaseAdmin.from("audit_logs" as any).insert({
      user_id: data.invitedByUserId,
      action: "invite",
      entity_type: "staff",
      entity_id: (invite as any).id,
      after_state: { email: data.email, role: data.role },
      created_at: new Date().toISOString(),
    });

    return {
      success: true,
      invite: invite as any,
    };
  });

export const getAuditLogs = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) =>
    z
      .object({
        userId: z.string().uuid(),
        entityType: z.string().optional(),
        limit: z.number().int().min(1).max(100).default(50),
      })
      .parse(data)
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Verify caller is owner or admin
    const { data: callerRole } = await supabaseAdmin
      .from("user_roles" as any)
      .select("role")
      .eq("user_id", data.userId)
      .maybeSingle();

    const role = (callerRole as any)?.role;
    if (role !== "owner" && role !== "admin") {
      throw new Error("Forbidden: Only owners and admins can inspect audit logs.");
    }

    let query = supabaseAdmin
      .from("audit_logs" as any)
      .select("*")
      .order("created_at", { ascending: false })
      .limit(data.limit);

    if (data.entityType && data.entityType !== "all") {
      query = query.eq("entity_type", data.entityType);
    }

    const { data: logs, error } = await query;
    if (error) throw new Error("Could not load audit logs");
    return logs || [];
  });

export const resetStaffPassword = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        callerUserId: z.string().uuid(),
        targetEmail: z.string().email(),
        newPassword: z.string().min(8),
      })
      .parse(data)
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 1. Verify caller is owner or admin
    const { data: callerRole } = await supabaseAdmin
      .from("user_roles" as any)
      .select("role")
      .eq("user_id", data.callerUserId)
      .maybeSingle();

    const role = (callerRole as any)?.role;
    if (role !== "owner" && role !== "admin") {
      throw new Error("Forbidden: Only owners and admins can reset staff credentials.");
    }

    // 2. Find target user
    const { data: usersData, error: listError } = await supabaseAdmin.auth.admin.listUsers();
    if (listError || !usersData?.users) {
      throw new Error("Could not list users from authentication system.");
    }

    const cleanEmail = data.targetEmail.toLowerCase().trim();
    const targetUser = usersData.users.find(
      (u) => u.email?.toLowerCase() === cleanEmail
    );

    if (!targetUser) {
      throw new Error(`Staff account with email ${cleanEmail} was not found.`);
    }

    // 3. Update password via Supabase Admin API
    const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
      targetUser.id,
      { password: data.newPassword }
    );

    if (updateError) {
      throw new Error(updateError.message || "Failed to update staff credentials.");
    }

    // 4. Record in Audit Log
    try {
      await supabaseAdmin.from("audit_logs" as any).insert({
        user_id: data.callerUserId,
        action: "reset_password",
        entity_type: "staff",
        entity_id: targetUser.id,
        after_state: { email: cleanEmail },
        created_at: new Date().toISOString(),
      });
    } catch {
      // Non-critical audit failure
    }

    return { success: true };
  });

