import { RecoveryForm } from "@/components/auth/recovery-form";
import { BrandMark } from "@/components/layout/brand-mark";
import { Card, CardContent } from "@/components/ui/card";

export default async function Page({ searchParams }: { searchParams: Promise<{ expired?: string }> }) {
  const { expired } = await searchParams;
  return <main className="flex min-h-screen items-center justify-center p-4"><Card className="w-full max-w-md"><CardContent className="p-6 sm:p-8">
    <div className="flex items-center gap-3"><BrandMark className="size-12" priority /><div><h1 className="text-xl font-semibold">Forgot password</h1><p className="text-sm text-muted-foreground">Enter your email address to receive a recovery link.</p></div></div>
    {expired && <p role="alert" className="mt-6 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">This recovery link is invalid or expired. Request a new link below and open it in the same browser.</p>}
    <RecoveryForm />
  </CardContent></Card></main>;
}
