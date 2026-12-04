import type { Database } from "@/lib/supabase/database.types";

export const purchaseStatusKey = {
  draft: "draft",
  ordered: "ordered",
  partially_received: "partiallyDelivered",
  received: "delivered",
  cancelled: "cancelled",
} satisfies Record<Database["public"]["Enums"]["purchase_order_status"], string>;
