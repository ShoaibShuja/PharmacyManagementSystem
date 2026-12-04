"use client";

import { useDisplayFormatter } from "@/i18n/use-display-formatter";
import { useTranslations } from "next-intl";
import { CalendarClock, Package, Tag } from "lucide-react";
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
import type { MedicineCatalogItem } from "@/lib/medicines/types";

type MedicineDetailsDialogProps = {
  medicine: MedicineCatalogItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currencyCode: string;
};

export function MedicineDetailsDialog({
  medicine,
  open,
  onOpenChange,
  currencyCode,
}: MedicineDetailsDialogProps) {
  const f = useDisplayFormatter();
  const t = useTranslations();
  if (!medicine) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2 pe-8">
            <DialogTitle>{medicine.brand_name}</DialogTitle>
            <Badge variant={medicine.status === "active" ? "default" : "secondary"}>
              {t(medicine.status)}
            </Badge>
          </div>
          <DialogDescription>
            {[medicine.generic_name, medicine.strength, medicine.dosage_form]
              .filter(Boolean)
              .join(" · ")}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 sm:grid-cols-3">
          <DetailStat
            icon={Package}
            label={t("saleableStock")}
            value={`${medicine.saleableStock} ${medicine.unit}`}
          />
          <DetailStat
            icon={Tag}
            label={t("defaultPrice")}
            value={`${currencyCode} ${f.number(medicine.default_selling_price, "amount")}`}
          />
          <DetailStat
            icon={CalendarClock}
            label={t("nearestExpiry")}
            value={
              medicine.nearestExpiryDate
                ? f.dateTime(new Date(`${medicine.nearestExpiryDate}T00:00:00Z`), "dateOnly")
                : t("noStockedBatch")
            }
          />
        </div>

        <div className="grid gap-3 rounded-lg border bg-muted/30 p-4 text-sm sm:grid-cols-2">
          <Detail label={t("category")} value={medicine.category?.name ?? t("uncategorized")} />
          <Detail label={t("reorderThreshold")} value={`${medicine.reorder_threshold}`} />
          <Detail label="SKU" value={medicine.sku ?? t("notSet")} />
          <Detail label={t("barcode")} value={medicine.barcode ?? t("notSet")} />
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold">{t("inventoryBatches")}</h3>
          {medicine.batches.length === 0 ? (
            <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              {t("noInventoryBatchesHaveBeenReceivedFor")}
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("batch")}</TableHead>
                    <TableHead>{t("expiry")}</TableHead>
                    <TableHead className="text-end">{t("quantity")}</TableHead>
                    <TableHead className="text-end">{t("sellingPrice")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {medicine.batches.map((batch) => (
                    <TableRow key={batch.id}>
                      <TableCell className="font-medium">
                        <bdi>{batch.batch_number}</bdi>
                      </TableCell>
                      <TableCell>
                        {f.dateTime(new Date(`${batch.expiry_date}T00:00:00Z`), "dateOnly")}
                      </TableCell>
                      <TableCell className="text-end">
                        {f.number(batch.current_quantity)}
                      </TableCell>
                      <TableCell className="text-end">
                        {currencyCode} {f.number(batch.selling_price, "amount")}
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

function DetailStat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Package;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border bg-card p-4">
      <Icon className="mb-3 size-4 text-primary" />
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-semibold">{value}</p>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="text-muted-foreground">{label}: </span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
