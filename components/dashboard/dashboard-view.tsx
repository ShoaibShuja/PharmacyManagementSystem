"use client";

import { useDisplayFormatter } from "@/i18n/use-display-formatter";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CalendarClock,
  CircleDollarSign,
  Package,
  PackageX,
  ReceiptText,
  ShoppingCart,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AppRole } from "@/lib/auth/types";
import { getDashboardData } from "@/lib/dashboard/api";
import type {
  DashboardBatch,
  DashboardMedicine,
  DashboardSale,
  ExpiryAlert,
  LowStockAlert,
  SalesTrendPoint,
} from "@/lib/dashboard/types";
import { getUserErrorMessage } from "@/lib/errors";
import { cn } from "@/lib/utils";

const SalesTrendChart = dynamic(
  () =>
    import("@/components/dashboard/sales-trend-chart").then(
      (module) => module.SalesTrendChart,
    ),
  {
    loading: () => <div className="h-64 animate-pulse rounded-lg bg-muted" />,
    ssr: false,
  },
);

const DAY_IN_MS = 86_400_000;
type ExpiryWindow = 30 | 60 | 90;

function startOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function dateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function buildInventoryAlerts(
  medicines: DashboardMedicine[],
  batches: DashboardBatch[],
) {
  const today = startOfToday();
  const medicineMap = new Map(
    medicines.map((medicine) => [medicine.id, medicine]),
  );
  const saleableStock = new Map<string, number>();
  const expiryAlerts: ExpiryAlert[] = [];

  for (const batch of batches) {
    const medicine = medicineMap.get(batch.medicine_id);
    if (!medicine) continue;

    const expiry = new Date(`${batch.expiry_date}T00:00:00`);
    const daysUntilExpiry = Math.floor(
      (expiry.getTime() - today.getTime()) / DAY_IN_MS,
    );

    if (daysUntilExpiry >= 0) {
      saleableStock.set(
        medicine.id,
        (saleableStock.get(medicine.id) ?? 0) + batch.current_quantity,
      );
    }

    if (daysUntilExpiry <= 90) {
      expiryAlerts.push({
        batchId: batch.id,
        medicineId: medicine.id,
        brandName: medicine.brand_name,
        batchNumber: batch.batch_number,
        expiryDate: batch.expiry_date,
        currentQuantity: batch.current_quantity,
        daysUntilExpiry,
      });
    }
  }

  const lowStockAlerts: LowStockAlert[] = medicines
    .map((medicine) => ({
      medicineId: medicine.id,
      brandName: medicine.brand_name,
      genericName: medicine.generic_name,
      unit: medicine.unit,
      saleableStock: saleableStock.get(medicine.id) ?? 0,
      reorderThreshold: medicine.reorder_threshold,
    }))
    .filter((medicine) => medicine.saleableStock <= medicine.reorderThreshold)
    .sort(
      (a, b) =>
        a.saleableStock - a.reorderThreshold -
        (b.saleableStock - b.reorderThreshold),
    );

  expiryAlerts.sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry);
  return { lowStockAlerts, expiryAlerts };
}

const weekdays = ["sundayShort", "mondayShort", "tuesdayShort", "wednesdayShort", "thursdayShort", "fridayShort", "saturdayShort"];

function buildTrend(sales: DashboardSale[], t: (key: string) => string) {
  const today = startOfToday();
  const points = new Map<string, SalesTrendPoint>();

  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date(today.getTime() - offset * DAY_IN_MS);
    const key = dateKey(date);
    points.set(key, {
      date: key,
      label: t(weekdays[date.getDay()]),
      total: 0,
      transactions: 0,
    });
  }

  for (const sale of sales) {
    if (!sale.completed_at) continue;
    const point = points.get(dateKey(new Date(sale.completed_at)));
    if (!point) continue;
    point.total += sale.total_amount;
    point.transactions += 1;
  }

  return Array.from(points.values());
}

