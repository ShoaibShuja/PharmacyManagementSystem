import { z } from "zod";

const optionalText = z.string().trim().max(160);

export const medicineSchema = z.object({
  brand_name: z.string().trim().min(1, "message:brandNameIsRequired").max(120),
  generic_name: optionalText,
  dosage_form: z.string().trim().min(1, "message:dosageFormIsRequired").max(80),
  strength: optionalText,
  category_id: optionalText,
  sku: optionalText,
  barcode: optionalText,
  unit: z.string().trim().min(1, "message:unitIsRequired").max(40),
  default_selling_price: z.number().min(0, "message:sellingPriceCannotBeNegative"),
  default_cost_price: z.number().min(0, "message:costPriceCannotBeNegative"),
  reorder_threshold: z
    .number()
    .int("message:reorderThresholdMustBeAWholeNumber")
    .min(0, "message:reorderThresholdCannotBeNegative"),
  status: z.enum(["active", "inactive"]),
});

export const categorySchema = z.object({
  name: z.string().trim().min(1, "message:categoryNameIsRequired").max(80),
  description: optionalText,
});

export type MedicineFormValues = z.infer<typeof medicineSchema>;
export type CategoryFormValues = z.infer<typeof categorySchema>;
