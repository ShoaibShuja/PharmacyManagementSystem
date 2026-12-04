"use server";

import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { getRoleLandingPath } from "@/lib/auth/landing";
import { createClient } from "@/lib/supabase/server";

export type LoginState = {
  error: string | null;
};

function getFriendlyAuthError(t: (key: string) => string, message: string) {
  const normalized = message.toLowerCase();

  if (normalized.includes("invalid login credentials")) {
    return t("theEmailAddressOrPasswordIsIncorrect");
  }

  if (normalized.includes("email not confirmed")) {
    return t("yourEmailAddressHasNotBeenConfirmed");
  }

  if (normalized.includes("too many requests")) {
    return t("tooManySignInAttemptsWaitA");
  }

  return t("signInCouldNotBeCompletedCheck");
}

export async function loginAction(
  _previousState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const t = await getTranslations();
  const email = formData.get("email");
  const password = formData.get("password");

  if (typeof email !== "string" || !email.trim()) {
    return { error: t("enterYourEmailAddress") };
  }

  if (typeof password !== "string" || !password) {
    return { error: t("enterYourPassword") };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    return { error: getFriendlyAuthError(t, error.message) };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .single();

  redirect(profile ? getRoleLandingPath(profile.role) : "/dashboard");
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
