import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { BrandMark } from "@/components/layout/brand-mark";
import { Card, CardContent } from "@/components/ui/card";
import { getRoleLandingPath } from "@/lib/auth/landing";
import { getCurrentAuthContext } from "@/lib/auth/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("signIn") };
}

export default async function LoginPage() {
  const t = await getTranslations();
  const context = await getCurrentAuthContext();

  if (context?.profile.is_active) {
    redirect(getRoleLandingPath(context.profile.role));
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardContent className="p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <BrandMark className="size-12" priority />
            <div>
              <h1 className="text-xl font-semibold">Darman</h1>
              <p className="text-sm text-muted-foreground">
                {t("signInToYourPharmacyWorkspace")}
              </p>
            </div>
          </div>
          <LoginForm />
          <p className="mt-5 text-center text-xs text-muted-foreground">
            {t("staffAccountsAreCreatedByThePharmacy")}
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
