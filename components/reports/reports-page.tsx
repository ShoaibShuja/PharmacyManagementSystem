"use client";

import { useDisplayFormatter } from "@/i18n/use-display-formatter";
import { useLocale, useTranslations } from "next-intl";
import { purchaseStatusKey } from "@/i18n/labels";
import { getDirection } from "@/i18n/locale";
import { useQuery } from "@tanstack/react-query";
import {
  CalendarClock,
  Download,
  FileDown,
  Package,
  ReceiptText,
  ShoppingCart,
  Truck,
} from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ExpiryReportTable,
  InventoryReportTable,
  PurchaseReportTable,
  SalesReportTable,
  TopSellingTable,
} from "@/components/reports/report-tables";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { ListSearchInput } from "@/components/shared/list-controls";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getUserErrorMessage } from "@/lib/errors";
import { getReportsPageData } from "@/lib/reports/api";
import {
  buildExpiryRows,
  buildInventoryRows,
  buildTopSellingMedicines,
  getDefaultDateRange,
  getLocalDateValue,
} from "@/lib/reports/derive";
import {
  downloadCsv,
  downloadPdf,
  type ReportExport,
} from "@/lib/reports/export";
import type {
  ExpiryReportRow,
  ExpiryWindow,
  InventoryReportRow,
  ReportPurchase,
  ReportSale,
  TopSellingMedicine,
} from "@/lib/reports/types";
import { cn } from "@/lib/utils";

const queryKey = ["reports"] as const;
type ReportView = "sales" | "inventory" | "expiry" | "purchases";
type InventoryFilter = "all" | "low" | "available";
type ExpiryFilter = "all" | ExpiryWindow;
type PurchaseStatusFilter = "all" | ReportPurchase["status"];
const csvDate = new Intl.DateTimeFormat("sv-SE", {
  calendar: "gregory",
  timeZone: "Asia/Kabul",
  dateStyle: "short",
});

const reportViews = [
  { value: "sales", label: "sales", icon: ShoppingCart },
  { value: "inventory", label: "inventory", icon: Package },
  { value: "expiry", label: "expiry", icon: CalendarClock },
  { value: "purchases", label: "purchases", icon: Truck },
] as const;

