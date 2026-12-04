"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import {
  History,
  LoaderCircle,
  Minus,
  PackageOpen,
  Plus,
  ReceiptText,
  Search,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import {
  useDeferredValue,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { toast } from "sonner";
import { ReceiptDialog } from "@/components/sales/receipt-dialog";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { PageHeader } from "@/components/shared/page-header";
import {
  ListPagination,
  ListSearchInput,
  paginateItems,
} from "@/components/shared/list-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  completeSale,
  estimateMedicineTotal,
  getPosData,
  getSalesHistory,
} from "@/lib/sales/api";
import type { AppRole } from "@/lib/auth/types";
import { getUserErrorMessage } from "@/lib/errors";
import type {
  CartItem,
  PosMedicineOption,
  SaleHistoryDetail,
  SaleReceipt,
  SalesHistoryData,
} from "@/lib/sales/types";
import { cn } from "@/lib/utils";

const posQueryKey = ["sales-pos"] as const;
const salesHistoryQueryKey = ["sales-history"] as const;
const dateTimeFormatter = new Intl.DateTimeFormat("en", {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

type View = "pos" | "history";

export function PosPage({ role }: { role: AppRole }) {
  const searchParams = useSearchParams();
  const initialRecordSearch = searchParams.get("search") ?? "";
  const queryClient = useQueryClient();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [view, setView] = useState<View>(
    initialRecordSearch ? "history" : "pos",
  );
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<
    "cash" | "card" | "other"
  >("cash");
  const [receipt, setReceipt] = useState<SaleReceipt | null>(null);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  const posQuery = useQuery({
    queryKey: posQueryKey,
    queryFn: getPosData,
  });
  const historyQuery = useQuery({
    queryKey: salesHistoryQueryKey,
    queryFn: getSalesHistory,
    enabled: view === "history",
  });

  const focusSearch = useCallback(() => {
    window.requestAnimationFrame(() => searchInputRef.current?.focus());
  }, []);

  useEffect(() => {
    if (
      posQuery.isSuccess &&
      view === "pos" &&
      !receipt &&
      !mobileCartOpen
    ) {
      focusSearch();
    }
  }, [focusSearch, mobileCartOpen, posQuery.isSuccess, receipt, view]);

  const completionMutation = useMutation({
    mutationFn: completeSale,
    onSuccess: async (completedReceipt) => {
      setReceipt(completedReceipt);
      setCart([]);
      setDiscount(0);
      setPaymentMethod("cash");
      setSearch("");
      setMobileCartOpen(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: posQueryKey }),
        queryClient.invalidateQueries({ queryKey: salesHistoryQueryKey }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["medicine-catalog"] }),
        queryClient.invalidateQueries({ queryKey: ["reports"] }),
        queryClient.invalidateQueries({ queryKey: ["global-search"] }),
      ]);
      toast.success(`Sale ${completedReceipt.sale_number} completed.`);
    },
    onError: (error) => {
      toast.error(
        getUserErrorMessage(error, "The sale could not be completed."),
      );
      posQuery.refetch();
    },
  });

  const medicines = useMemo(
    () => posQuery.data?.medicines ?? [],
    [posQuery.data?.medicines],
  );
  const medicineMap = useMemo(
    () => new Map(medicines.map((medicine) => [medicine.id, medicine])),
    [medicines],
  );
  const filteredMedicines = useMemo(() => {
    const term = deferredSearch.trim().toLowerCase();
    if (!term) return medicines.filter((medicine) => medicine.availableStock > 0);

    return medicines.filter(
      (medicine) =>
        medicine.availableStock > 0 &&
        (medicine.brand_name.toLowerCase().includes(term) ||
          medicine.generic_name?.toLowerCase().includes(term) ||
          medicine.barcode?.toLowerCase().includes(term) ||
          medicine.sku?.toLowerCase().includes(term)),
    );
  }, [deferredSearch, medicines]);

  const subtotal = useMemo(
    () => cart.reduce((total, item) => total + item.estimatedLineTotal, 0),
    [cart],
  );
  const safeDiscount = Math.min(Math.max(discount, 0), subtotal);
  const total = Math.round((subtotal - safeDiscount) * 100) / 100;

  function addMedicine(medicine: PosMedicineOption) {
    const existingQuantity =
      cart.find((item) => item.medicineId === medicine.id)?.quantity ?? 0;
    if (existingQuantity >= medicine.availableStock) {
      toast.error(`Only ${medicine.availableStock} ${medicine.unit} available.`);
      return false;
    }

    setCart((currentCart) => {
      const existing = currentCart.find(
        (item) => item.medicineId === medicine.id,
      );
      const nextQuantity = (existing?.quantity ?? 0) + 1;

      if (nextQuantity > medicine.availableStock) {
        toast.error(`Only ${medicine.availableStock} ${medicine.unit} available.`);
        return currentCart;
      }

      const estimatedLineTotal = estimateMedicineTotal(
        medicine,
        nextQuantity,
      );
      if (existing) {
        return currentCart.map((item) =>
          item.medicineId === medicine.id
            ? {
                ...item,
                quantity: nextQuantity,
                estimatedLineTotal,
                estimatedUnitPrice: estimatedLineTotal / nextQuantity,
              }
            : item,
        );
      }

      return [
        ...currentCart,
        {
          medicineId: medicine.id,
          brandName: medicine.brand_name,
          genericName: medicine.generic_name,
          unit: medicine.unit,
          quantity: 1,
          availableStock: medicine.availableStock,
          estimatedUnitPrice: estimatedLineTotal,
          estimatedLineTotal,
        },
      ];
    });
    return true;
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter") return;

    const barcode = search.trim().toLowerCase();
    if (!barcode) return;
    event.preventDefault();

    const exactMatches = medicines.filter(
      (medicine) => medicine.barcode?.trim().toLowerCase() === barcode,
    );

    if (exactMatches.length === 0) {
      toast.error("No medicine matches this barcode.");
      return;
    }
    if (exactMatches.length > 1) {
      toast.error("This barcode is assigned to more than one medicine.");
      return;
    }

    const medicine = exactMatches[0];
    if (medicine.availableStock <= 0) {
      toast.error(`${medicine.brand_name} has no saleable stock.`);
      return;
    }

    if (addMedicine(medicine)) {
      setSearch("");
      focusSearch();
    }
  }

  function updateQuantity(medicineId: string, quantity: number) {
    const medicine = medicineMap.get(medicineId);
    if (!medicine) return;
    if (quantity <= 0) {
      setCart((current) =>
        current.filter((item) => item.medicineId !== medicineId),
      );
      return;
    }
    if (quantity > medicine.availableStock) {
      toast.error(`Only ${medicine.availableStock} ${medicine.unit} available.`);
      return;
    }

    const estimatedLineTotal = estimateMedicineTotal(medicine, quantity);
    setCart((current) =>
      current.map((item) =>
        item.medicineId === medicineId
          ? {
              ...item,
              quantity,
              availableStock: medicine.availableStock,
              estimatedLineTotal,
              estimatedUnitPrice: estimatedLineTotal / quantity,
            }
          : item,
      ),
    );
  }

  function handleDiscount(value: string) {
    const parsed = Number(value);
    setDiscount(Number.isFinite(parsed) ? Math.max(parsed, 0) : 0);
  }

  function submitSale() {
    if (cart.length === 0) {
      toast.error("Add at least one medicine to the cart.");
      return;
    }
    if (discount > subtotal) {
      toast.error("Discount cannot be greater than the subtotal.");
      return;
    }

    completionMutation.mutate({
      items: cart.map((item) => ({
        medicineId: item.medicineId,
        quantity: item.quantity,
      })),
      discount: safeDiscount,
      paymentMethod,
    });
  }

  if (posQuery.isLoading) return <LoadingState />;
  if (posQuery.isError || !posQuery.data) {
    return (
      <ErrorState
        title="Sales could not be loaded"
        message={getUserErrorMessage(posQuery.error, "The POS is unavailable.")}
        onRetry={() => posQuery.refetch()}
      />
    );
  }

  const { settings } = posQuery.data;
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  function showPos() {
    setView("pos");
    focusSearch();
  }

  function startNextSale() {
    setReceipt(null);
    setCart([]);
    setDiscount(0);
    setPaymentMethod("cash");
    setSearch("");
    setMobileCartOpen(false);
    showPos();
  }

  return (
    <div className={cn("space-y-6", view === "pos" && "pb-24 xl:pb-0")}>
      <PageHeader
        title={role === "cashier" ? "New Sale" : "Sales & POS"}
        description={
          role === "cashier"
            ? "Scan or search medicines, review the cart, and complete the sale."
            : "Search medicines, build a cart, and complete a sale."
        }
        action={
          <div className="flex rounded-lg border bg-card p-1">
            <ViewButton
              active={view === "pos"}
              onClick={showPos}
              icon={ShoppingCart}
              label="New sale"
            />
            <ViewButton
              active={view === "history"}
              onClick={() => setView("history")}
              icon={History}
              label="History"
            />
          </div>
        }
      />

      {view === "pos" ? (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(22rem,0.65fr)]">
          <Card>
            <CardContent className="p-0">
              <div className="border-b p-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    ref={searchInputRef}
                    aria-label="Search saleable medicines"
                    className="h-11 pl-9"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    onKeyDown={handleSearchKeyDown}
                    placeholder="Search medicine, barcode, or SKU"
                  />
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  Barcode scanner: scan the exact barcode and press Enter.
                </p>
              </div>

              {filteredMedicines.length === 0 ? (
                <div className="flex min-h-80 flex-col items-center justify-center p-8 text-center">
                  <PackageOpen className="size-9 text-muted-foreground" />
                  <p className="mt-4 font-semibold">
                    {medicines.length === 0
                      ? "No medicines in the catalog"
                      : "No saleable medicine found"}
                  </p>
                  <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                    {medicines.length === 0
                      ? "Add medicines and receive inventory before creating a sale."
                      : "Try another search or confirm that stock is available and not expired."}
                  </p>
                </div>
              ) : (
                <div className="grid gap-3 p-4 sm:grid-cols-2 2xl:grid-cols-3">
                  {filteredMedicines.map((medicine) => {
                    const cartQuantity =
                      cart.find((item) => item.medicineId === medicine.id)
                        ?.quantity ?? 0;
                    return (
                      <div
                        key={medicine.id}
                        className="overflow-hidden rounded-xl border bg-background transition hover:border-primary/50 hover:shadow-sm focus-within:border-primary/50"
                      >
                        <button
                          type="button"
                          className="w-full p-4 text-left disabled:cursor-not-allowed disabled:opacity-60"
                          onClick={() => addMedicine(medicine)}
                          disabled={cartQuantity >= medicine.availableStock}
                          aria-label={`Add ${medicine.brand_name} to sale`}
                        >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate font-semibold">
                              {medicine.brand_name}
                            </p>
                            <p className="mt-1 truncate text-xs text-muted-foreground">
                              {[medicine.generic_name, medicine.strength]
                                .filter(Boolean)
                                .join(" · ") || medicine.dosage_form}
                            </p>
                          </div>
                          {cartQuantity > 0 ? (
                            <Badge>{cartQuantity} in cart</Badge>
                          ) : null}
                        </div>
                        <div className="mt-5 flex items-end justify-between gap-3">
                          <div>
                            <p className="text-xs text-muted-foreground">
                              Available
                            </p>
                            <p className="text-sm font-medium">
                              {medicine.availableStock} {medicine.unit}
                            </p>
                          </div>
                          <p className="font-semibold text-primary">
                            {settings.currencyCode}{" "}
                            {medicine.displayPrice.toFixed(2)}
                          </p>
                        </div>
                        </button>
                        <div className="flex items-center justify-between border-t bg-muted/30 px-3 py-2">
                          <span className="text-xs font-medium text-muted-foreground">
                            Quantity
                          </span>
                          <div className="flex items-center gap-1">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="size-8"
                              disabled={cartQuantity === 0}
                              onClick={() =>
                                updateQuantity(medicine.id, cartQuantity - 1)
                              }
                              aria-label={`Remove one ${medicine.brand_name} from sale`}
                            >
                              <Minus className="size-3.5" />
                            </Button>
                            <span
                              className="min-w-8 text-center text-sm font-semibold tabular-nums"
                              aria-live="polite"
                            >
                              {cartQuantity}
                            </span>
                            <Button
                              type="button"
                              size="icon"
                              className="size-8"
                              disabled={
                                cartQuantity >= medicine.availableStock
                              }
                              onClick={() => addMedicine(medicine)}
                              aria-label={`Add one ${medicine.brand_name} to sale`}
                            >
                              <Plus className="size-3.5" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="hidden xl:block">
            <CartPanel
              cart={cart}
              currencyCode={settings.currencyCode}
              subtotal={subtotal}
              discount={discount}
              total={total}
              paymentMethod={paymentMethod}
              isPending={completionMutation.isPending}
              onQuantityChange={updateQuantity}
              onRemove={(medicineId) =>
                setCart((current) =>
                  current.filter((item) => item.medicineId !== medicineId),
                )
              }
              onDiscountChange={handleDiscount}
              onPaymentMethodChange={setPaymentMethod}
              onComplete={submitSale}
            />
          </div>
        </div>
      ) : (
        <SalesHistoryState
          query={historyQuery}
          currencyCode={settings.currencyCode}
          onView={(sale) => setReceipt(historyToReceipt(sale))}
          initialSearch={initialRecordSearch}
        />
      )}

      {view === "pos" ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(15,23,42,0.08)] lg:left-64 xl:hidden">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">
                {cartItemCount} item{cartItemCount === 1 ? "" : "s"}
              </p>
              <p className="truncate text-lg font-semibold">
                {settings.currencyCode} {total.toFixed(2)}
              </p>
            </div>
            <Button
              className="min-w-32"
              onClick={() => setMobileCartOpen(true)}
            >
              <ShoppingCart className="size-4" />
              {cart.length === 0 ? "View cart" : "Checkout"}
            </Button>
          </div>
        </div>
      ) : null}

      <Dialog open={mobileCartOpen} onOpenChange={setMobileCartOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto p-0 sm:max-w-lg xl:hidden">
          <DialogHeader className="sr-only">
            <DialogTitle>Current sale</DialogTitle>
            <DialogDescription>
              Review quantities, payment, discount, and total.
            </DialogDescription>
          </DialogHeader>
          <CartPanel
            embedded
            cart={cart}
            currencyCode={settings.currencyCode}
            subtotal={subtotal}
            discount={discount}
            total={total}
            paymentMethod={paymentMethod}
            isPending={completionMutation.isPending}
            onQuantityChange={updateQuantity}
            onRemove={(medicineId) =>
              setCart((current) =>
                current.filter((item) => item.medicineId !== medicineId),
              )
            }
            onDiscountChange={handleDiscount}
            onPaymentMethodChange={setPaymentMethod}
            onComplete={submitSale}
          />
        </DialogContent>
      </Dialog>

      <ReceiptDialog
        receipt={receipt}
        settings={settings}
        open={receipt !== null}
        onStartNextSale={startNextSale}
        onOpenChange={(open) => {
          if (!open) {
            setReceipt(null);
            if (view === "pos") focusSearch();
          }
        }}
      />
    </div>
  );
}

function CartPanel({
  embedded = false,
  cart,
  currencyCode,
  subtotal,
  discount,
  total,
  paymentMethod,
  isPending,
  onQuantityChange,
  onRemove,
  onDiscountChange,
  onPaymentMethodChange,
  onComplete,
}: {
  embedded?: boolean;
  cart: CartItem[];
  currencyCode: string;
  subtotal: number;
  discount: number;
  total: number;
  paymentMethod: "cash" | "card" | "other";
  isPending: boolean;
  onQuantityChange: (medicineId: string, quantity: number) => void;
  onRemove: (medicineId: string) => void;
  onDiscountChange: (value: string) => void;
  onPaymentMethodChange: (method: "cash" | "card" | "other") => void;
  onComplete: () => void;
}) {
  return (
    <Card
      className={cn(
        "xl:sticky xl:top-24",
        embedded && "border-0 shadow-none",
      )}
    >
      <div className="flex items-center justify-between border-b px-5 py-4">
        <div>
          <h2 className="font-semibold">Current sale</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {cart.length} medicine{cart.length === 1 ? "" : "s"}
          </p>
        </div>
        <ShoppingCart className="size-5 text-primary" />
      </div>
      <CardContent className="p-5">
        {cart.length === 0 ? (
          <div className="flex min-h-48 flex-col items-center justify-center rounded-lg border border-dashed text-center">
            <ShoppingCart className="size-8 text-muted-foreground" />
            <p className="mt-3 text-sm font-semibold">Cart is empty</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Select a medicine to add it.
            </p>
          </div>
        ) : (
          <div className="max-h-[42vh] space-y-4 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div key={item.medicineId} className="rounded-lg border p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {item.brandName}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {item.genericName ?? `${item.availableStock} ${item.unit} available`}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground hover:text-destructive"
                    onClick={() => onRemove(item.medicineId)}
                    aria-label={`Remove ${item.brandName} from cart`}
                    title="Remove item"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="flex items-center rounded-md border">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 rounded-r-none"
                      aria-label={`Decrease ${item.brandName} quantity`}
                      onClick={() =>
                        onQuantityChange(item.medicineId, item.quantity - 1)
                      }
                    >
                      <Minus className="size-3.5" />
                    </Button>
                    <Input
                      className="h-8 w-12 rounded-none border-y-0 text-center shadow-none"
                      type="number"
                      min="1"
                      max={item.availableStock}
                      value={item.quantity}
                      aria-label={`${item.brandName} quantity`}
                      onChange={(event) =>
                        onQuantityChange(
                          item.medicineId,
                          Number(event.target.value),
                        )
                      }
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 rounded-l-none"
                      aria-label={`Increase ${item.brandName} quantity`}
                      onClick={() =>
                        onQuantityChange(item.medicineId, item.quantity + 1)
                      }
                      disabled={item.quantity >= item.availableStock}
                    >
                      <Plus className="size-3.5" />
                    </Button>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">
                      {currencyCode} {item.estimatedLineTotal.toFixed(2)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Avg. {item.estimatedUnitPrice.toFixed(2)} each
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-5 grid gap-4 border-t pt-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="sale-discount">Discount</Label>
              <Input
                id="sale-discount"
                type="number"
                min="0"
                max={subtotal}
                step="0.01"
                value={discount}
                onChange={(event) => onDiscountChange(event.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label>Payment</Label>
              <Select
                value={paymentMethod}
                onValueChange={onPaymentMethodChange}
              >
                <SelectTrigger aria-label="Payment method">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="card">Card</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2 rounded-lg bg-muted/50 p-4 text-sm">
            <SummaryRow
              label="Subtotal"
              value={`${currencyCode} ${subtotal.toFixed(2)}`}
            />
            <SummaryRow
              label="Discount"
              value={`-${currencyCode} ${Math.min(discount, subtotal).toFixed(2)}`}
            />
            <div className="flex justify-between border-t pt-3 text-lg font-bold">
              <span>Total</span>
              <span>
                {currencyCode} {total.toFixed(2)}
              </span>
            </div>
          </div>

          <Button
            className="h-12 text-base"
            disabled={cart.length === 0 || isPending || discount > subtotal}
            onClick={onComplete}
          >
            {isPending ? (
              <LoaderCircle className="size-5 animate-spin" />
            ) : (
              <ReceiptText className="size-5" />
            )}
            {isPending ? "Completing sale..." : "Complete sale"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function SalesHistoryState({
  query,
  currencyCode,
  onView,
  initialSearch,
}: {
  query: UseQueryResult<SalesHistoryData, Error>;
  currencyCode: string;
  onView: (sale: SaleHistoryDetail) => void;
  initialSearch: string;
}) {
  if (query.isLoading) return <LoadingState />;

  if (query.isError || !query.data) {
    return (
      <ErrorState
        title="Sales history could not be loaded"
        message={getUserErrorMessage(
          query.error,
          "Completed sales are unavailable.",
        )}
        onRetry={() => query.refetch()}
      />
    );
  }

  return (
    <SalesHistory
      sales={query.data.sales}
      currencyCode={currencyCode}
      onView={onView}
      initialSearch={initialSearch}
    />
  );
}

function SalesHistory({
  sales,
  currencyCode,
  onView,
  initialSearch,
}: {
  sales: SaleHistoryDetail[];
  currencyCode: string;
  onView: (sale: SaleHistoryDetail) => void;
  initialSearch: string;
}) {
  const [search, setSearch] = useState(initialSearch);
  const deferredSearch = useDeferredValue(search);
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filteredSales = useMemo(() => {
    const term = deferredSearch.trim().toLowerCase();
    return sales
      .filter((sale) => {
        const matchesSearch =
          !term ||
          sale.sale_number.toLowerCase().includes(term) ||
          sale.sellerName.toLowerCase().includes(term) ||
          sale.items.some(
            (item) =>
              item.medicine_name.toLowerCase().includes(term) ||
              item.batch_number.toLowerCase().includes(term),
          );
        const matchesPayment =
          paymentFilter === "all" || sale.payment_method === paymentFilter;
        return matchesSearch && matchesPayment;
      })
      .sort((a, b) => {
        const aDate = a.completed_at ?? a.created_at;
        const bDate = b.completed_at ?? b.created_at;
        if (sort === "oldest") return aDate.localeCompare(bDate);
        if (sort === "total-high") return b.total_amount - a.total_amount;
        return bDate.localeCompare(aDate);
      });
  }, [deferredSearch, paymentFilter, sales, sort]);
  const paginatedSales = paginateItems(filteredSales, page, pageSize);

  return (
    <Card>
      <CardContent className="p-0">
        <div className="grid gap-3 border-b p-4 md:grid-cols-[minmax(0,1fr)_10rem_11rem]">
          <ListSearchInput
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="Search receipt, seller, medicine, or batch"
            label="Search sales history"
          />
          <Select
            value={paymentFilter}
            onValueChange={(value) => {
              setPaymentFilter(value);
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Filter by payment method">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All payments</SelectItem>
              <SelectItem value="cash">Cash</SelectItem>
              <SelectItem value="card">Card</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={sort}
            onValueChange={(value) => {
              setSort(value);
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Sort sales history">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest first</SelectItem>
              <SelectItem value="oldest">Oldest first</SelectItem>
              <SelectItem value="total-high">Highest total</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {sales.length === 0 ? (
          <div className="flex min-h-80 flex-col items-center justify-center p-8 text-center">
            <History className="size-9 text-muted-foreground" />
            <p className="mt-4 font-semibold">No completed sales yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Completed sales and receipts will appear here.
            </p>
          </div>
        ) : filteredSales.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center p-8 text-center">
            <History className="size-9 text-muted-foreground" />
            <p className="mt-4 font-semibold">No matching sales found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Try a different receipt number, medicine, batch, or payment type.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Sale</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Sold by</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead>Items</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Receipt</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedSales.items.map((sale) => (
                    <TableRow key={sale.id}>
                      <TableCell className="font-medium">
                        {sale.sale_number}
                      </TableCell>
                      <TableCell>
                        {dateTimeFormatter.format(
                          new Date(sale.completed_at ?? sale.created_at),
                        )}
                      </TableCell>
                      <TableCell>{sale.sellerName}</TableCell>
                      <TableCell className="capitalize">
                        {sale.payment_method}
                      </TableCell>
                      <TableCell>
                        {sale.items.reduce(
                          (total, item) => total + item.quantity,
                          0,
                        )}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {currencyCode} {sale.total_amount.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onView(sale)}
                        >
                          <ReceiptText className="size-4" />
                          View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="divide-y md:hidden">
              {paginatedSales.items.map((sale) => (
                <button
                  type="button"
                  key={sale.id}
                  className="flex w-full items-center justify-between gap-4 p-4 text-left hover:bg-muted/40"
                  onClick={() => onView(sale)}
                >
                  <div>
                    <p className="font-medium">{sale.sale_number}</p>
                    <p className="mt-1 text-xs text-muted-foreground">Sold by {sale.sellerName}</p>
                    <p className="mt-1 text-xs capitalize text-muted-foreground">
                      {dateTimeFormatter.format(
                        new Date(sale.completed_at ?? sale.created_at),
                      )}{" "}
                      · {sale.payment_method}
                    </p>
                  </div>
                  <p className="font-semibold">
                    {currencyCode} {sale.total_amount.toFixed(2)}
                  </p>
                </button>
              ))}
            </div>
            <ListPagination
              page={paginatedSales.page}
              pageSize={pageSize}
              totalItems={filteredSales.length}
              itemLabel="sales"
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
  );
}

function ViewButton({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof ShoppingCart;
  label: string;
}) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex h-8 items-center gap-2 rounded-md px-3 text-sm font-medium transition",
        active
          ? "bg-primary text-primary-foreground shadow-sm"
          : "text-muted-foreground hover:text-foreground",
      )}
      onClick={onClick}
    >
      <Icon className="size-4" />
      {label}
    </button>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span>{value}</span>
    </div>
  );
}

function historyToReceipt(sale: SaleHistoryDetail): SaleReceipt {
  return {
    id: sale.id,
    sale_number: sale.sale_number,
    subtotal: sale.subtotal,
    discount_amount: sale.discount_amount,
    total_amount: sale.total_amount,
    payment_method: sale.payment_method,
    completed_at: sale.completed_at ?? sale.created_at,
    items: sale.items,
  };
}
