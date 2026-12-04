"use client";

import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

const inputClass = "h-10 w-full rounded-md border bg-background px-3 font-normal outline-none focus:ring-2 focus:ring-ring disabled:opacity-60";

export function RecoveryForm({ reset = false }: { reset?: boolean }) {
  const t = useTranslations();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError("");
    setPending(true);
    try {
      const supabase = createClient();
      if (reset) {
        const password = String(data.get("password") ?? "");
        if (password.length < 8 || password !== data.get("confirmation")) {
          setError(password.length < 8 ? t("passwordMustBeAtLeast8Characters") : t("passwordsDoNotMatch"));
          return;
        }
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) {
          setError(t("couldNotUpdateYourPasswordTheLink"));
          return;
        }
        await supabase.auth.signOut();
        setMessage(t("yourPasswordHasBeenUpdatedYouCan"));
      } else {
        const { error: requestError } = await supabase.auth.resetPasswordForEmail(
          String(data.get("email") ?? "").trim(),
          { redirectTo: window.location.origin + "/auth/callback" },
        );
        if (requestError) {
          setError(t("couldNotSendTheRecoveryEmailPlease"));
          return;
        }
        setMessage(t("ifAnAccountExistsForThatEmail"));
      }
    } catch {
      setError(t("somethingWentWrongCheckYourConnectionAnd"));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mt-8 space-y-5">
      {message ? <p role="status" className="rounded-lg border p-3 text-sm">{message}</p> : (
        <form onSubmit={submit} className="space-y-5">
          {error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
          {reset ? <>
            <label className="block space-y-2 text-sm font-medium">{t("newPassword")}<input className={inputClass} name="password" type="password" autoComplete="new-password" minLength={8} required disabled={pending} /></label>
            <label className="block space-y-2 text-sm font-medium">{t("confirmPassword")}<input className={inputClass} name="confirmation" type="password" autoComplete="new-password" minLength={8} required disabled={pending} /></label>
          </> : <label className="block space-y-2 text-sm font-medium">{t("emailAddress")}<input className={inputClass} name="email" type="email" autoComplete="email" required disabled={pending} /></label>}
          <Button className="w-full" type="submit" disabled={pending}>{pending ? t("pleaseWait") : reset ? t("updatePassword") : t("sendRecoveryLink")}</Button>
        </form>
      )}
      <p className="text-center text-sm"><Link href="/login" className="text-primary underline-offset-4 hover:underline">{t("backToSignIn")}</Link></p>
    </div>
  );
}