export function ReportsPage() {
  const f = useDisplayFormatter();
  const t = useTranslations();
  const locale = useLocale();
  const defaultDates = useMemo(() => getDefaultDateRange(), []);
  const [view, setView] = useState<ReportView>("sales");
  const [reportSearch, setReportSearch] = useState("");
  const deferredReportSearch = useDeferredValue(reportSearch);
  const [startDate, setStartDate] = useState(defaultDates.start);
  const [endDate, setEndDate] = useState(defaultDates.end);
  const [inventoryFilter, setInventoryFilter] =
    useState<InventoryFilter>("all");
  const [expiryFilter, setExpiryFilter] = useState<ExpiryFilter>("all");
  const [purchaseStatus, setPurchaseStatus] =
    useState<PurchaseStatusFilter>("all");
  const [supplierId, setSupplierId] = useState("all");
  const [exporting, setExporting] = useState<"csv" | "pdf" | null>(null);

  const reportsQuery = useQuery({
    queryKey,
    queryFn: getReportsPageData,
  });

  const sales = useMemo(() => {
    const term = deferredReportSearch.trim().toLowerCase();
    return (reportsQuery.data?.sales ?? []).filter((sale) => {
      if (!sale.completed_at) return false;
      const date = getLocalDateValue(new Date(sale.completed_at));
      const matchesSearch =
        !term ||
        sale.sale_number.toLowerCase().includes(term) ||
        (sale.sellerName ?? t("unknown")).toLowerCase().includes(term) ||
        sale.payment_method.toLowerCase().includes(term) ||
        t(sale.payment_method).toLowerCase().includes(term);
      return date >= startDate && date <= endDate && matchesSearch;
    });
  }, [deferredReportSearch, endDate, reportsQuery.data?.sales, startDate, t]);

  const inventoryRows = useMemo(
    () =>
      buildInventoryRows(
        reportsQuery.data?.medicines ?? [],
        reportsQuery.data?.batches ?? [],
      ),
    [reportsQuery.data?.batches, reportsQuery.data?.medicines],
  );
  const visibleInventory = useMemo(() => {
    const term = deferredReportSearch.trim().toLowerCase();
    return inventoryRows.filter((row) => {
      const matchesFilter =
        inventoryFilter === "low"
          ? row.isLowStock
          : inventoryFilter === "available"
            ? row.saleableStock > 0
            : true;
      const matchesSearch =
        !term ||
        row.brand_name.toLowerCase().includes(term) ||
        row.generic_name?.toLowerCase().includes(term);
      return matchesFilter && matchesSearch;
    });
  }, [deferredReportSearch, inventoryFilter, inventoryRows]);

  const expiryRows = useMemo(
    () =>
      buildExpiryRows(
        reportsQuery.data?.medicines ?? [],
        reportsQuery.data?.batches ?? [],
      ),
    [reportsQuery.data?.batches, reportsQuery.data?.medicines],
  );
  const visibleExpiryRows = useMemo(() => {
    const term = deferredReportSearch.trim().toLowerCase();
    return expiryRows.filter(
      (row) =>
        (expiryFilter === "all" || row.window === expiryFilter) &&
        (!term ||
          (row.medicineName ?? t("unknownMedicine")).toLowerCase().includes(term) ||
          row.batch_number.toLowerCase().includes(term)),
    );
  }, [deferredReportSearch, expiryFilter, expiryRows, t]);

  const purchases = useMemo(() => {
    const term = deferredReportSearch.trim().toLowerCase();
    const supplierMap = new Map(
      (reportsQuery.data?.suppliers ?? []).map((supplier) => [
        supplier.id,
        supplier.name,
      ]),
    );
    return (reportsQuery.data?.purchases ?? []).filter((purchase) => {
        const matchesStatus =
          purchaseStatus === "all" || purchase.status === purchaseStatus;
        const matchesSupplier =
          supplierId === "all" || purchase.supplier_id === supplierId;
        const matchesSearch =
          !term ||
          purchase.order_number.toLowerCase().includes(term) ||
          supplierMap
            .get(purchase.supplier_id)
            ?.toLowerCase()
            .includes(term);
        return matchesStatus && matchesSupplier && matchesSearch;
      });
  }, [
    deferredReportSearch,
    purchaseStatus,
    reportsQuery.data?.purchases,
    reportsQuery.data?.suppliers,
    supplierId,
  ]);

  const topSelling = useMemo(
    () =>
      buildTopSellingMedicines(
        reportsQuery.data?.saleItems ?? [],
        reportsQuery.data?.medicines ?? [],
        new Set(sales.map((sale) => sale.id)),
      ),
    [reportsQuery.data?.medicines, reportsQuery.data?.saleItems, sales],
  );

  if (reportsQuery.isLoading) return <LoadingState />;
  if (reportsQuery.isError || !reportsQuery.data) {
    return (
      <ErrorState
        title={t("reportsCouldNotBeLoaded")}
        message={getUserErrorMessage(
          t,
          reportsQuery.error,
          t("reportingDataIsUnavailable"),
        )}
        onRetry={() => reportsQuery.refetch()}
      />
    );
  }

  const { settings, suppliers } = reportsQuery.data;
  const salesTotal = sales.reduce((total, sale) => total + sale.total_amount, 0);
  const discountTotal = sales.reduce(
    (total, sale) => total + sale.discount_amount,
    0,
  );
  const stockValue = visibleInventory.reduce(
    (total, row) => total + row.stockValue,
    0,
  );
  const totalStock = visibleInventory.reduce(
    (total, row) => total + row.totalStock,
    0,
  );
  const deliveredPurchases = purchases.filter(
    (purchase) => purchase.status === "received",
  );
  const deliveredValue = deliveredPurchases.reduce(
    (total, purchase) => total + purchase.total_amount,
    0,
  );

  function getExport(format: "csv" | "pdf"): ReportExport {
    const amount = (value: number) => format === "csv" ? value.toFixed(2) : f.number(value, "amount");
    const integer = (value: number) => format === "csv" ? String(value) : f.number(value);
    const date = (value: string) =>
      format === "csv" ? csvDate.format(new Date(value)) : f.dateTime(new Date(value), "date");
    const common = {
      pharmacyName: settings.pharmacyName,
      generatedLabel: t("generated", { v0: f.dateTime(new Date(), "date") }),
      direction: getDirection(locale),
      emptyLabel: t("noReportRecords"),
      pageLabel: (page: number, pages: number) => t("pageOf", { page, pages }),
    };

    if (view === "sales") {
      return {
        ...common,
        title: t("salesReport"),
        filename: `sales-report-${startDate}-to-${endDate}`,
        summary: [
          {
            label: t("dateRange"),
            value: t("dateRangeValue", {
              start: startDate ? f.dateTime(new Date(`${startDate}T00:00:00Z`), "dateOnly") : "—",
              end: endDate ? f.dateTime(new Date(`${endDate}T00:00:00Z`), "dateOnly") : "—",
            }),
          },
          { label: t("transactions"), value: integer(sales.length) },
          {
            label: t("totalSales"),
            value: `${settings.currencyCode} ${f.number(salesTotal, "amount")}`,
          },
          {
            label: t("discounts"),
            value: `${settings.currencyCode} ${f.number(discountTotal, "amount")}`,
          },
        ],
        columns: [
          { header: t("sale"), key: "sale", width: 42 },
          { header: t("date"), key: "date", width: 38 },
          { header: t("soldBy"), key: "seller", width: 38 },
          { header: t("payment"), key: "payment", width: 30 },
          { header: t("subtotal"), key: "subtotal", align: "right" },
          { header: t("discount"), key: "discount", align: "right" },
          { header: t("total"), key: "total", align: "right" },
        ],
        rows: sales.map((sale) => ({
          sale: sale.sale_number,
          date: sale.completed_at ? date(sale.completed_at) : "",
          seller: sale.sellerName ?? t("unknown"),
          payment: t(sale.payment_method),
          subtotal: amount(sale.subtotal),
          discount: amount(sale.discount_amount),
          total: amount(sale.total_amount),
        })),
      };
    }

    if (view === "inventory") {
      return {
        ...common,
        title: t("inventoryReport"),
        filename: `inventory-report-${inventoryFilter}-${getLocalDateValue(new Date())}`,
        summary: [
          { label: t("items"), value: integer(visibleInventory.length) },
          { label: t("unitsInStock"), value: integer(totalStock) },
          {
            label: t("estimatedCostValue"),
            value: `${settings.currencyCode} ${f.number(stockValue, "amount")}`,
          },
        ],
        columns: [
          { header: t("medicine"), key: "medicine", width: 62 },
          { header: t("status"), key: "status", width: 32 },
          { header: t("totalStock"), key: "totalStock", align: "right" },
          { header: t("saleable"), key: "saleable", align: "right" },
          { header: t("unit"), key: "unit", width: 25 },
          { header: t("reorderAt"), key: "reorder", align: "right" },
          { header: t("costValue"), key: "value", align: "right" },
        ],
        rows: visibleInventory.map((row) => ({
          medicine: row.brand_name,
          status: row.isLowStock ? t("lowStock") : t("inStock"),
          totalStock: integer(row.totalStock),
          saleable: integer(row.saleableStock),
          unit: row.unit,
          reorder: integer(row.reorder_threshold),
          value: amount(row.stockValue),
        })),
      };
    }

    if (view === "expiry") {
      return {
        ...common,
        title: t("expiryReport"),
        filename: `expiry-report-${expiryFilter}-${getLocalDateValue(new Date())}`,
        summary: [
          { label: t("batches"), value: integer(visibleExpiryRows.length) },
          {
            label: t("expired"),
            value: integer(
              visibleExpiryRows.filter((row) => row.window === "expired").length,
            ),
          },
          {
            label: t("within90Days"),
            value: integer(
              visibleExpiryRows.filter((row) => row.window !== "expired").length,
            ),
          },
        ],
        columns: [
          { header: t("medicine"), key: "medicine", width: 56 },
          { header: t("batch"), key: "batch", width: 42 },
          { header: t("expiry"), key: "expiry", width: 34 },
          { header: t("window"), key: "window", width: 38 },
          { header: t("quantity"), key: "quantity", align: "right" },
          { header: t("unit"), key: "unit", width: 25 },
          { header: t("costValue"), key: "value", align: "right" },
        ],
        rows: visibleExpiryRows.map((row) => ({
          medicine: row.medicineName ?? t("unknownMedicine"),
          batch: row.batch_number,
          expiry: format === "csv" ? row.expiry_date : f.dateTime(new Date(`${row.expiry_date}T00:00:00Z`), "dateOnly"),
          window: expiryLabel(t, row.window),
          quantity: integer(row.current_quantity),
          unit: row.unit ?? t("units2"),
          value: amount(row.stockValue),
        })),
      };
    }

    const supplierMap = new Map(
      suppliers.map((supplier) => [supplier.id, supplier.name]),
    );
    return {
      ...common,
      title: t("purchaseReport"),
      filename: `purchase-report-${purchaseStatus}-${getLocalDateValue(new Date())}`,
      summary: [
        { label: t("orders"), value: integer(purchases.length) },
        { label: t("delivered"), value: integer(deliveredPurchases.length) },
        {
          label: t("deliveredValue"),
          value: `${settings.currencyCode} ${f.number(deliveredValue, "amount")}`,
        },
      ],
      columns: [
        { header: t("order"), key: "order", width: 48 },
        { header: t("supplier"), key: "supplier", width: 62 },
        { header: t("status"), key: "status", width: 38 },
        { header: t("created"), key: "created", width: 36 },
        { header: t("delivered"), key: "delivered", width: 36 },
        { header: t("total"), key: "total", align: "right" },
      ],
      rows: purchases.map((purchase) => ({
        order: purchase.order_number,
        supplier: supplierMap.get(purchase.supplier_id) ?? t("unknownSupplier"),
        status: t(purchaseStatusKey[purchase.status]),
        created: date(purchase.created_at),
        delivered: purchase.received_at ? date(purchase.received_at) : "",
        total: amount(purchase.total_amount),
      })),
    };
  }

  async function exportReport(format: "csv" | "pdf") {
    const report = getExport(format);
    if (report.rows.length === 0) {
      toast.error(t("thereAreNoVisibleRecordsToExport"));
      return;
    }
    setExporting(format);
    try {
      if (format === "csv") downloadCsv(report);
      else await downloadPdf(report);
      toast.success(t("reportDownloaded", { format: format.toUpperCase() }));
    } catch {
      toast.error(t("theReportCouldNotBeGenerated", { v0: format.toUpperCase() }));
    } finally {
      setExporting(null);
    }
  }

  const visibleCount =
    view === "sales"
      ? sales.length
      : view === "inventory"
        ? visibleInventory.length
        : view === "expiry"
          ? visibleExpiryRows.length
          : purchases.length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("reports")}
        description={t("reviewOperationalActivityAndExportTheCurrent")}
        action={
          <div className="flex gap-2">
            <Button
              variant="outline"
              disabled={visibleCount === 0 || exporting !== null}
              onClick={() => exportReport("csv")}
            >
              <FileDown className="size-4" />
              CSV
            </Button>
            <Button
              disabled={visibleCount === 0 || exporting !== null}
              onClick={() => exportReport("pdf")}
            >
              <Download className="size-4" />
              PDF
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-2 rounded-xl border bg-card p-2 sm:grid-cols-4">
        {reportViews.map((item) => (
          <button
            type="button"
            key={item.value}
            className={cn(
              "flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition",
              view === item.value
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
            onClick={() => {
              setView(item.value);
              setReportSearch("");
            }}
          >
            <item.icon className="size-4" />
            {t(item.label)}
          </button>
        ))}
      </div>

      <ListSearchInput
        value={reportSearch}
        onChange={setReportSearch}
        placeholder={
          view === "sales"
            ? t("searchReceiptNumberOrPaymentType")
            : view === "inventory"
              ? t("searchMedicineName")
              : view === "expiry"
                ? t("searchMedicineOrBatchNumber")
                : t("searchOrderNumberOrSupplier")
        }
        label={t("searchReport", { v0: t(view) })}
      />

      {view === "sales" ? (
        <SalesView
          startDate={startDate}
          endDate={endDate}
          onStartDateChange={setStartDate}
          onEndDateChange={setEndDate}
          sales={sales}
          total={salesTotal}
          discounts={discountTotal}
          topSelling={topSelling}
          currencyCode={settings.currencyCode}
        />
      ) : null}
      {view === "inventory" ? (
        <InventoryView
          filter={inventoryFilter}
          onFilterChange={setInventoryFilter}
          rows={visibleInventory}
          lowStockCount={inventoryRows.filter((row) => row.isLowStock).length}
          totalStock={totalStock}
          stockValue={stockValue}
          currencyCode={settings.currencyCode}
        />
      ) : null}
      {view === "expiry" ? (
        <ExpiryView
          filter={expiryFilter}
          onFilterChange={setExpiryFilter}
          rows={visibleExpiryRows}
          allRows={expiryRows}
          currencyCode={settings.currencyCode}
        />
      ) : null}
      {view === "purchases" ? (
        <PurchasesView
          status={purchaseStatus}
          supplierId={supplierId}
          onStatusChange={setPurchaseStatus}
          onSupplierChange={setSupplierId}
          purchases={purchases}
          suppliers={suppliers}
          deliveredCount={deliveredPurchases.length}
          deliveredValue={deliveredValue}
          currencyCode={settings.currencyCode}
        />
      ) : null}
    </div>
  );
}

function SalesView({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  sales,
  total,
  discounts,
  topSelling,
  currencyCode,
}: {
  startDate: string;
  endDate: string;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
  sales: ReportSale[];
  total: number;
  discounts: number;
  topSelling: TopSellingMedicine[];
  currencyCode: string;
}) {
  const f = useDisplayFormatter();
  const t = useTranslations();
  return (
    <div className="space-y-4">
      <FilterCard>
        <DateField label={t("startDate")} value={startDate} onChange={onStartDateChange} max={endDate} />
        <DateField label={t("endDate")} value={endDate} onChange={onEndDateChange} min={startDate} />
      </FilterCard>
      <div className="grid gap-3 sm:grid-cols-3">
        <Metric icon={ReceiptText} label={t("transactions")} value={f.number(sales.length)} />
        <Metric icon={ShoppingCart} label={t("totalSales")} value={`${currencyCode} ${f.number(total, "amount")}`} />
        <Metric icon={Download} label={t("discountTotal")} value={`${currencyCode} ${f.number(discounts, "amount")}`} />
      </div>
      <Card><CardContent className="p-0"><SalesReportTable sales={sales} currencyCode={currencyCode} /></CardContent></Card>
      <TopSellingTable items={topSelling} currencyCode={currencyCode} />
    </div>
  );
}

function InventoryView({
  filter,
  onFilterChange,
  rows,
  lowStockCount,
  totalStock,
  stockValue,
  currencyCode,
}: {
  filter: InventoryFilter;
  onFilterChange: (value: InventoryFilter) => void;
  rows: InventoryReportRow[];
  lowStockCount: number;
  totalStock: number;
  stockValue: number;
  currencyCode: string;
}) {
  const f = useDisplayFormatter();
  const t = useTranslations();
  return (
    <div className="space-y-4">
      <FilterCard>
        <SelectField label={t("stockFilter")}>
          <Select value={filter} onValueChange={onFilterChange}>
            <SelectTrigger aria-label={t("stockFilter")}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("allMedicines")}</SelectItem>
              <SelectItem value="low">{t("lowStockOnly")}</SelectItem>
              <SelectItem value="available">{t("availableStock")}</SelectItem>
            </SelectContent>
          </Select>
        </SelectField>
      </FilterCard>
      <div className="grid gap-3 sm:grid-cols-3">
        <Metric icon={Package} label={t("visibleMedicines")} value={f.number(rows.length)} />
        <Metric icon={CalendarClock} label={t("lowStockItems")} value={f.number(lowStockCount)} />
        <Metric icon={ReceiptText} label={t("estimatedStockValue")} value={`${currencyCode} ${f.number(stockValue, "amount")}`} hint={t("totalUnits", { count: totalStock })} />
      </div>
      <Card><CardContent className="p-0"><InventoryReportTable rows={rows} currencyCode={currencyCode} /></CardContent></Card>
    </div>
  );
}

