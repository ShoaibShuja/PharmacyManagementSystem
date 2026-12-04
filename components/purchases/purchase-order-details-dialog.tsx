"use client";

import { useDisplayFormatter } from "@/i18n/use-display-formatter";
import { getValidationMessage } from "@/lib/errors";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CalendarDays,
  LoaderCircle,
  PackageCheck,
  Send,
  Truck,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  purchaseDeliverySchema,
  type PurchaseDeliveryFormValues,
} from "@/lib/purchases/schema";
import type { PurchaseOrderDetail } from "@/lib/purchases/types";
import { cn } from "@/lib/utils";

export function PurchaseOrderDetailsDialog({
  order,
  currencyCode,
  open,
  onOpenChange,
  isPending,
  onStatusChange,
  onReceive,
}: {
  order: PurchaseOrderDetail | null;
  currencyCode: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isPending: boolean;
  onStatusChange: (status: "ordered" | "cancelled") => void;
  onReceive: (values: PurchaseDeliveryFormValues) => void;
}) {
  const f = useDisplayFormatter();
  const t = useTranslations();
  const [deliveryOpen, setDeliveryOpen] = useState(false);
  if (!order) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <div className="flex flex-wrap items-start justify-between gap-3 pe-8">
              <div>
                <DialogTitle>{order.order_number}</DialogTitle>
                <DialogDescription>
                  {t("created")} {f.dateTime(new Date(order.created_at), "dateTime")}
                </DialogDescription>
              </div>
              <StatusBadge status={order.status} />
            </div>
          </DialogHeader>

          <div className="grid gap-3 sm:grid-cols-3">
            <Info
              icon={Truck}
              label={t("supplier")}
              value={order.supplier?.name ?? t("unknownSupplier")}
            />
            <Info
              icon={CalendarDays}
              label={t("expected")}
              value={
                order.expected_date
                  ? f.dateTime(new Date(`${order.expected_date}T00:00:00Z`), "dateOnly")
                  : t("notSet")
              }
            />
            <Info
              icon={PackageCheck}
              label={t("units2")}
              value={t("orderedCount", { count: order.totalUnits })}
            />
          </div>

          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("medicine")}</TableHead>
                  <TableHead>{t("quantity")}</TableHead>
                  <TableHead className="text-end">{t("unitCost")}</TableHead>
                  <TableHead className="text-end">{t("sellingPrice")}</TableHead>
                  <TableHead className="text-end">{t("lineTotal")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {order.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <p className="font-medium">
                        {item.medicine?.brand_name ?? t("unknownMedicine")}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {[item.medicine?.generic_name, item.medicine?.strength]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </TableCell>
                    <TableCell>
                      {f.number(item.received_quantity)}/{f.number(item.ordered_quantity)}{" "}
                      {item.medicine?.unit ?? "units"}
                    </TableCell>
                    <TableCell className="text-end">
                      {currencyCode} {f.number(item.unit_cost, "amount")}
                    </TableCell>
                    <TableCell className="text-end">
                      {currencyCode} {f.number(item.intended_selling_price, "amount")}
                    </TableCell>
                    <TableCell className="text-end font-medium">
                      {currencyCode}{" "}
                      {f.number((item.ordered_quantity * item.unit_cost), "amount")}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="grid gap-4 sm:grid-cols-[1fr_18rem]">
            <div className="rounded-lg border bg-muted/25 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {t("notes")}
              </p>
              <p className="mt-2 whitespace-pre-wrap text-sm">
                {order.notes || t("noNotesWereAdded")}
              </p>
            </div>
            <div className="space-y-2 rounded-lg border p-4 text-sm">
              <Row label={t("subtotal")} value={`${currencyCode} ${f.number(order.subtotal, "amount")}`} />
              <Row label={t("discount")} value={`${currencyCode} ${f.number(order.discount_amount, "amount")}`} />
              <Row label={t("tax")} value={`${currencyCode} ${f.number(order.tax_amount, "amount")}`} />
              <div className="flex justify-between border-t pt-3 text-base font-semibold">
                <span>{t("total")}</span>
                <span>{currencyCode} {f.number(order.total_amount, "amount")}</span>
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2">
            {order.status === "draft" ? (
              <>
                <ConfirmDialog
                  trigger={
                    <Button variant="outline" disabled={isPending}>
                      <XCircle className="size-4" />
                      {t("cancelOrder")}
                    </Button>
                  }
                  title={t("cancelThisPurchaseOrder")}
                  description={t("theDraftWillBeKeptForHistory")}
                  confirmLabel={t("cancelOrder")}
                  destructive
                  onConfirm={() => onStatusChange("cancelled")}
                />
                <ConfirmDialog
                  trigger={<Button disabled={isPending}><Send className="size-4" />{t("markOrdered")}</Button>}
                  title={t("markThisPurchaseOrderAsOrdered")}
                  description={t("confirmThatTheOrderHasBeenSent")}
                  confirmLabel={t("markOrdered")}
                  onConfirm={() => onStatusChange("ordered")}
                />
              </>
            ) : null}
            {order.status === "ordered" ? (
              <>
                <ConfirmDialog
                  trigger={
                    <Button variant="outline" disabled={isPending}>
                      <XCircle className="size-4" />
                      {t("cancelOrder")}
                    </Button>
                  }
                  title={t("cancelThisOrderedPurchase")}
                  description={t("useThisOnlyIfTheSupplierWill")}
                  confirmLabel={t("cancelOrder")}
                  destructive
                  onConfirm={() => onStatusChange("cancelled")}
                />
                <Button
                  disabled={isPending}
                  onClick={() => setDeliveryOpen(true)}
                >
                  <PackageCheck className="size-4" />
                  {t("confirmDelivery")}
                </Button>
              </>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DeliveryDialog
        order={order}
        open={deliveryOpen}
        onOpenChange={setDeliveryOpen}
        isPending={isPending}
        onSubmit={onReceive}
      />
    </>
  );
}

function DeliveryDialog({
  order,
  open,
  onOpenChange,
  isPending,
  onSubmit,
}: {
  order: PurchaseOrderDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isPending: boolean;
  onSubmit: (values: PurchaseDeliveryFormValues) => void;
}) {
  const f = useDisplayFormatter();
  const t = useTranslations();
  const form = useForm<PurchaseDeliveryFormValues>({
    resolver: zodResolver(purchaseDeliverySchema),
    defaultValues: { deliveries: [] },
  });
  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    if (open) {
      form.reset({
        deliveries: order.items.map((item) => ({
          purchase_order_item_id: item.id,
          batch_number: "",
          expiry_date: "",
        })),
      });
    }
  }, [form, open, order.items]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t("confirmDelivery")}</DialogTitle>
          <DialogDescription>
            {t("enterThePhysicalBatchNumberAndExpiry")}
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
        >
          {order.items.map((item, index) => (
            <div
              key={item.id}
              className="grid gap-3 rounded-lg border p-4 sm:grid-cols-[minmax(0,1fr)_12rem_11rem]"
            >
              <div>
                <p className="font-medium">
                  {item.medicine?.brand_name ?? t("unknownMedicine")}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("receiving")} {f.number(item.ordered_quantity)} {item.medicine?.unit ?? "units"}
                </p>
              </div>
              <div className="grid gap-2">
                <Label>{t("batchNumber")}</Label>
                <Input
                  aria-label={t("batchNumberFor", { v0: item.medicine?.brand_name ?? t("itemNumber", { index: index + 1 }) })}
                  {...form.register(`deliveries.${index}.batch_number`)}
                />
                {form.formState.errors.deliveries?.[index]?.batch_number?.message ? (
                  <p className="text-xs text-destructive">
                    {getValidationMessage(t, form.formState.errors.deliveries[index]?.batch_number?.message)}
                  </p>
                ) : null}
              </div>
              <div className="grid gap-2">
                <Label>{t("expiryDate")}</Label>
                <Input
                  aria-label={t("expiryDateFor", { v0: item.medicine?.brand_name ?? t("itemNumber", { index: index + 1 }) })}
                  type="date"
                  min={today}
                  {...form.register(`deliveries.${index}.expiry_date`)}
                />
                {form.formState.errors.deliveries?.[index]?.expiry_date?.message ? (
                  <p className="text-xs text-destructive">
                    {getValidationMessage(t, form.formState.errors.deliveries[index]?.expiry_date?.message)}
                  </p>
                ) : null}
              </div>
            </div>
          ))}
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            {t("deliveryCreatesInventoryBatchesForAllItems")}
          </div>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t("goBack")}
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? <LoaderCircle className="size-4 animate-spin" /> : null}
              {t("addStockAndDeliver")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function StatusBadge({
  status,
}: {
  status: PurchaseOrderDetail["status"];
}) {
  const t = useTranslations();
  const label =
    status === "received"
      ? t("delivered")
      : status === "partially_received"
        ? t("partiallyDelivered")
        : status[0].toUpperCase() + status.slice(1);
  return (
    <Badge
      variant={status === "cancelled" ? "outline" : "secondary"}
      className={cn(
        status === "ordered" && "border-blue-200 bg-blue-50 text-blue-800",
        status === "received" && "border-emerald-200 bg-emerald-50 text-emerald-800",
        status === "draft" && "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-500/30 dark:bg-slate-400/10 dark:text-slate-300",
      )}
    >
      {label}
    </Badge>
  );
}

function Info({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Truck;
  label: string;
  value: string;
}) {
  return (
    <div className="flex gap-3 rounded-lg border p-3">
      <Icon className="mt-0.5 size-4 text-muted-foreground" />
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-0.5 text-sm font-medium">{value}</p>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span>{value}</span>
    </div>
  );
}