export function DashboardView({ role }: { role: AppRole }) {
  const f = useDisplayFormatter();
  const t = useTranslations();
  const isCashier = role === "cashier";
  const [expiryWindow, setExpiryWindow] = useState<ExpiryWindow>(30);
  const dashboardQuery = useQuery({
    queryKey: ["dashboard"],
    queryFn: getDashboardData,
  });

  const derived = useMemo(() => {
    if (!dashboardQuery.data) return null;
    const inventory = buildInventoryAlerts(
      dashboardQuery.data.medicines,
      dashboardQuery.data.batches,
    );
    const trend = buildTrend(dashboardQuery.data.trendSales, t);
    const today = trend[trend.length - 1];

    return {
      ...inventory,
      trend,
      todaySales: today?.total ?? 0,
      todayTransactions: today?.transactions ?? 0,
    };
  }, [dashboardQuery.data, t]);

  if (dashboardQuery.isLoading) return <LoadingState />;

  if (dashboardQuery.isError || !dashboardQuery.data || !derived) {
    return (
      <ErrorState
        title={t("dashboardCouldNotBeLoaded")}
        message={getUserErrorMessage(
          t,
          dashboardQuery.error,
          t("theDashboardDataIsUnavailable"),
        )}
        onRetry={() => dashboardQuery.refetch()}
      />
    );
  }

  const data = dashboardQuery.data;
  const expiryAlerts = derived.expiryAlerts.filter(
    (alert) => alert.daysUntilExpiry <= expiryWindow,
  );
  const hasSales = derived.trend.some((point) => point.transactions > 0);

  return (
    <div className="relative isolate space-y-6 overflow-hidden rounded-[1.75rem] bg-[radial-gradient(circle_at_top_right,oklch(0.93_0.055_163_/_0.72),transparent_28rem)] p-1 dark:bg-[radial-gradient(circle_at_top_right,oklch(0.32_0.085_163_/_0.42),transparent_28rem)] sm:p-2">
      <div className="relative space-y-6 rounded-[1.45rem] bg-background/80 p-3 sm:p-4">
        <div className="rounded-2xl border border-primary/15 bg-card px-5 py-5 shadow-[0_14px_38px_-28px_oklch(0.25_0.08_165_/_0.52)] sm:px-6">
          <PageHeader
            title={isCashier ? t("salesDashboard") : t("dashboard")}
            description={
              isCashier
                ? t("yourSalesActivityAndQuickMedicineAvailability")
                : t("dailySalesStockAlertsAndExpiryRisks")
            }
            action={
              <Button asChild className="shadow-sm shadow-primary/25">
                <Link href="/sales">
                  <ShoppingCart className="size-4" />
                  {isCashier ? t("startNewSale") : t("openSales")}
                </Link>
              </Button>
            }
          />
        </div>

        <div
          className={cn(
            "grid gap-4 sm:grid-cols-2",
            isCashier ? "xl:grid-cols-3" : "xl:grid-cols-4",
          )}
        >
        <MetricCard
          icon={CircleDollarSign}
          label={t("todaySSales")}
          value={`${data.currencyCode} ${f.number(derived.todaySales, "amount")}`}
          helper={t("completedTransactionCount", { count: derived.todayTransactions })}
          tone="primary"
        />
        {isCashier ? (
          <MetricCard
            icon={ReceiptText}
            label={t("recentSales")}
            value={f.number(data.recentSales.length)}
            helper={t("yourLatestCompletedSales")}
          />
        ) : (
          <MetricCard
            icon={Package}
            label={t("totalMedicines")}
            value={f.number(data.medicines.length)}
            helper={t("activeCatalogItems")}
          />
        )}
        {isCashier ? (
          <MetricCard
            icon={Package}
            label={t("medicineCatalog")}
            value={f.number(data.medicines.length)}
            helper={t("activeMedicinesAvailableToSearch")}
          />
        ) : (
          <>
            <MetricCard
              icon={PackageX}
              label={t("lowStock")}
              value={f.number(derived.lowStockAlerts.length)}
              helper={t("atOrBelowReorderLevel")}
              tone={derived.lowStockAlerts.length > 0 ? "warning" : "neutral"}
            />
            <MetricCard
              icon={CalendarClock}
              label={t("expiringSoon")}
              value={f.number(expiryAlerts.length)}
              helper={t("withinDays", { v0: expiryWindow })}
              tone={expiryAlerts.length > 0 ? "danger" : "neutral"}
            />
          </>
        )}
        </div>

        {!isCashier ? (
          <NotificationPanel
            lowStockCount={derived.lowStockAlerts.length}
            expiryCount={expiryAlerts.length}
          />
        ) : null}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(20rem,0.75fr)]">
        <SectionCard
          title={t("salesTrend")}
          description={
            isCashier
              ? t("yourCompletedSalesOverTheLastSeven")
              : t("completedPharmacySalesOverTheLastSeven")
          }
        >
          {hasSales ? (
            <SalesTrendChart
              data={derived.trend}
              currencyCode={data.currencyCode}
            />
          ) : (
            <CompactEmptyState
              icon={CircleDollarSign}
              title={t("noCompletedSalesYet")}
              description={t("theSalesTrendWillAppearAfterThe")}
            />
          )}
        </SectionCard>

        <RecentSalesCard
          sales={data.recentSales}
          currencyCode={data.currencyCode}
          isCashier={isCashier}
        />
        </div>

        {!isCashier ? (
          <div className="grid gap-6 xl:grid-cols-2">
            <LowStockCard alerts={derived.lowStockAlerts} />
            <ExpiryWarningsCard
              alerts={expiryAlerts}
              expiryWindow={expiryWindow}
              onWindowChange={setExpiryWindow}
            />
          </div>
        ) : (
          <Card className="border-primary/15 bg-card shadow-[0_14px_38px_-30px_oklch(0.25_0.08_165_/_0.5)]">
            <CardContent className="flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div>
                <p className="font-semibold">{t("needToCheckAvailability")}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("searchMedicinesStockQuantitiesBatchesAndExpiry")}
                </p>
              </div>
              <Button asChild variant="outline" className="bg-background">
                <Link href="/medicines">
                  {t("openMedicineLookup")}
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  helper,
  tone = "neutral",
}: {
  icon: typeof Package;
  label: string;
  value: string;
  helper: string;
  tone?: "neutral" | "primary" | "warning" | "danger";
}) {
  return (
    <Card
      className={cn(
        "group relative overflow-hidden border-border/80 bg-card transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-[0_18px_36px_-28px_oklch(0.25_0.08_165_/_0.65)]",
        tone === "primary" && "border-primary/20 bg-[linear-gradient(135deg,oklch(0.98_0.018_164),oklch(1_0_0))] dark:bg-[linear-gradient(135deg,oklch(0.25_0.052_164),oklch(0.205_0.022_252))]",
        tone === "warning" && "border-amber-200/90 bg-[linear-gradient(135deg,oklch(0.985_0.025_85),oklch(1_0_0))] dark:border-amber-500/30 dark:bg-[linear-gradient(135deg,oklch(0.27_0.045_85),oklch(0.205_0.022_252))]",
        tone === "danger" && "border-red-200/90 bg-[linear-gradient(135deg,oklch(0.985_0.018_25),oklch(1_0_0))] dark:border-red-500/30 dark:bg-[linear-gradient(135deg,oklch(0.25_0.045_25),oklch(0.205_0.022_252))]",
      )}
    >
      <CardContent className="relative p-5">
        <div
          className={cn(
            "absolute inset-x-0 top-0 h-1 bg-border",
            tone === "primary" && "bg-primary",
            tone === "warning" && "bg-amber-500",
            tone === "danger" && "bg-red-500",
          )}
        />
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <div
            className={cn(
            "grid size-10 place-items-center rounded-xl bg-muted text-muted-foreground ring-1 ring-inset ring-border/70",
              tone === "primary" && "bg-accent text-primary ring-primary/10",
              tone === "warning" && "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
              tone === "danger" && "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300",
            )}
          >
            <Icon className="size-4" />
          </div>
        </div>
        <p className="mt-5 text-3xl font-semibold tracking-[-0.04em] text-foreground">{value}</p>
        <p className="mt-1 text-xs text-muted-foreground">{helper}</p>
      </CardContent>
    </Card>
  );
}

