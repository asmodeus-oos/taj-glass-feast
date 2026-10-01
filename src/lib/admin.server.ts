import { supabaseAdmin } from "@/integrations/supabase/client.server";

export type Role = "admin" | "staff" | "customer";

export async function getUserRole(userId: string): Promise<Role | null> {
  if (!userId) return null;
  const { data, error } = await supabaseAdmin
    .from("user_roles" as any)
    .select("role")
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data) return null;
  return (data as any).role as Role;
}

export async function requireAdmin(userId: string): Promise<boolean> {
  const role = await getUserRole(userId);
  if (role !== "admin") {
    throw new Error("Forbidden: Admin privileges required");
  }
  return true;
}

export async function requireStaffOrAdmin(userId: string): Promise<boolean> {
  const role = await getUserRole(userId);
  if (role !== "admin" && role !== "staff") {
    throw new Error("Forbidden: Staff or admin privileges required");
  }
  return true;
}
