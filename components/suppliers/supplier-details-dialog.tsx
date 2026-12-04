"use client";

import { useDisplayFormatter } from "@/i18n/use-display-formatter";
import { useTranslations } from "next-intl";
import { purchaseStatusKey } from "@/i18n/labels";
import { Building2, Mail, MapPin, Phone, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { SupplierListItem } from "@/lib/suppliers/types";

export function SupplierDetailsDialog({
  supplier,
  currencyCode,
  open,
  onOpenChange,
}: {
  supplier: SupplierListItem | null;
  currencyCode: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const f = useDisplayFormatter();
  const t = useTranslations();
  if (!supplier) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary">
              <Building2 className="size-5" />
            </div>
            <div>
              <DialogTitle>{supplier.name}</DialogTitle>
              <DialogDescription>
                {t("supplierContactDetailsAndPurchaseHistory")}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="grid gap-3 sm:grid-cols-2">
          <Contact icon={UserRound} label={t("contact")} value={supplier.contact_person} />
          <Contact icon={Phone} label={t("phone")} value={supplier.phone} />
          <Contact icon={Mail} label={t("email")} value={supplier.email} />
          <Contact icon={MapPin} label={t("address")} value={supplier.address} />
        </div>

        {supplier.notes ? (
          <div className="rounded-lg border bg-muted/30 p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {t("notes")}
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm">{supplier.notes}</p>
          </div>
        ) : null}

        <div>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold">{t("purchaseHistory")}</h3>
            <Badge variant="secondary">{t("orderCount", { count: supplier.purchaseCount })}</Badge>
          </div>
          {supplier.purchases.length === 0 ? (
            <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              {t("noPurchaseOrdersHaveBeenCreatedFor")}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("order")}</TableHead>
                    <TableHead>{t("date")}</TableHead>
                    <TableHead>{t("status")}</TableHead>
                    <TableHead className="text-end">{t("total")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {supplier.purchases.map((purchase) => (
                    <TableRow key={purchase.id}>
                      <TableCell className="font-medium">
                        {purchase.order_number}
                      </TableCell>
                      <TableCell>
                        {f.dateTime(new Date(purchase.created_at), "date")}
                      </TableCell>
                      <TableCell className="capitalize">
                        {t(purchaseStatusKey[purchase.status])}
                      </TableCell>
                      <TableCell className="text-end font-medium">
                        {currencyCode} {f.number(purchase.total_amount, "amount")}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Contact({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Phone;
  label: string;
  value: string | null;
}) {
  const t = useTranslations();
  return (
    <div className="flex gap-3 rounded-lg border p-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-0.5 break-words text-sm font-medium">
          {value || t("notProvided")}
        </p>
      </div>
    </div>
  );
}
