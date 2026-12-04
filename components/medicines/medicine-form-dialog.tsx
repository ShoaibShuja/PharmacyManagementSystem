"use client";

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
import { getUserErrorMessage } from "@/lib/errors";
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
      toast.success("Unit added.");
    },
    onError: (error) => toast.error(getUserErrorMessage(error)),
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
          <DialogTitle>{medicine ? "Edit medicine" : "Add medicine"}</DialogTitle>
          <DialogDescription>
            Save the catalog details and default prices. Stock is received in
            batches through inventory workflows.
          </DialogDescription>
        </DialogHeader>

        <form
          className="grid gap-5"
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Brand name"
              error={form.formState.errors.brand_name?.message}
            >
              <Input
                autoFocus
                aria-label="Brand name"
                placeholder="Example: Panadol"
                {...form.register("brand_name")}
              />
            </FormField>
            <FormField
              label="Generic name"
              error={form.formState.errors.generic_name?.message}
            >
              <Input
                aria-label="Generic name"
                placeholder="Example: Paracetamol"
                {...form.register("generic_name")}
              />
            </FormField>
            <FormField
              label="Dosage form"
              error={form.formState.errors.dosage_form?.message}
            >
              <Input
                aria-label="Dosage form"
                placeholder="Tablet, syrup, cream"
                {...form.register("dosage_form")}
              />
            </FormField>
            <FormField
              label="Strength"
              error={form.formState.errors.strength?.message}
            >
              <Input
                aria-label="Strength"
                placeholder="Example: 500 mg"
                {...form.register("strength")}
              />
            </FormField>
            <FormField label="Category">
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
                      <SelectTrigger aria-label="Category">
                        <SelectValue placeholder="No category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No category</SelectItem>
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
                  aria-label="Add category"
                  title="Add category"
                >
                  <Plus className="size-4" />
                </Button>
              </div>
            </FormField>
            <FormField label="Unit" error={form.formState.errors.unit?.message}>
              <div className="flex min-w-0 gap-2">
                <Controller control={form.control} name="unit" render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger aria-label="Unit" aria-invalid={!!form.formState.errors.unit}>
                      <SelectValue placeholder="Select unit" />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from(new Set([...(unitsQuery.data ?? []), field.value].filter(Boolean))).sort().map((unit) => (
                        <SelectItem key={unit} value={unit}>{unit}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )} />
                <Button type="button" variant="outline" size="icon" className="shrink-0"
                  aria-label="Add unit" title="Add unit"
                  onClick={() => { setUnitName(""); setUnitError(""); setUnitOpen(true); }}>
                  <Plus className="size-4" />
                </Button>
              </div>
              {unitsQuery.isError ? (
                <p className="text-xs text-destructive">Could not load units. <button type="button" className="underline" onClick={() => unitsQuery.refetch()}>Try again</button></p>
              ) : null}
            </FormField>
            <FormField label="SKU" error={form.formState.errors.sku?.message}>
              <Input
                aria-label="SKU"
                placeholder="Optional internal code"
                {...form.register("sku")}
              />
            </FormField>
            <FormField
              label="Barcode"
              error={form.formState.errors.barcode?.message}
            >
              <Input
                aria-label="Barcode"
                placeholder="Optional barcode"
                {...form.register("barcode")}
              />
            </FormField>
            <FormField
              label="Default cost price"
              error={form.formState.errors.default_cost_price?.message}
            >
              <Input
                aria-label="Default cost price"
                type="number"
                min="0"
                step="0.01"
                {...form.register("default_cost_price", { valueAsNumber: true })}
              />
            </FormField>
            <FormField
              label="Default selling price"
              error={form.formState.errors.default_selling_price?.message}
            >
              <Input
                aria-label="Default selling price"
                type="number"
                min="0"
                step="0.01"
                {...form.register("default_selling_price", { valueAsNumber: true })}
              />
            </FormField>
            <FormField
              label="Reorder threshold"
              error={form.formState.errors.reorder_threshold?.message}
              hint="Low-stock warnings appear at or below this quantity."
            >
              <Input
                aria-label="Reorder threshold"
                type="number"
                min="0"
                step="1"
                {...form.register("reorder_threshold", { valueAsNumber: true })}
              />
            </FormField>
            <FormField label="Status">
              <Controller
                control={form.control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger aria-label="Status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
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
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? <LoaderCircle className="size-4 animate-spin" /> : null}
              {medicine ? "Save changes" : "Add medicine"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
    <Dialog open={unitOpen} onOpenChange={setUnitOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add unit</DialogTitle>
          <DialogDescription>Add a unit used to count or sell medicine.</DialogDescription>
        </DialogHeader>
        <form className="grid gap-5" onSubmit={(event) => {
          event.preventDefault();
          const result = medicineSchema.shape.unit.safeParse(unitName);
          if (!result.success) { setUnitError(result.error.issues[0].message); return; }
          if (unitsQuery.data?.some((unit) => unit.toLowerCase() === result.data.toLowerCase())) {
            setUnitError("This unit already exists."); return;
          }
          setUnitError("");
          unitMutation.mutate(result.data);
        }}>
          <div className="grid gap-2">
            <Label htmlFor="unit-name">Unit name</Label>
            <Input id="unit-name" autoFocus maxLength={40} value={unitName} onChange={(event) => setUnitName(event.target.value)} aria-invalid={!!unitError} aria-describedby={unitError ? "unit-error" : undefined} placeholder="Example: vial" />
            {unitError ? <p id="unit-error" className="text-xs text-destructive">{unitError}</p> : null}
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => setUnitOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={unitMutation.isPending}>{unitMutation.isPending ? <LoaderCircle className="size-4 animate-spin" /> : null}Add unit</Button>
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
  return (
    <div className="grid gap-2">
      <Label>{label}</Label>
      {children}
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}
