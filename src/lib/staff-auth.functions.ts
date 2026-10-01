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

export function resolveStaffRole(roles: string[]): StaffRole | undefined {
  if (roles.includes("owner")) return "owner";
  if (roles.includes("admin")) return "admin";
  if (roles.includes("manager")) return "manager";
  if (roles.includes("staff")) return "staff";
  return undefined;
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

/**
 * Resolves the staff role for the *currently authenticated* user.
 * Credentials are verified client-side (Supabase Auth with the publishable key)
 * before this runs, so the bearer token is the only identity source — there is
 * no client-supplied userId and no service-role sign-in.
 */
export const staffLogin = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        email: z.string().email(),
        password: z.string().min(8),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    // 1. Rate limiting by email (durable; falls back to in-memory).
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const rateKey = `login:${data.email.toLowerCase()}`;
    let withinLimit = false;
    try {
      const { data: ok } = await (supabaseAdmin as any).rpc("check_rate_limit", {
        p_key: rateKey,
        p_max: 5,
        p_window_seconds: 600,
      });
      withinLimit = Boolean(ok);
    } catch {
      withinLimit = checkLoginRateLimit(data.email.toLowerCase());
    }
    if (!withinLimit) {
      throw new Error("Too many failed attempts. Please wait 10 minutes before trying again.");
    }

    // 2. Identity comes from the verified bearer token (client already signed in).
    const { getAuthenticatedUser } = await import("@/lib/admin.server");
    const { userId } = await getAuthenticatedUser();

    // 3. Resolve role from user_roles.
    const { data: rows } = await supabaseAdmin
      .from("user_roles" as any)
      .select("role")
      .eq("user_id", userId);

    const roleList = ((rows || []) as any[]).map((r) => r.role as string);
    const staffRole = resolveStaffRole(roleList);

    // Customers and non-staff are strictly forbidden.
    if (!staffRole) {
      throw new Error("Invalid credentials or unauthorized access.");
    }

    const permissions = computePermissions(staffRole);

    // 4. Audit log for successful login.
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
      user: {
        id: userId,
        email: data.email,
        role: staffRole,
        permissions,
      },
    };
  });

export const getStaffSession = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        email: z.string().email(),
      })
      .parse(data),
  )
  .handler(async () => {
    const { getAuthenticatedUser } = await import("@/lib/admin.server");
    const { userId } = await getAuthenticatedUser();

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: roleRows } = await supabaseAdmin
      .from("user_roles" as any)
      .select("role")
      .eq("user_id", userId);

    const roleList = ((roleRows || []) as any[]).map((r) => r.role as string);
    const staffRole = resolveStaffRole(roleList);
    if (!staffRole) {
      return null;
    }

    return {
      role: staffRole,
      permissions: computePermissions(staffRole),
    };
  });

export const inviteStaffMember = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        email: z.string().email(),
        role: z.enum(["admin", "manager", "staff"]),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { getAuthenticatedStaffUser } = await import("@/lib/admin.server");
    const { userId, role } = await getAuthenticatedStaffUser();
    const { assertAdminOrOwner } = await import("@/lib/admin.server");
    assertAdminOrOwner(role);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: invite, error } = await supabaseAdmin
      .from("staff_invites" as any)
      .upsert(
        {
          email: data.email.toLowerCase().trim(),
          role: data.role,
          invited_by: userId,
          expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        },
        { onConflict: "email" },
      )
      .select("id, email, role, token, expires_at")
      .single();

    if (error || !invite) {
      console.error("[Staff Invite Error]", error);
      throw new Error("Could not create staff invite.");
    }

    await supabaseAdmin.from("audit_logs" as any).insert({
      user_id: userId,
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
        entityType: z.string().optional(),
        limit: z.number().int().min(1).max(100).default(50),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { getAuthenticatedStaffUser } = await import("@/lib/admin.server");
    const { userId, role } = await getAuthenticatedStaffUser();
    const { assertAdminOrOwner } = await import("@/lib/admin.server");
    assertAdminOrOwner(role);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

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
        targetEmail: z.string().email(),
        newPassword: z.string().min(8),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { getAuthenticatedStaffUser } = await import("@/lib/admin.server");
    const { userId, role } = await getAuthenticatedStaffUser();
    const { assertAdminOrOwner } = await import("@/lib/admin.server");
    assertAdminOrOwner(role);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: usersData, error: listError } = await supabaseAdmin.auth.admin.listUsers();
    if (listError || !usersData?.users) {
      throw new Error("Could not list users from authentication system.");
    }

    const cleanEmail = data.targetEmail.toLowerCase().trim();
    const targetUser = usersData.users.find((u) => u.email?.toLowerCase() === cleanEmail);

    if (!targetUser) {
      throw new Error(`Staff account with email ${cleanEmail} was not found.`);
    }

    // 3. Update password via Supabase Admin API
    const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(targetUser.id, {
      password: data.newPassword,
    });

    if (updateError) {
      throw new Error(updateError.message || "Failed to update staff credentials.");
    }

    try {
      await supabaseAdmin.from("audit_logs" as any).insert({
        user_id: userId,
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
