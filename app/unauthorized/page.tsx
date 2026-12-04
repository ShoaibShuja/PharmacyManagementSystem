import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import Link from "next/link";
import { ShieldX } from "lucide-react";
import { logoutAction } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("accessDenied") };
}

const messages: Record<string, string> = {
  inactive:
    "yourStaffAccountIsInactiveAskThe",
  profile:
    "yourSignInAccountDoesNotHave",
  role: "yourRoleDoesNotAllowAccessTo",
};

export default async function UnauthorizedPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const t = await getTranslations();
  const { reason } = await searchParams;
  const message =
    t(reason && Object.hasOwn(messages, reason) ? messages[reason] : "youDoNotHavePermissionToAccess");

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-lg">
        <CardContent className="p-8 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <ShieldX className="size-6" />
          </div>
          <h1 className="mt-5 text-xl font-semibold">{t("accessDenied2")}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{message}</p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            {reason === "role" ? (
              <Button asChild>
                <Link href="/dashboard">{t("returnToDashboard")}</Link>
              </Button>
            ) : null}
            <form action={logoutAction}>
              <Button type="submit" variant="outline" className="w-full">
                {t("signOut")}
              </Button>
            </form>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
