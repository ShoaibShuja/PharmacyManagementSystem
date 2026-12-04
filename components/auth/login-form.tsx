"use client";

import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";
import Link from "next/link";
import { CircleAlert, Eye, EyeOff, LoaderCircle } from "lucide-react";
import {
  loginAction,
  type LoginState,
} from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";

const initialState: LoginState = { error: null };

export function LoginForm() {
  const t = useTranslations();
  const [showPassword, setShowPassword] = useState(false);
  const [state, formAction, isPending] = useActionState(
    loginAction,
    initialState,
  );

  return (
    <form action={formAction} className="mt-8 space-y-5">
      {state.error ? (
        <div
          role="alert"
          className="flex gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{state.error}</p>
        </div>
      ) : null}
      <label className="block space-y-2 text-sm font-medium">
        {t("emailAddress")}
        <input
          type="email"
          dir="ltr"
          name="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
          disabled={isPending}
          className="h-10 w-full rounded-md border bg-background px-3 font-normal outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
        />
      </label>
      <div className="space-y-2 text-sm font-medium">
        <label htmlFor="login-password">{t("password")}</label>
        <div className="relative">
          <input
            id="login-password"
            type={showPassword ? "text" : "password"}
            dir="ltr"
            name="password"
            autoComplete="current-password"
            required
            disabled={isPending}
            className="h-10 w-full rounded-md border bg-background ps-3 pe-12 font-normal outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
          />
          <button
            type="button"
            aria-label={showPassword ? t("hidePassword") : t("showPassword")}
            aria-pressed={showPassword}
            onClick={() => setShowPassword((visible) => !visible)}
            disabled={isPending}
            className="absolute inset-y-0 end-0 flex w-10 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          >
            {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
          </button>
        </div>
      </div>
      <div className="text-end text-sm"><Link href="/forgot-password" className="text-primary underline-offset-4 hover:underline">{t("forgotPassword2")}</Link></div>
      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? (
          <>
            <LoaderCircle className="size-4 animate-spin" />
            {t("signingIn")}
          </>
        ) : (
          t("signIn2")
        )}
      </Button>
    </form>
  );
}
