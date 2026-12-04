"use client";

import { getValidationMessage } from "@/lib/errors";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, LoaderCircle, LockKeyhole } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  pharmacySettingsSchema,
  type PharmacySettingsFormValues,
} from "@/lib/settings/schema";
import type { PharmacySettings } from "@/lib/settings/types";

function getValues(settings: PharmacySettings): PharmacySettingsFormValues {
  return {
    pharmacy_name: settings.pharmacy_name,
    address: settings.address ?? "",
    phone: settings.phone ?? "",
    currency_code: settings.currency_code,
    receipt_footer: settings.receipt_footer ?? "",
    expiry_alert_days: settings.expiry_alert_days,
  };
}

export function PharmacySettingsForm({
  settings,
  canEdit,
  isPending,
  onSubmit,
}: {
  settings: PharmacySettings;
  canEdit: boolean;
  isPending: boolean;
  onSubmit: (values: PharmacySettingsFormValues) => void;
}) {
  const t = useTranslations();
  const form = useForm<PharmacySettingsFormValues>({
    resolver: zodResolver(pharmacySettingsSchema),
    defaultValues: getValues(settings),
  });

  useEffect(() => {
    form.reset(getValues(settings));
  }, [form, settings]);

  return (
    <Card>
      <div className="flex items-start justify-between gap-4 border-b px-5 py-4">
        <div className="flex gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <Building2 className="size-5" />
          </div>
          <div>
            <h2 className="font-semibold">{t("pharmacyProfile")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("theseDetailsAppearOnReceiptsReportsAnd")}
            </p>
          </div>
        </div>
        {!canEdit ? (
          <div className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
            <LockKeyhole className="size-3.5" />
            {t("viewOnly")}
          </div>
        ) : null}
      </div>
      <CardContent>
        <form
          className="grid gap-5"
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label={t("pharmacyName")}
              error={form.formState.errors.pharmacy_name?.message}
              className="sm:col-span-2"
            >
              <Input
                aria-label={t("pharmacyName")}
                disabled={!canEdit}
                {...form.register("pharmacy_name")}
              />
            </Field>
            <Field
              label={t("phone")}
              error={form.formState.errors.phone?.message}
            >
              <Input
                aria-label={t("phone")}
                type="tel"
                disabled={!canEdit}
                placeholder={t("optional")}
                {...form.register("phone")}
              />
            </Field>
            <Field
              label={t("currencyCode")}
              error={form.formState.errors.currency_code?.message}
              hint={t("useA3LetterCodeSuchAs")}
            >
              <Input
                aria-label={t("currencyCode")}
                disabled={!canEdit}
                maxLength={3}
                className="uppercase"
                {...form.register("currency_code")}
              />
            </Field>
            <Field
              label={t("address")}
              error={form.formState.errors.address?.message}
              className="sm:col-span-2"
            >
              <Textarea
                aria-label={t("address")}
                disabled={!canEdit}
                rows={3}
                placeholder={t("optionalPharmacyAddress")}
                {...form.register("address")}
              />
            </Field>
            <Field
              label={t("defaultExpiryWarning")}
              error={form.formState.errors.expiry_alert_days?.message}
              hint={t("dashboardAlertsUseThisNumberOfDays")}
            >
              <Input
                aria-label={t("defaultExpiryWarning")}
                type="number"
                min="0"
                max="365"
                step="1"
                disabled={!canEdit}
                {...form.register("expiry_alert_days", {
                  valueAsNumber: true,
                })}
              />
            </Field>
            <Field
              label={t("receiptFooterNote")}
              error={form.formState.errors.receipt_footer?.message}
              hint={t("exampleThankYouForChoosingOurPharmacy")}
              className="sm:col-span-2"
            >
              <Textarea
                aria-label={t("receiptFooterNote")}
                disabled={!canEdit}
                rows={3}
                placeholder={t("optionalNotePrintedAtTheBottomOf")}
                {...form.register("receipt_footer")}
              />
            </Field>
          </div>
          {canEdit ? (
            <div className="flex justify-end border-t pt-5">
              <Button
                type="submit"
                disabled={isPending || !form.formState.isDirty}
              >
                {isPending ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : null}
                {isPending ? t("saving") : t("savePharmacySettings")}
              </Button>
            </div>
          ) : (
            <p className="rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground">
              {t("pharmacistsCanReviewTheseDetailsOnlyAn")}
            </p>
          )}
        </form>
      </CardContent>
    </Card>
  );
}

function Field({
  label,
  error,
  hint,
  className,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const t = useTranslations();
  return (
    <div className={`grid gap-2 ${className ?? ""}`}>
      <Label>{label}</Label>
      {children}
      {error ? (
        <p className="text-xs text-destructive">{getValidationMessage(t, error)}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}
