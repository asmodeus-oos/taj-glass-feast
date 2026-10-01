import { supabaseAdmin } from "@/integrations/supabase/client.server";

export type Role = "owner" | "admin" | "manager" | "staff" | "customer";

export async function getUserRoles(userId: string): Promise<Role[]> {
  if (!userId) return [];
  const { data, error } = await supabaseAdmin
    .from("user_roles" as any)
    .select("role")
    .eq("user_id", userId);

  if (error || !data) return [];
  return (data as any[]).map((r) => r.role as Role);
}

export async function getUserRole(userId: string): Promise<Role | null> {
  const roles = await getUserRoles(userId);
  if (roles.includes("owner")) return "owner";
  if (roles.includes("admin")) return "admin";
  if (roles.includes("manager")) return "manager";
  if (roles.includes("staff")) return "staff";
  if (roles.includes("customer")) return "customer";
  return null;
}

export async function requireAdmin(userId: string): Promise<boolean> {
  const roles = await getUserRoles(userId);
  if (!roles.includes("admin") && !roles.includes("owner")) {
    throw new Error("Forbidden: Admin privileges required");
  }
  return true;
}

export async function requireStaffOrAdmin(userId: string): Promise<boolean> {
  const roles = await getUserRoles(userId);
  const isAllowed = roles.some((r) => ["owner", "admin", "manager", "staff"].includes(r));
  if (!isAllowed) {
    throw new Error("Forbidden: Staff or admin privileges required");
  }
  return true;
}

const MANAGER_ROLES: Role[] = ["owner", "admin", "manager"];
const ADMIN_ROLES: Role[] = ["owner", "admin"];
const STAFF_ROLES: Role[] = ["owner", "admin", "manager", "staff"];

export function assertManagerOrHigher(role: Role | null): void {
  if (!role || !MANAGER_ROLES.includes(role)) {
    throw new Error("Forbidden: Manager privileges required");
  }
}

export function assertAdminOrOwner(role: Role | null): void {
  if (!role || !ADMIN_ROLES.includes(role)) {
    throw new Error("Forbidden: Admin privileges required");
  }
}

export function assertStaff(role: Role | null): void {
  if (!role || !STAFF_ROLES.includes(role)) {
    throw new Error("Forbidden: Staff privileges required");
  }
}

export async function getAuthenticatedStaffUser(): Promise<{ userId: string; role: Role }> {
  const { userId } = await getAuthenticatedUser();
  const role = await getUserRole(userId);
  if (!role || !["owner", "admin", "manager", "staff"].includes(role)) {
    throw new Error("Forbidden: Staff privileges required");
  }
  return { userId, role };
}

/** Verifies the bearer token and returns the authenticated user id (any role). */
export async function getAuthenticatedUser(): Promise<{ userId: string }> {
  let authHeader: string | null = null;
  try {
    const { getRequest } = await import("@tanstack/react-start/server");
    const req = getRequest();
    authHeader = req?.headers?.get?.("authorization") || null;
  } catch {
    // Request context is unavailable (e.g. direct invocation); treat as unauthenticated.
  }

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new Error("Unauthorized: Authentication required");
  }

  const token = authHeader.replace("Bearer ", "");
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data?.user) {
    throw new Error("Unauthorized: Invalid session");
  }

  return { userId: data.user.id };
}