function NotificationPanel({
  lowStockCount,
  expiryCount,
}: {
  lowStockCount: number;
  expiryCount: number;
}) {
  const t = useTranslations();
  const total = lowStockCount + expiryCount;

  return (
    <Card
      className={cn(
        "overflow-hidden shadow-[0_14px_32px_-28px_oklch(0.25_0.08_165_/_0.55)]",
        total > 0
          ? "border-amber-200 bg-[linear-gradient(100deg,oklch(0.985_0.025_85),oklch(1_0_0))] dark:border-amber-500/30 dark:bg-[linear-gradient(100deg,oklch(0.27_0.045_85),oklch(0.205_0.022_252))]"
          : "border-emerald-200 bg-[linear-gradient(100deg,oklch(0.98_0.02_165),oklch(1_0_0))] dark:border-emerald-500/30 dark:bg-[linear-gradient(100deg,oklch(0.25_0.045_165),oklch(0.205_0.022_252))]",
      )}
    >
      <CardContent className="flex gap-4 p-5 sm:p-6">
        <div
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-full",
            total > 0
              ? "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
              : "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
          )}
        >
          <Bell className="size-5" />
        </div>
        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-semibold">
              {total > 0
                ? t("inventoryAlertCount", { count: total })
                : t("noInventoryAlerts")}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {total > 0
                ? t("inventoryAlertSummary", { low: lowStockCount, expiry: expiryCount })
                : t("stockLevelsAndExpiryDatesAreWithin")}
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/medicines">{t("reviewMedicines")}</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function SectionCard({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card className="overflow-hidden border-border/80 bg-card shadow-[0_14px_34px_-30px_oklch(0.25_0.08_165_/_0.62)]">
      <div className="flex flex-col gap-3 border-b border-border/70 bg-muted/25 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-semibold tracking-[-0.02em]">{title}</h2>
          <p className="mt-1 text-xs text-muted-foreground">{description}</p>
        </div>
        {action}
      </div>
      <CardContent className="p-5 sm:p-6">{children}</CardContent>
    </Card>
  );
}

