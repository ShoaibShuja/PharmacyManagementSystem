import { z } from "zod";

export const pharmacySettingsSchema = z.object({
  pharmacy_name: z
    .string()
    .trim()
    .min(1, "message:pharmacyNameIsRequired")
    .max(120),
  address: z.string().trim().max(300),
  phone: z.string().trim().max(40),
  currency_code: z
    .string()
    .trim()
    .length(3, "message:useA3LetterCurrencyCode")
    .regex(/^[A-Za-z]{3}$/, "message:useLettersOnly")
    .transform((value) => value.toUpperCase()),
  receipt_footer: z.string().trim().max(300),
  expiry_alert_days: z
    .number()
    .int("message:expiryWarningDaysMustBeAWhole")
    .min(0, "message:expiryWarningDaysCannotBeNegative")
    .max(365, "message:expiryWarningDaysCannotExceed365"),
});

export const userRoleSchema = z.object({
  userId: z.string().uuid(),
  role: z.enum(["admin", "pharmacist", "cashier"]),
});

export type PharmacySettingsFormValues = z.infer<
  typeof pharmacySettingsSchema
>;

export const editUserSchema = z.object({
  userId: z.string().uuid(),
  full_name: z.string().trim().min(1, "message:nameIsRequired").max(120),
  email: z.string().trim().email("message:enterAValidEmailAddress").max(254),
  password: z.string().refine((value) => !value || value.length >= 8, "message:passwordMustBeAtLeast8Characters"),
  is_active: z.boolean(),
});
export type EditUserValues = z.infer<typeof editUserSchema>;

export const createUserSchema = editUserSchema.pick({ full_name: true, email: true }).extend({
  password: z.string().min(8, "message:passwordMustBeAtLeast8Characters"),
  role: userRoleSchema.shape.role,
});
export type CreateUserValues = z.infer<typeof createUserSchema>;
