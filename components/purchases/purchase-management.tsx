"use client";

import { useDisplayFormatter } from "@/i18n/use-display-formatter";
import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ClipboardList,
  Eye,
  PackageCheck,
  Plus,
  Truck,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useDeferredValue, useMemo, useState } from "react";
import { toast } from "sonner";
import { PurchaseOrderDetailsDialog, StatusBadge } from "@/components/purchases/purchase-order-details-dialog";
import { PurchaseOrderFormDialog } from "@/components/purchases/purchase-order-form-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import {
  ListPagination,
  ListSearchInput,
  ListLoadingState,
  paginateItems,
} from "@/components/shared/list-controls";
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
import {
  createPurchaseOrder,
  getPurchasesPageData,
  receivePurchaseOrder,
  setPurchaseOrderStatus,
} from "@/lib/purchases/api";
import { getUserErrorMessage } from "@/lib/errors";
import type {
  PurchaseDeliveryFormValues,
  PurchaseOrderFormValues,
} from "@/lib/purchases/schema";
import type { PurchaseOrderDetail } from "@/lib/purchases/types";

const queryKey = ["purchases"] as const;
type StatusFilter =
  | "all"
  | "draft"
  | "ordered"
  | "received"
  | "cancelled";
type SortOption = "newest" | "oldest" | "value-high" | "value-low";

