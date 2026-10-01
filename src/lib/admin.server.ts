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

