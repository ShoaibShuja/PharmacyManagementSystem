"use client";

import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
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
import { getUserErrorMessage, getValidationMessage } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  medicineSchema,
  type MedicineFormValues,
} from "@/lib/medicines/schema";
import type {
  Medicine,
  MedicineCategory,
} from "@/lib/medicines/types";

type MedicineFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  medicine?: Medicine | null;
  categories: MedicineCategory[];
  isPending: boolean;
  onAddCategory: () => void;
  onSubmit: (values: MedicineFormValues) => void;
};

const defaultValues: MedicineFormValues = {
  brand_name: "",
  generic_name: "",
  dosage_form: "Tablet",
  strength: "",
  category_id: "",
  sku: "",
  barcode: "",
  unit: "unit",
  default_selling_price: 0,
  default_cost_price: 0,
  reorder_threshold: 10,
  status: "active",
};

function getMedicineValues(medicine?: Medicine | null): MedicineFormValues {
  if (!medicine) return defaultValues;

  return {
    brand_name: medicine.brand_name,
    generic_name: medicine.generic_name ?? "",
    dosage_form: medicine.dosage_form,
    strength: medicine.strength ?? "",
    category_id: medicine.category_id ?? "",
    sku: medicine.sku ?? "",
    barcode: medicine.barcode ?? "",
    unit: medicine.unit,
    default_selling_price: medicine.default_selling_price,
    default_cost_price: medicine.default_cost_price,
    reorder_threshold: medicine.reorder_threshold,
    status: medicine.status,
  };
}

