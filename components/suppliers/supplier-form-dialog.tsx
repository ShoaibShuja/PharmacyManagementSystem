"use client";

import { getValidationMessage } from "@/lib/errors";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  supplierSchema,
  type SupplierFormValues,
} from "@/lib/suppliers/schema";
import type { Supplier } from "@/lib/suppliers/types";

const defaultValues: SupplierFormValues = {
  name: "",
  contact_person: "",
  phone: "",
  email: "",
  address: "",
  notes: "",
  is_active: true,
};

function getValues(supplier?: Supplier | null): SupplierFormValues {
  if (!supplier) return defaultValues;
  return {
    name: supplier.name,
    contact_person: supplier.contact_person ?? "",
    phone: supplier.phone ?? "",
    email: supplier.email ?? "",
    address: supplier.address ?? "",
    notes: supplier.notes ?? "",
    is_active: supplier.is_active,
  };
}

export function SupplierFormDialog({
  open,
  onOpenChange,
  supplier,
  isPending,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  supplier?: Supplier | null;
  isPending: boolean;
  onSubmit: (values: SupplierFormValues) => void;
}) {
  const t = useTranslations();
  const form = useForm<SupplierFormValues>({
    resolver: zodResolver(supplierSchema),
    defaultValues,
  });

  useEffect(() => {
    if (open) form.reset(getValues(supplier));
  }, [form, open, supplier]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{supplier ? t("editSupplier") : t("addSupplier")}</DialogTitle>
          <DialogDescription>
            {t("storeTheContactDetailsStaffNeedWhen")}
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-5"
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("supplierName")} error={form.formState.errors.name?.message}>
              <Input
                autoFocus
                aria-label={t("supplierName")}
                {...form.register("name")}
              />
            </Field>
            <Field
              label={t("contactPerson")}
              error={form.formState.errors.contact_person?.message}
            >
              <Input
                aria-label={t("contactPerson")}
                {...form.register("contact_person")}
              />
            </Field>
            <Field label={t("phone")} error={form.formState.errors.phone?.message}>
              <Input
                aria-label={t("phone")}
                type="tel"
                {...form.register("phone")}
              />
            </Field>
            <Field label={t("email")} error={form.formState.errors.email?.message}>
              <Input
                aria-label={t("email")}
                type="email"
                {...form.register("email")}
              />
            </Field>
            <div className="sm:col-span-2">
              <Field label={t("address")} error={form.formState.errors.address?.message}>
                <Textarea
                  aria-label={t("address")}
                  rows={3}
                  {...form.register("address")}
                />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field
                label={t("notes")}
                error={form.formState.errors.notes?.message}
                hint={t("optionalOrderingInstructionsOrAccountReferences")}
              >
                <Textarea
                  aria-label={t("notes")}
                  rows={4}
                  {...form.register("notes")}
                />
              </Field>
            </div>
            <Field label={t("status")}>
              <Controller
                control={form.control}
                name="is_active"
                render={({ field }) => (
                  <Select
                    value={field.value ? "active" : "inactive"}
                    onValueChange={(value) => field.onChange(value === "active")}
                  >
                    <SelectTrigger aria-label={t("status")}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">{t("active")}</SelectItem>
                      <SelectItem value="inactive">{t("inactive")}</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
          </div>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? <LoaderCircle className="size-4 animate-spin" /> : null}
              {supplier ? t("saveChanges") : t("addSupplier")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  const t = useTranslations();
  return (
    <div className="grid gap-2">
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
