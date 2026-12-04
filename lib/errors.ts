type ErrorWithCode = {
  code?: unknown;
  message?: unknown;
};

type Translate = (key: string) => string;

const knownMessages = new Map([
  ["Insufficient saleable stock for one or more medicines.", "insufficientStock"],
  ["A selected medicine is inactive or unavailable.", "medicineUnavailable"],
  ["Select an active supplier.", "selectActiveSupplier"],
  ["Purchase order not found.", "orderNotFound"],
  ["This purchase order status change is not allowed.", "invalidOrderTransition"],
  ["Only an ordered purchase order can be delivered.", "onlyOrderedCanReceive"],
  ["A batch number already exists for one of these medicines.", "duplicateBatch"],
  ["Discount cannot be greater than the subtotal.", "discountCannotBeGreaterThanTheSubtotal"],
  ["User profile not found.", "userProfileNotFound"],
  ["You cannot change your own role.", "youCannotChangeYourOwnRole"],
]);

export function getValidationMessage(t: Translate, message: string | undefined) {
  return t(message?.startsWith("message:") ? message.slice(8) : "enterValidValue");
}

export function getUserErrorMessage(
  t: Translate,
  error: unknown,
  fallback = t("theActionCouldNotBeCompleted"),
) {
  const details =
    typeof error === "object" && error !== null
      ? (error as ErrorWithCode)
      : null;
  const code = typeof details?.code === "string" ? details.code : "";
  const message =
    error instanceof Error
      ? error.message
      : typeof details?.message === "string"
        ? details.message
        : "";
  const normalized = message.toLowerCase();

  if (code === "23505" || normalized.includes("duplicate key")) {
    return t("aRecordWithTheSameUniqueValue");
  }

  if (
    code === "42501" ||
    normalized.includes("row-level security") ||
    normalized.includes("permission denied")
  ) {
    return t("yourRoleDoesNotAllowThisAction");
  }

  if (
    normalized.includes("failed to fetch") ||
    normalized.includes("network") ||
    normalized.includes("load failed") ||
    normalized.includes("fetch failed") ||
    normalized.includes("timeout")
  ) {
    return t("theServerCouldNotBeReachedCheck");
  }

  const key = knownMessages.get(message);
  if (key) return t(key);
  return message.startsWith("message:") ? getValidationMessage(t, message) : fallback;
}
