"use client";

import { useDisplayFormatter } from "@/i18n/use-display-formatter";
import { getValidationMessage } from "@/lib/errors";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, Plus, Trash2 } from "lucide-react";
import { useEffect } from "react";
import {
  Controller,
  useFieldArray,
  useForm,
  useWatch,
} from "react-hook-form";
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
  purchaseOrderSchema,
  type PurchaseOrderFormValues,
} from "@/lib/purchases/schema";
import type {
  PurchaseMedicine,
  PurchaseSupplier,
} from "@/lib/purchases/types";

const emptyItem = {
  medicine_id: "",
  ordered_quantity: 1,
  unit_cost: 0,
  intended_selling_price: 0,
};

const defaultValues: PurchaseOrderFormValues = {
  supplier_id: "",
  expected_date: "",
  notes: "",
  items: [{ ...emptyItem }],
};

export function PurchaseOrderFormDialog({
  open,
  onOpenChange,
  suppliers,
  medicines,
  currencyCode,
  isPending,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  suppliers: PurchaseSupplier[];
  medicines: PurchaseMedicine[];
  currencyCode: string;
  isPending: boolean;
  onSubmit: (values: PurchaseOrderFormValues) => void;
}) {
  const f = useDisplayFormatter();
  const t = useTranslations();
  const form = useForm<PurchaseOrderFormValues>({
    resolver: zodResolver(purchaseOrderSchema),
    defaultValues,
  });
  const items = useFieldArray({ control: form.control, name: "items" });

  useEffect(() => {
    if (open) form.reset(defaultValues);
  }, [form, open]);

  const watchedItems = useWatch({
    control: form.control,
    name: "items",
  });
  const subtotal = watchedItems.reduce((total, item) => {
    const quantity = Number.isFinite(item.ordered_quantity)
      ? item.ordered_quantity
      : 0;
    const cost = Number.isFinite(item.unit_cost) ? item.unit_cost : 0;
    return total + quantity * cost;
  }, 0);

  function selectMedicine(index: number, medicineId: string) {
    const medicine = medicines.find((item) => item.id === medicineId);
    form.setValue(`items.${index}.medicine_id`, medicineId, {
      shouldValidate: true,
    });
    if (medicine) {
      form.setValue(`items.${index}.unit_cost`, medicine.default_cost_price);
      form.setValue(
        `items.${index}.intended_selling_price`,
        medicine.default_selling_price,
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>{t("createPurchaseOrder")}</DialogTitle>
          <DialogDescription>
            {t("addTheMedicinesAndExpectedPricesFor")}
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-5"
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label={t("supplier")}
              error={form.formState.errors.supplier_id?.message}
            >
              <Controller
                control={form.control}
                name="supplier_id"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger aria-label={t("supplier")}>
                      <SelectValue placeholder={t("selectSupplier")} />
                    </SelectTrigger>
                    <SelectContent>
                      {suppliers
                        .filter((supplier) => supplier.is_active)
                        .map((supplier) => (
                          <SelectItem key={supplier.id} value={supplier.id}>
                            {supplier.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
            <Field label={t("expectedDate")}>
              <Input
                aria-label={t("expectedDate")}
                type="date"
                {...form.register("expected_date")}
              />
            </Field>
          </div>

          <div className="rounded-xl border">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <div>
                <h3 className="font-semibold">{t("medicines")}</h3>
                <p className="text-xs text-muted-foreground">
                  {t("costAndSellingPricesAreSavedOn")}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => items.append({ ...emptyItem })}
              >
                <Plus className="size-4" />
                {t("addItem")}
              </Button>
            </div>
            <div className="space-y-4 p-4">
              {items.fields.map((field, index) => (
                <div
                  key={field.id}
                  className="grid gap-3 rounded-lg bg-muted/35 p-3 lg:grid-cols-[minmax(13rem,1fr)_8rem_10rem_10rem_auto]"
                >
                  <Field
                    label={t("medicine")}
                    error={
                      form.formState.errors.items?.[index]?.medicine_id?.message
                    }
                  >
                    <Select
                      value={watchedItems[index]?.medicine_id}
                      onValueChange={(value) => selectMedicine(index, value)}
                    >
                      <SelectTrigger aria-label={t("medicine2", { v0: index + 1 })}>
                        <SelectValue placeholder={t("selectMedicine")} />
                      </SelectTrigger>
                      <SelectContent>
                        {medicines
                          .filter((medicine) => medicine.status === "active")
                          .map((medicine) => (
                            <SelectItem key={medicine.id} value={medicine.id}>
                              {medicine.brand_name}
                              {medicine.strength ? ` ${medicine.strength}` : ""}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field
                    label={t("quantity")}
                    error={
                      form.formState.errors.items?.[index]?.ordered_quantity
                        ?.message
                    }
                  >
                    <Input
                      aria-label={t("quantityForItem", { v0: index + 1 })}
                      type="number"
                      min="1"
                      step="1"
                      {...form.register(`items.${index}.ordered_quantity`, {
                        valueAsNumber: true,
                      })}
                    />
                  </Field>
                  <Field
                    label={t("cost", { v0: currencyCode })}
                    error={
                      form.formState.errors.items?.[index]?.unit_cost?.message
                    }
                  >
                    <Input
                      aria-label={t("costForItem", { v0: index + 1 })}
                      type="number"
                      min="0"
                      step="0.01"
                      {...form.register(`items.${index}.unit_cost`, {
                        valueAsNumber: true,
                      })}
                    />
                  </Field>
                  <Field
                    label={t("selling", { v0: currencyCode })}
                    error={
                      form.formState.errors.items?.[index]
                        ?.intended_selling_price?.message
                    }
                  >
                    <Input
                      aria-label={t("sellingPriceForItem", { v0: index + 1 })}
                      type="number"
                      min="0"
                      step="0.01"
                      {...form.register(
                        `items.${index}.intended_selling_price`,
                        { valueAsNumber: true },
                      )}
                    />
                  </Field>
                  <div className="flex items-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={t("removePurchaseItem", { v0: index + 1 })}
                      title={t("removeItem")}
                      disabled={items.fields.length === 1}
                      onClick={() => items.remove(index)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              ))}
              {form.formState.errors.items?.root?.message ? (
                <p className="text-xs text-destructive">
                  {getValidationMessage(t, form.formState.errors.items.root.message)}
                </p>
              ) : null}
              {typeof form.formState.errors.items?.message === "string" ? (
                <p className="text-xs text-destructive">
                  {getValidationMessage(t, form.formState.errors.items.message)}
                </p>
              ) : null}
            </div>
          </div>

          <Field label={t("notes")} error={form.formState.errors.notes?.message}>
            <Textarea
              aria-label={t("notes")}
              rows={3}
              placeholder={t("optionalDeliveryOrOrderingNotes")}
              {...form.register("notes")}
            />
          </Field>

          <div className="flex items-center justify-between rounded-lg bg-primary/5 px-4 py-3">
            <span className="text-sm text-muted-foreground">{t("orderSubtotal")}</span>
            <span className="text-lg font-semibold">
              {currencyCode} {f.number(subtotal, "amount")}
            </span>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t("cancel")}
            </Button>
            <Button
              type="submit"
              disabled={
                isPending ||
                suppliers.every((supplier) => !supplier.is_active) ||
                medicines.every((medicine) => medicine.status !== "active")
              }
            >
              {isPending ? <LoaderCircle className="size-4 animate-spin" /> : null}
              {t("createDraft")}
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
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  const t = useTranslations();
  return (
    <div className="grid gap-2">
      <Label>{label}</Label>
      {children}
      {error ? <p className="text-xs text-destructive">{getValidationMessage(t, error)}</p> : null}
    </div>
  );
}
