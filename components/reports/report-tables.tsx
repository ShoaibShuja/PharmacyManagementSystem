"use client";

import { useDisplayFormatter } from "@/i18n/use-display-formatter";
import { useTranslations } from "next-intl";
import { purchaseStatusKey } from "@/i18n/labels";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type {
  ExpiryReportRow,
  InventoryReportRow,
  ReportPurchase,
  ReportSale,
  ReportSupplier,
  TopSellingMedicine,
} from "@/lib/reports/types";
import { cn } from "@/lib/utils";

export function SalesReportTable({
  sales,
  currencyCode,
}: {
  sales: ReportSale[];
  currencyCode: string;
}) {
  const f = useDisplayFormatter();
  const t = useTranslations();
  if (sales.length === 0) {
    return (
      <EmptyState
        title={t("noSalesInThisDateRange")}
        description={t("changeTheStartOrEndDateTo")}
      />
    );
  }

  return (
    <ReportTable>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("sale")}</TableHead>
            <TableHead>{t("date")}</TableHead>
            <TableHead>{t("soldBy")}</TableHead>
            <TableHead>{t("payment")}</TableHead>
            <TableHead className="text-end">{t("subtotal")}</TableHead>
            <TableHead className="text-end">{t("discount")}</TableHead>
            <TableHead className="text-end">{t("total")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sales.map((sale) => (
            <TableRow key={sale.id}>
              <TableCell className="font-medium">{sale.sale_number}</TableCell>
              <TableCell>
                {sale.completed_at
                  ? f.dateTime(new Date(sale.completed_at), "dateOnly")
                  : t("notRecorded")}
              </TableCell>
              <TableCell><bdi>{sale.sellerName ?? t("unknown")}</bdi></TableCell>
              <TableCell className="capitalize">{t(sale.payment_method)}</TableCell>
              <MoneyCell value={sale.subtotal} currencyCode={currencyCode} />
              <MoneyCell value={sale.discount_amount} currencyCode={currencyCode} />
              <MoneyCell value={sale.total_amount} currencyCode={currencyCode} strong />
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </ReportTable>
  );
}

export function TopSellingTable({
  items,
  currencyCode,
}: {
  items: TopSellingMedicine[];
  currencyCode: string;
}) {
  const f = useDisplayFormatter();
  const t = useTranslations();
  if (items.length === 0) return null;
  return (
    <div className="rounded-xl border bg-card">
      <div className="border-b px-4 py-3">
        <h3 className="font-semibold">{t("topSellingMedicines")}</h3>
        <p className="text-xs text-muted-foreground">
          {t("rankedByUnitsSoldInTheSelected")}
        </p>
      </div>
      <ReportTable>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("medicine")}</TableHead>
              <TableHead className="text-end">{t("unitsSold")}</TableHead>
              <TableHead className="text-end">{t("salesValue")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.medicineId}>
                <TableCell className="font-medium"><bdi>{item.medicineName ?? t("unknownMedicine")}</bdi></TableCell>
                <TableCell className="text-end">{f.number(item.quantity)}</TableCell>
                <MoneyCell value={item.salesValue} currencyCode={currencyCode} strong />
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </ReportTable>
    </div>
  );
}

export function InventoryReportTable({
  rows,
  currencyCode,
}: {
  rows: InventoryReportRow[];
  currencyCode: string;
}) {
  const f = useDisplayFormatter();
  const t = useTranslations();
  if (rows.length === 0) {
    return (
      <EmptyState
        title={t("noInventoryItemsFound")}
        description={t("changeTheStockFilterOrAddMedicines")}
      />
    );
  }
  return (
    <ReportTable>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("medicine")}</TableHead>
            <TableHead>{t("status")}</TableHead>
            <TableHead className="text-end">{t("totalStock")}</TableHead>
            <TableHead className="text-end">{t("saleableStock")}</TableHead>
            <TableHead className="text-end">{t("reorderAt")}</TableHead>
            <TableHead className="text-end">{t("stockValue")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>
                <p className="font-medium">{row.brand_name}</p>
                <p className="text-xs text-muted-foreground">
                  {[row.generic_name, row.strength].filter(Boolean).join(" · ")}
                </p>
              </TableCell>
              <TableCell>
                {row.isLowStock ? (
                  <Badge className="border-amber-200 bg-amber-50 text-amber-800">
                    {t("lowStock")}
                  </Badge>
                ) : (
                  <Badge variant="secondary">{t("inStock")}</Badge>
                )}
              </TableCell>
              <TableCell className="text-end">
                {f.number(row.totalStock)} {row.unit}
              </TableCell>
              <TableCell className="text-end font-medium">
                {f.number(row.saleableStock)} {row.unit}
              </TableCell>
              <TableCell className="text-end">{f.number(row.reorder_threshold)}</TableCell>
              <MoneyCell value={row.stockValue} currencyCode={currencyCode} strong />
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </ReportTable>
  );
}

export function ExpiryReportTable({
  rows,
  currencyCode,
}: {
  rows: ExpiryReportRow[];
  currencyCode: string;
}) {
  const f = useDisplayFormatter();
  const t = useTranslations();
  if (rows.length === 0) {
    return (
      <EmptyState
        title={t("noBatchesInThisExpiryWindow")}
        description={t("thereIsNoStockedInventoryMatchingThe")}
      />
    );
  }
  return (
    <ReportTable>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("medicine")}</TableHead>
            <TableHead>{t("batch")}</TableHead>
            <TableHead>{t("expiryDate")}</TableHead>
            <TableHead>{t("window")}</TableHead>
            <TableHead className="text-end">{t("quantity")}</TableHead>
            <TableHead className="text-end">{t("costValue")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell className="font-medium"><bdi>{row.medicineName ?? t("unknownMedicine")}</bdi></TableCell>
              <TableCell><bdi>{row.batch_number}</bdi></TableCell>
              <TableCell>
                {f.dateTime(new Date(`${row.expiry_date}T00:00:00Z`), "dateOnly")}
              </TableCell>
              <TableCell><ExpiryBadge window={row.window} /></TableCell>
              <TableCell className="text-end">
                {f.number(row.current_quantity)} {row.unit ?? t("units2")}
              </TableCell>
              <MoneyCell value={row.stockValue} currencyCode={currencyCode} strong />
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </ReportTable>
  );
}

export function PurchaseReportTable({
  purchases,
  suppliers,
  currencyCode,
}: {
  purchases: ReportPurchase[];
  suppliers: ReportSupplier[];
  currencyCode: string;
}) {
  const f = useDisplayFormatter();
  const t = useTranslations();
  const supplierMap = new Map(
    suppliers.map((supplier) => [supplier.id, supplier.name]),
  );
  if (purchases.length === 0) {
    return (
      <EmptyState
        title={t("noPurchaseOrdersFound")}
        description={t("changeTheStatusOrSupplierFilterTo")}
      />
    );
  }
  return (
    <ReportTable>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("order")}</TableHead>
            <TableHead>{t("supplier")}</TableHead>
            <TableHead>{t("status")}</TableHead>
            <TableHead>{t("created")}</TableHead>
            <TableHead>{t("delivered")}</TableHead>
            <TableHead className="text-end">{t("total")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {purchases.map((purchase) => (
            <TableRow key={purchase.id}>
              <TableCell className="font-medium">{purchase.order_number}</TableCell>
              <TableCell>
                {supplierMap.get(purchase.supplier_id) ?? t("unknownSupplier")}
              </TableCell>
              <TableCell>
                <PurchaseStatus status={purchase.status} />
              </TableCell>
              <TableCell>
                {f.dateTime(new Date(purchase.created_at), "dateOnly")}
              </TableCell>
              <TableCell>
                {purchase.received_at
                  ? f.dateTime(new Date(purchase.received_at), "dateOnly")
                  : t("notDelivered")}
              </TableCell>
              <MoneyCell value={purchase.total_amount} currencyCode={currencyCode} strong />
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </ReportTable>
  );
}

function ReportTable({ children }: { children: React.ReactNode }) {
  return <div className="overflow-x-auto">{children}</div>;
}

function MoneyCell({
  value,
  currencyCode,
  strong = false,
}: {
  value: number;
  currencyCode: string;
  strong?: boolean;
}) {
  const f = useDisplayFormatter();
  return (
    <TableCell className={cn("text-end", strong && "font-semibold")}>
      {currencyCode} {f.number(value, "amount")}
    </TableCell>
  );
}

function ExpiryBadge({ window }: { window: ExpiryReportRow["window"] }) {
  const t = useTranslations();
  const labels = {
    expired: t("expired"),
    "30": t("within30Days"),
    "60": t("3160Days"),
    "90": t("6190Days"),
  };
  return (
    <Badge
      variant={window === "expired" ? "destructive" : "secondary"}
      className={cn(
        window === "30" && "border-orange-200 bg-orange-50 text-orange-800",
        window === "60" && "border-amber-200 bg-amber-50 text-amber-800",
      )}
    >
      {labels[window]}
    </Badge>
  );
}

function PurchaseStatus({ status }: { status: ReportPurchase["status"] }) {
  const t = useTranslations();
  const label = t(purchaseStatusKey[status]);
  return <Badge variant={status === "cancelled" ? "outline" : "secondary"}>{label}</Badge>;
}