function RecentSalesCard({
  sales,
  currencyCode,
  isCashier,
}: {
  sales: DashboardSale[];
  currencyCode: string;
  isCashier: boolean;
}) {
  const f = useDisplayFormatter();
  const t = useTranslations();
  return (
    <SectionCard
      title={t("recentSales")}
      description={
        isCashier ? t("yourLatestCompletedSales2") : t("latestCompletedTransactions")
      }
      action={
        <Button asChild variant="ghost" size="sm">
          <Link href="/sales">
            {t("viewSales")}
            <ArrowRight className="size-4" />
          </Link>
        </Button>
      }
    >
      {sales.length === 0 ? (
        <CompactEmptyState
          icon={ReceiptText}
          title={t("noRecentSales")}
          description={t("completedTransactionsWillAppearHere")}
        />
      ) : (
        <div className="divide-y divide-border/70">
          {sales.map((sale) => (
            <div
              key={sale.id}
              className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{sale.sale_number}</p>
                <p className="mt-0.5 text-xs capitalize text-muted-foreground">
                  {t(sale.payment_method)}
                  {sale.completed_at
                    ? ` · ${f.dateTime(new Date(sale.completed_at), "shortDateTime")}`
                    : ""}
                </p>
              </div>
              <p className="whitespace-nowrap text-sm font-semibold">
                {currencyCode} {f.number(sale.total_amount, "amount")}
              </p>
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  );
}

function LowStockCard({ alerts }: { alerts: LowStockAlert[] }) {
  const f = useDisplayFormatter();
  const t = useTranslations();
  return (
    <SectionCard
      title={t("lowStockItems")}
      description={t("activeMedicinesAtOrBelowTheirReorder")}
      action={<Badge variant="secondary">{f.number(alerts.length)}</Badge>}
    >
      {alerts.length === 0 ? (
        <CompactEmptyState
          icon={PackageX}
          title={t("stockLevelsLookGood")}
          description={t("noActiveMedicinesAreBelowTheirReorder")}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border/80 bg-background/40">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("medicine")}</TableHead>
                <TableHead className="text-end">{t("available")}</TableHead>
                <TableHead className="text-end">{t("reorderAt")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {alerts.slice(0, 6).map((alert) => (
                <TableRow key={alert.medicineId}>
                  <TableCell>
                    <Link href="/medicines" className="font-medium transition-colors hover:text-primary">
                      {alert.brandName}
                    </Link>
                    {alert.genericName ? (
                      <p className="text-xs text-muted-foreground">
                        {alert.genericName}
                      </p>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-end">
                    <Badge className="border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-200 dark:hover:bg-amber-500/15">
                      {f.number(alert.saleableStock)} {alert.unit}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-end">
                    {f.number(alert.reorderThreshold)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </SectionCard>
  );
}

function ExpiryWarningsCard({
  alerts,
  expiryWindow,
  onWindowChange,
}: {
  alerts: ExpiryAlert[];
  expiryWindow: ExpiryWindow;
  onWindowChange: (window: ExpiryWindow) => void;
}) {
  const f = useDisplayFormatter();
  const t = useTranslations();
  return (
    <SectionCard
      title={t("expiryWarnings")}
      description={t("stockedBatchesAlreadyExpiredOrApproachingExpiry")}
      action={
        <Select
          value={`${expiryWindow}`}
          onValueChange={(value) => onWindowChange(Number(value) as ExpiryWindow)}
        >
          <SelectTrigger className="w-32" aria-label={t("expiryWarningWindow")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="30">{t("30Days")}</SelectItem>
            <SelectItem value="60">{t("60Days")}</SelectItem>
            <SelectItem value="90">{t("90Days")}</SelectItem>
          </SelectContent>
        </Select>
      }
    >
      {alerts.length === 0 ? (
        <CompactEmptyState
          icon={CalendarClock}
          title={t("noExpiryWarningsWithinDays", { v0: expiryWindow })}
          description={t("stockedBatchesWithinThisWindowWillAppear")}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border/80 bg-background/40">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("medicineBatch")}</TableHead>
                <TableHead>{t("expiry")}</TableHead>
                <TableHead className="text-end">{t("quantity")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {alerts.slice(0, 6).map((alert) => (
                <TableRow key={alert.batchId}>
                  <TableCell>
                    <p className="font-medium">{alert.brandName}</p>
                    <p className="text-xs text-muted-foreground">
                      {t("batch")} {alert.batchNumber}
                    </p>
                  </TableCell>
                  <TableCell>
                    <p>
                      {f.dateTime(new Date(`${alert.expiryDate}T00:00:00Z`), "dateOnly")}
                    </p>
                    <p
                      className={cn(
                        "text-xs",
                        alert.daysUntilExpiry < 0
                          ? "text-destructive"
                          : "text-muted-foreground",
                      )}
                    >
                      {getExpiryLabel(t, alert.daysUntilExpiry)}
                    </p>
                  </TableCell>
                  <TableCell className="text-end">
                    {f.number(alert.currentQuantity)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </SectionCard>
  );
}

function getExpiryLabel(t: (key: string, values?: Record<string, string | number>) => string, days: number) {
  if (days < 0) return t("expiredDaysAgo", { v0: Math.abs(days) });
  if (days === 0) return t("expiresToday");
  return t("daysRemaining", { count: days });
}

function CompactEmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof AlertTriangle;
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-52 flex-col items-center justify-center rounded-xl border border-dashed border-border/90 bg-muted/20 p-6 text-center">
      <div className="grid size-10 place-items-center rounded-full bg-muted text-muted-foreground">
        <Icon className="size-5" />
      </div>
      <p className="mt-3 text-sm font-semibold">{title}</p>
      <p className="mt-1 max-w-sm text-xs text-muted-foreground">
        {description}
      </p>
    </div>
  );
}
