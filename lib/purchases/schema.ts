import { z } from "zod";

function todayDateValue() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export const purchaseOrderItemSchema = z.object({
  medicine_id: z.string().min(1, "message:selectAMedicine"),
  ordered_quantity: z
    .number()
    .int("message:quantityMustBeAWholeNumber")
    .min(1, "message:quantityMustBeAtLeast1"),
  unit_cost: z.number().min(0, "message:costPriceCannotBeNegative"),
  intended_selling_price: z
    .number()
    .min(0, "message:sellingPriceCannotBeNegative"),
});

export const purchaseOrderSchema = z.object({
  supplier_id: z.string().min(1, "message:selectASupplier"),
  expected_date: z
    .string()
    .refine(
      (value) => value.length === 0 || value >= todayDateValue(),
      "message:expectedDateCannotBeInThePast",
    ),
  notes: z.string().trim().max(1000),
  items: z
    .array(purchaseOrderItemSchema)
    .min(1, "message:addAtLeastOneMedicine")
    .refine(
      (items) => new Set(items.map((item) => item.medicine_id)).size === items.length,
      "message:eachMedicineCanAppearOnlyOnce",
    ),
});

export const purchaseDeliverySchema = z.object({
  deliveries: z
    .array(
      z.object({
        purchase_order_item_id: z.string().uuid(),
        batch_number: z
          .string()
          .trim()
          .min(1, "message:batchNumberIsRequired")
          .max(120),
        expiry_date: z
          .string()
          .min(1, "message:expiryDateIsRequired")
          .refine(
            (value) => value >= todayDateValue(),
            "message:expiryDateCannotBeInThePast",
          ),
      }),
    )
    .min(1, "message:deliveryDetailsAreRequired"),
});

export type PurchaseOrderFormValues = z.infer<typeof purchaseOrderSchema>;
export type PurchaseDeliveryFormValues = z.infer<
  typeof purchaseDeliverySchema
>;
