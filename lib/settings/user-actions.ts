"use server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { editUserSchema, type EditUserValues } from "@/lib/settings/schema";

export async function editUser(values: EditUserValues): Promise<{ error: string | null }> {
  try {
  const parsed = editUserSchema.safeParse(values);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid account details.");
  const input = parsed.data;
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new Error("Please sign in again.");
  const { data: actor } = await supabase.from("profiles").select("role, is_active").eq("id", user.id).single();
  if (!actor?.is_active || actor.role !== "admin") throw new Error("Only an active Admin can edit staff accounts.");
  if (user.id === input.userId && !input.is_active) throw new Error("You cannot deactivate your own account.");
  const { data: target, error: targetError } = await supabase.from("profiles").select("email").eq("id", input.userId).single();
  if (targetError || !target) throw new Error("User profile not found.");
  if (target.email !== input.email || input.password) {
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!key || !url) throw new Error("A server service-role key is required to change email or password.");
    const admin = createAdminClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { error } = await admin.auth.admin.updateUserById(input.userId, {
      ...(target.email !== input.email ? { email: input.email, email_confirm: true } : {}),
      ...(input.password ? { password: input.password } : {}),
    });
    if (error) throw new Error(error.message);
  }
  const { error } = await supabase.rpc("update_staff_profile", {
    requested_user_id: input.userId, requested_name: input.full_name, requested_active: input.is_active,
  });
  if (error) throw new Error('Account details could not be fully saved. Email or password changes may already have been applied. ' + error.message);
  return { error: null };
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Account could not be saved.' };
  }
}