function ExpiryView({
  filter,
  onFilterChange,
  rows,
  allRows,
  currencyCode,
}: {
  filter: ExpiryFilter;
  onFilterChange: (value: ExpiryFilter) => void;
  rows: ExpiryReportRow[];
  allRows: ExpiryReportRow[];
  currencyCode: string;
}) {
  const f = useDisplayFormatter();
  const t = useTranslations();
  return (
    <div className="space-y-4">
      <FilterCard>
        <SelectField label={t("expiryWindow")}>
          <Select value={filter} onValueChange={onFilterChange}>
            <SelectTrigger aria-label={t("expiryWindow")}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("allAlertsThrough90Days")}</SelectItem>
              <SelectItem value="expired">{t("expired")}</SelectItem>
              <SelectItem value="30">{t("within30Days")}</SelectItem>
              <SelectItem value="60">{t("3160Days")}</SelectItem>
              <SelectItem value="90">{t("6190Days")}</SelectItem>
            </SelectContent>
          </Select>
        </SelectField>
      </FilterCard>
      <div className="grid gap-3 sm:grid-cols-4">
        <Metric icon={CalendarClock} label={t("expired")} value={f.number(allRows.filter((row) => row.window === "expired").length)} />
        <Metric icon={CalendarClock} label={t("within30Days")} value={f.number(allRows.filter((row) => row.window === "30").length)} />
        <Metric icon={CalendarClock} label={t("3160Days")} value={f.number(allRows.filter((row) => row.window === "60").length)} />
        <Metric icon={CalendarClock} label={t("6190Days")} value={f.number(allRows.filter((row) => row.window === "90").length)} />
      </div>
      <Card><CardContent className="p-0"><ExpiryReportTable rows={rows} currencyCode={currencyCode} /></CardContent></Card>
    </div>
  );
}

