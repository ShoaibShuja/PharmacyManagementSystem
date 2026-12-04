"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

const inputClass = "h-10 w-full rounded-md border bg-background px-3 font-normal outline-none focus:ring-2 focus:ring-ring disabled:opacity-60";

export function RecoveryForm({ reset = false }: { reset?: boolean }) {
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
          setError(password.length < 8 ? "Password must be at least 8 characters." : "Passwords do not match.");
          return;
        }
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) {
          setError("Could not update your password. The link may have expired; request a new one.");
          return;
        }
        await supabase.auth.signOut();
        setMessage("Your password has been updated. You can now sign in.");
      } else {
        const { error: requestError } = await supabase.auth.resetPasswordForEmail(
          String(data.get("email") ?? "").trim(),
          { redirectTo: window.location.origin + "/auth/callback" },
        );
        if (requestError) {
          setError("Could not send the recovery email. Please wait a moment and try again.");
          return;
        }
        setMessage("If an account exists for that email, a recovery link has been sent. Open it in this browser.");
      }
    } catch {
      setError("Something went wrong. Check your connection and try again.");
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
            <label className="block space-y-2 text-sm font-medium">New password<input className={inputClass} name="password" type="password" autoComplete="new-password" minLength={8} required disabled={pending} /></label>
            <label className="block space-y-2 text-sm font-medium">Confirm password<input className={inputClass} name="confirmation" type="password" autoComplete="new-password" minLength={8} required disabled={pending} /></label>
          </> : <label className="block space-y-2 text-sm font-medium">Email address<input className={inputClass} name="email" type="email" autoComplete="email" required disabled={pending} /></label>}
          <Button className="w-full" type="submit" disabled={pending}>{pending ? "Please wait..." : reset ? "Update password" : "Send recovery link"}</Button>
        </form>
      )}
      <p className="text-center text-sm"><Link href="/login" className="text-primary underline-offset-4 hover:underline">Back to sign in</Link></p>
    </div>
  );
}