export function MedicineFormDialog({
  open,
  onOpenChange,
  medicine,
  categories,
  isPending,
  onAddCategory,
  onSubmit,
}: MedicineFormDialogProps) {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [unitOpen, setUnitOpen] = useState(false);
  const [unitName, setUnitName] = useState("");
  const [unitError, setUnitError] = useState("");
  const form = useForm<MedicineFormValues>({
    resolver: zodResolver(medicineSchema),
    defaultValues,
  });

  const unitsQuery = useQuery({
    queryKey: ["medicine-units"],
    enabled: open,
    queryFn: async () => {
      const { data, error } = await createClient().from("medicine_units").select("name").order("name");
      if (error) throw error;
      return data.map((unit) => unit.name);
    },
  });
  const unitMutation = useMutation({
    mutationFn: async (name: string) => {
      const { error } = await createClient().from("medicine_units").insert({ name });
      if (error) throw error;
      return name;
    },
    onSuccess: async (name) => {
      await queryClient.invalidateQueries({ queryKey: ["medicine-units"] });
      form.setValue("unit", name, { shouldValidate: true });
      setUnitOpen(false);
      toast.success(t("unitAdded"));
    },
    onError: (error) => toast.error(getUserErrorMessage(t, error)),
  });

  useEffect(() => {
    if (open) {
      form.reset(getMedicineValues(medicine));
    }
  }, [form, medicine, open]);

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{medicine ? t("editMedicine") : t("addMedicine")}</DialogTitle>
          <DialogDescription>
            {t("saveTheCatalogDetailsAndDefaultPrices")}
          </DialogDescription>
        </DialogHeader>

        <form
          className="grid gap-5"
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label={t("brandName")}
              error={form.formState.errors.brand_name?.message}
            >
              <Input
                autoFocus
                aria-label={t("brandName")}
                placeholder={t("examplePanadol")}
                {...form.register("brand_name")}
              />
            </FormField>
            <FormField
              label={t("genericName")}
              error={form.formState.errors.generic_name?.message}
            >
              <Input
                aria-label={t("genericName")}
                placeholder={t("exampleParacetamol")}
                {...form.register("generic_name")}
              />
            </FormField>
            <FormField
              label={t("dosageForm")}
              error={form.formState.errors.dosage_form?.message}
            >
              <Input
                aria-label={t("dosageForm")}
                placeholder={t("tabletSyrupCream")}
                {...form.register("dosage_form")}
              />
            </FormField>
            <FormField
              label={t("strength")}
              error={form.formState.errors.strength?.message}
            >
              <Input
                aria-label={t("strength")}
                placeholder={t("example500Mg")}
                {...form.register("strength")}
              />
            </FormField>
            <FormField label={t("category")}>
              <div className="flex min-w-0 gap-2">
                <Controller
                  control={form.control}
                  name="category_id"
                  render={({ field }) => (
                    <Select
                      value={field.value || "none"}
                      onValueChange={(value) =>
                        field.onChange(value === "none" ? "" : value)
                      }
                    >
                      <SelectTrigger aria-label={t("category")}>
                        <SelectValue placeholder={t("noCategory")} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">{t("noCategory")}</SelectItem>
                        {categories
                          .filter((category) => category.is_active)
                          .map((category) => (
                            <SelectItem key={category.id} value={category.id}>
                              {category.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="shrink-0"
                  onClick={onAddCategory}
                  aria-label={t("addCategory")}
                  title={t("addCategory")}
                >
                  <Plus className="size-4" />
                </Button>
              </div>
            </FormField>
            <FormField label={t("unit")} error={form.formState.errors.unit?.message}>
              <div className="flex min-w-0 gap-2">
                <Controller control={form.control} name="unit" render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger aria-label={t("unit")} aria-invalid={!!form.formState.errors.unit}>
                      <SelectValue placeholder={t("selectUnit")} />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from(new Set([...(unitsQuery.data ?? []), field.value].filter(Boolean))).sort().map((unit) => (
                        <SelectItem key={unit} value={unit}>{unit}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )} />
                <Button type="button" variant="outline" size="icon" className="shrink-0"
                  aria-label={t("addUnit")} title={t("addUnit")}
                  onClick={() => { setUnitName(""); setUnitError(""); setUnitOpen(true); }}>
                  <Plus className="size-4" />
                </Button>
              </div>
              {unitsQuery.isError ? (
                <p className="text-xs text-destructive">{t("couldNotLoadUnits")} <button type="button" className="underline" onClick={() => unitsQuery.refetch()}>{t("tryAgain")}</button></p>
              ) : null}
            </FormField>
            <FormField label="SKU" error={form.formState.errors.sku?.message}>
              <Input
                aria-label="SKU"
                dir="ltr"
                placeholder={t("optionalInternalCode")}
                {...form.register("sku")}
              />
            </FormField>
            <FormField
              label={t("barcode")}
              error={form.formState.errors.barcode?.message}
            >
              <Input
                aria-label={t("barcode")}
                dir="ltr"
                placeholder={t("optionalBarcode")}
                {...form.register("barcode")}
              />
            </FormField>
            <FormField
              label={t("defaultCostPrice")}
              error={form.formState.errors.default_cost_price?.message}
            >
              <Input
                aria-label={t("defaultCostPrice")}
                type="number"
                min="0"
                step="0.01"
                {...form.register("default_cost_price", { valueAsNumber: true })}
              />
            </FormField>
            <FormField
              label={t("defaultSellingPrice")}
              error={form.formState.errors.default_selling_price?.message}
            >
              <Input
                aria-label={t("defaultSellingPrice")}
                type="number"
                min="0"
                step="0.01"
                {...form.register("default_selling_price", { valueAsNumber: true })}
              />
            </FormField>
            <FormField
              label={t("reorderThreshold")}
              error={form.formState.errors.reorder_threshold?.message}
              hint={t("lowStockWarningsAppearAtOrBelow")}
            >
              <Input
                aria-label={t("reorderThreshold")}
                type="number"
                min="0"
                step="1"
                {...form.register("reorder_threshold", { valueAsNumber: true })}
              />
            </FormField>
            <FormField label={t("status")}>
              <Controller
                control={form.control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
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
            </FormField>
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
              {medicine ? t("saveChanges") : t("addMedicine")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
    <Dialog open={unitOpen} onOpenChange={setUnitOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("addUnit")}</DialogTitle>
          <DialogDescription>{t("addAUnitUsedToCountOr")}</DialogDescription>
        </DialogHeader>
        <form className="grid gap-5" onSubmit={(event) => {
          event.preventDefault();
          const result = medicineSchema.shape.unit.safeParse(unitName);
          if (!result.success) { setUnitError(getValidationMessage(t, result.error.issues[0]?.message)); return; }
          if (unitsQuery.data?.some((unit) => unit.toLowerCase() === result.data.toLowerCase())) {
            setUnitError(t("thisUnitAlreadyExists")); return;
          }
          setUnitError("");
          unitMutation.mutate(result.data);
        }}>
          <div className="grid gap-2">
            <Label htmlFor="unit-name">{t("unitName")}</Label>
            <Input id="unit-name" autoFocus maxLength={40} value={unitName} onChange={(event) => setUnitName(event.target.value)} aria-invalid={!!unitError} aria-describedby={unitError ? "unit-error" : undefined} placeholder={t("exampleVial")} />
            {unitError ? <p id="unit-error" className="text-xs text-destructive">{unitError}</p> : null}
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => setUnitOpen(false)}>{t("cancel")}</Button>
            <Button type="submit" disabled={unitMutation.isPending}>{unitMutation.isPending ? <LoaderCircle className="size-4 animate-spin" /> : null}{t("addUnit")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
    </>
  );
}

function FormField({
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