export function PurchaseManagement() {
  const f = useDisplayFormatter();
  const t = useTranslations();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(() => searchParams.get("search") ?? "");
  const deferredSearch = useDeferredValue(search);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<SortOption>("newest");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [formOpen, setFormOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] =
    useState<PurchaseOrderDetail | null>(null);

  const purchasesQuery = useQuery({
    queryKey,
    queryFn: getPurchasesPageData,
  });

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey }),
      queryClient.invalidateQueries({ queryKey: ["suppliers"] }),
      queryClient.invalidateQueries({ queryKey: ["medicine-catalog"] }),
      queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      queryClient.invalidateQueries({ queryKey: ["sales-page"] }),
      queryClient.invalidateQueries({ queryKey: ["reports"] }),
      queryClient.invalidateQueries({ queryKey: ["global-search"] }),
    ]);
  };

  const createMutation = useMutation({
    mutationFn: createPurchaseOrder,
    onSuccess: async () => {
      await refresh();
      setFormOpen(false);
      toast.success(t("purchaseOrderDraftCreated"));
    },
    onError: (error) => toast.error(getUserErrorMessage(t, error)),
  });

  const statusMutation = useMutation({
    mutationFn: ({
      orderId,
      status,
    }: {
      orderId: string;
      status: "ordered" | "cancelled";
    }) => setPurchaseOrderStatus(orderId, status),
    onSuccess: async (_, variables) => {
      await refresh();
      setSelectedOrder(null);
      toast.success(
        variables.status === "ordered"
          ? t("purchaseOrderMarkedAsOrdered")
          : t("purchaseOrderCancelled"),
      );
    },
    onError: (error) => toast.error(getUserErrorMessage(t, error)),
  });

  const receiveMutation = useMutation({
    mutationFn: ({
      orderId,
      values,
    }: {
      orderId: string;
      values: PurchaseDeliveryFormValues;
    }) => receivePurchaseOrder(orderId, values),
    onSuccess: async () => {
      await refresh();
      setSelectedOrder(null);
      toast.success(t("deliveryConfirmedAndInventoryStockIncreased"));
    },
    onError: (error) => {
      toast.error(getUserErrorMessage(t, error));
      purchasesQuery.refetch();
    },
  });

  const filteredOrders = useMemo(() => {
    const term = deferredSearch.trim().toLowerCase();
    const matches = (purchasesQuery.data?.orders ?? []).filter((order) => {
      const matchesStatus =
        statusFilter === "all" || order.status === statusFilter;
      const matchesSearch =
        !term ||
        order.order_number.toLowerCase().includes(term) ||
        order.supplier?.name.toLowerCase().includes(term) ||
        order.items.some((item) =>
          item.medicine?.brand_name.toLowerCase().includes(term),
        );
      return matchesStatus && matchesSearch;
    });
    return matches.sort((a, b) => {
      if (sort === "oldest") return a.created_at.localeCompare(b.created_at);
      if (sort === "value-high") return b.total_amount - a.total_amount;
      if (sort === "value-low") return a.total_amount - b.total_amount;
      return b.created_at.localeCompare(a.created_at);
    });
  }, [deferredSearch, purchasesQuery.data?.orders, sort, statusFilter]);
  const paginatedOrders = paginateItems(filteredOrders, page, pageSize);

  if (purchasesQuery.isLoading) return <ListLoadingState />;
  if (purchasesQuery.isError || !purchasesQuery.data) {
    return (
      <ErrorState
        title={t("purchaseOrdersCouldNotBeLoaded")}
        message={getUserErrorMessage(
          t,
          purchasesQuery.error,
          t("purchaseDataIsUnavailable"),
        )}
        onRetry={() => purchasesQuery.refetch()}
      />
    );
  }

  const { orders, suppliers, medicines, currencyCode } = purchasesQuery.data;
  const orderedCount = orders.filter((order) => order.status === "ordered").length;
  const deliveredCount = orders.filter(
    (order) => order.status === "received",
  ).length;
  const canCreate =
    suppliers.some((supplier) => supplier.is_active) &&
    medicines.some((medicine) => medicine.status === "active");
  const actionPending =
    statusMutation.isPending || receiveMutation.isPending;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("purchaseOrders2")}
        description={t("orderMedicineFromSuppliersAndReceiveIt")}
        action={
          <Button onClick={() => setFormOpen(true)} disabled={!canCreate}>
            <Plus className="size-4" />
            {t("createOrder")}
          </Button>
        }
      />

      {!canCreate ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          {t("addAnActiveSupplierAndAtLeast")}
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <Summary icon={ClipboardList} label={t("allOrders")} value={orders.length} />
        <Summary icon={Truck} label={t("awaitingDelivery")} value={orderedCount} />
        <Summary icon={PackageCheck} label={t("delivered")} value={deliveredCount} />
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="grid gap-3 border-b p-4 md:grid-cols-[minmax(0,1fr)_12rem_12rem]">
            <ListSearchInput
              value={search}
              onChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder={t("searchOrderNumberSupplierOrMedicine")}
              label={t("searchPurchaseOrders")}
            />
            <Select
              value={statusFilter}
              onValueChange={(value: StatusFilter) => {
                setStatusFilter(value);
                setPage(1);
              }}
            >
              <SelectTrigger aria-label={t("purchaseOrderStatusFilter")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("allStatuses")}</SelectItem>
                <SelectItem value="draft">{t("draft")}</SelectItem>
                <SelectItem value="ordered">{t("ordered")}</SelectItem>
                <SelectItem value="received">{t("delivered")}</SelectItem>
                <SelectItem value="cancelled">{t("cancelled")}</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={sort}
              onValueChange={(value: SortOption) => {
                setSort(value);
                setPage(1);
              }}
            >
              <SelectTrigger aria-label={t("sortPurchaseOrders")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">{t("newestFirst")}</SelectItem>
                <SelectItem value="oldest">{t("oldestFirst")}</SelectItem>
                <SelectItem value="value-high">{t("highestValue")}</SelectItem>
                <SelectItem value="value-low">{t("lowestValue")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title={orders.length === 0 ? t("noPurchaseOrdersYet") : t("noOrdersFound")}
                description={
                  orders.length === 0
                    ? t("createADraftOrderWhenStockNeeds")
                    : t("tryAnotherSearchOrStatusFilter")
                }
                action={
                  orders.length === 0 && canCreate ? (
                    <Button onClick={() => setFormOpen(true)}>
                      <Plus className="size-4" />
                      {t("createOrder")}
                    </Button>
                  ) : null
                }
              />
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("order")}</TableHead>
                      <TableHead>{t("supplier")}</TableHead>
                      <TableHead>{t("status")}</TableHead>
                      <TableHead>{t("created")}</TableHead>
                      <TableHead>{t("items")}</TableHead>
                      <TableHead className="text-end">{t("total")}</TableHead>
                      <TableHead className="text-end">{t("details")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedOrders.items.map((order) => (
                      <TableRow key={order.id}>
                        <TableCell className="font-medium">
                          {order.order_number}
                        </TableCell>
                        <TableCell>{order.supplier?.name ?? t("unknown")}</TableCell>
                        <TableCell><StatusBadge status={order.status} /></TableCell>
                        <TableCell>
                          {f.dateTime(new Date(order.created_at), "date")}
                        </TableCell>
                        <TableCell>
                          {t("purchaseCounts", { medicines: order.items.length, units: order.totalUnits })}
                        </TableCell>
                        <TableCell className="text-end font-semibold">
                          {currencyCode} {f.number(order.total_amount, "amount")}
                        </TableCell>
                        <TableCell className="text-end">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedOrder(order)}
                          >
                            <Eye className="size-4" />
                            {t("view2")}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="divide-y md:hidden">
                {paginatedOrders.items.map((order) => (
                  <button
                    type="button"
                    key={order.id}
                    className="w-full p-4 text-start hover:bg-muted/40"
                    onClick={() => setSelectedOrder(order)}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">{order.order_number}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {order.supplier?.name ?? t("unknownSupplier")}
                        </p>
                      </div>
                      <StatusBadge status={order.status} />
                    </div>
                    <div className="mt-4 flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        {t("unitCount", { count: order.totalUnits })}
                      </span>
                      <span className="font-semibold">
                        {currencyCode} {f.number(order.total_amount, "amount")}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
              <ListPagination
                page={paginatedOrders.page}
                pageSize={pageSize}
                totalItems={filteredOrders.length}
                onPageChange={setPage}
                onPageSizeChange={(value) => {
                  setPageSize(value);
                  setPage(1);
                }}
              />
            </>
          )}
        </CardContent>
      </Card>

      <PurchaseOrderFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        suppliers={suppliers}
        medicines={medicines}
        currencyCode={currencyCode}
        isPending={createMutation.isPending}
        onSubmit={(values: PurchaseOrderFormValues) =>
          createMutation.mutate(values)
        }
      />
      <PurchaseOrderDetailsDialog
        order={selectedOrder}
        currencyCode={currencyCode}
        open={selectedOrder !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedOrder(null);
        }}
        isPending={actionPending}
        onStatusChange={(status) => {
          if (selectedOrder) {
            statusMutation.mutate({ orderId: selectedOrder.id, status });
          }
        }}
        onReceive={(values) => {
          if (selectedOrder) {
            receiveMutation.mutate({ orderId: selectedOrder.id, values });
          }
        }}
      />
    </div>
  );
}

function Summary({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Truck;
  label: string;
  value: number;
}) {
  const f = useDisplayFormatter();
  return (
    <div className="flex items-center gap-4 rounded-xl border bg-card p-4 shadow-sm">
      <div className="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary">
        <Icon className="size-5" />
      </div>
      <div>
        <p className="text-2xl font-semibold tracking-tight">{f.number(value)}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}