function PurchasesView({
  status,
  supplierId,
  onStatusChange,
  onSupplierChange,
  purchases,
  suppliers,
  deliveredCount,
  deliveredValue,
  currencyCode,
}: {
  status: PurchaseStatusFilter;
  supplierId: string;
  onStatusChange: (value: PurchaseStatusFilter) => void;
  onSupplierChange: (value: string) => void;
  purchases: ReportPurchase[];
  suppliers: Array<{ id: string; name: string }>;
  deliveredCount: number;
  deliveredValue: number;
  currencyCode: string;
}) {
  const f = useDisplayFormatter();
  const t = useTranslations();
  return (
    <div className="space-y-4">
      <FilterCard>
        <SelectField label={t("status")}>
          <Select value={status} onValueChange={onStatusChange}>
            <SelectTrigger aria-label={t("purchaseStatus")}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("allStatuses")}</SelectItem>
              <SelectItem value="draft">{t("draft")}</SelectItem>
              <SelectItem value="ordered">{t("ordered")}</SelectItem>
              <SelectItem value="received">{t("delivered")}</SelectItem>
              <SelectItem value="cancelled">{t("cancelled")}</SelectItem>
            </SelectContent>
          </Select>
        </SelectField>
        <SelectField label={t("supplier")}>
          <Select value={supplierId} onValueChange={onSupplierChange}>
            <SelectTrigger aria-label={t("supplierFilter")}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("allSuppliers")}</SelectItem>
              {suppliers.map((supplier) => (
                <SelectItem key={supplier.id} value={supplier.id}>{supplier.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SelectField>
      </FilterCard>
      <div className="grid gap-3 sm:grid-cols-3">
        <Metric icon={Truck} label={t("visibleOrders")} value={f.number(purchases.length)} />
        <Metric icon={Package} label={t("deliveredOrders")} value={f.number(deliveredCount)} />
        <Metric icon={ReceiptText} label={t("deliveredValue")} value={`${currencyCode} ${f.number(deliveredValue, "amount")}`} />
      </div>
      <Card><CardContent className="p-0"><PurchaseReportTable purchases={purchases} suppliers={suppliers} currencyCode={currencyCode} /></CardContent></Card>
    </div>
  );
}

function FilterCard({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-end">{children}</div>;
}

function DateField({ label, value, onChange, min, max }: { label: string; value: string; onChange: (value: string) => void; min?: string; max?: string }) {
  return <div className="grid gap-2"><Label>{label}</Label><Input aria-label={label} type="date" value={value} min={min} max={max} onChange={(event) => onChange(event.target.value)} /></div>;
}

function SelectField({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="grid min-w-52 gap-2"><Label>{label}</Label>{children}</div>;
}

function Metric({ icon: Icon, label, value, hint }: { icon: typeof Package; label: string; value: string; hint?: string }) {
  return <div className="flex items-center gap-4 rounded-xl border bg-card p-4 shadow-sm"><div className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><Icon className="size-5" /></div><div className="min-w-0"><p className="truncate text-xl font-semibold tracking-tight">{value}</p><p className="text-xs text-muted-foreground">{label}{hint ? ` · ${hint}` : ""}</p></div></div>;
}

function expiryLabel(t: (key: string, values?: Record<string, string | number>) => string, window: ExpiryWindow) {
  if (window === "expired") return t("expired");
  if (window === "30") return t("within30Days");
  if (window === "60") return t("3160Days");
  return t("6190Days");
}
