"use client";

import { useDisplayFormatter } from "@/i18n/use-display-formatter";
import { useLocale, useTranslations } from "next-intl";
import { Download, Plus, Printer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getDirection } from "@/i18n/locale";
import type { SaleReceipt } from "@/lib/sales/types";

type ReceiptSettings = {
  pharmacyName: string;
  phone: string | null;
  address: string | null;
  currencyCode: string;
  receiptFooter: string | null;
};

export function ReceiptDialog({
  receipt,
  settings,
  open,
  onOpenChange,
  onStartNextSale,
}: {
  receipt: SaleReceipt | null;
  settings: ReceiptSettings;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStartNextSale: () => void;
}) {
  const t = useTranslations();
  const f = useDisplayFormatter();
  const locale = useLocale();
  if (!receipt) return null;
  const activeReceipt = receipt;
  const dir = getDirection(locale);
  const money = (value: number) => `${settings.currencyCode} ${f.number(value, "amount")}`;
  const details = [
    { label: t("receipt"), value: receipt.sale_number },
    { label: t("date"), value: f.dateTime(new Date(receipt.completed_at), "dateTime") },
    { label: t("payment"), value: t(receipt.payment_method) },
  ];
  const items = receipt.items.map((item) => ({
    id: item.id,
    label: item.medicine_name ?? t("unknownMedicine"),
    value: money(item.line_total),
    batch: t("receiptItemBatch", {
      quantity: item.quantity,
      price: f.number(item.unit_price, "amount"),
      batch: `\u2068${item.batch_number ?? t("notRecorded")}\u2069`,
    }),
  }));
  const totals = [
    { label: t("subtotal"), value: money(receipt.subtotal) },
    { label: t("discount"), value: money(receipt.discount_amount) },
    { label: t("total"), value: money(receipt.total_amount) },
  ];

  async function downloadPdf() {
    try {
      const { downloadReceiptPdf } = await import("@/lib/sales/receipt-pdf");
      await downloadReceiptPdf({
        filename: activeReceipt.sale_number,
        direction: dir,
        identity: [settings.pharmacyName, settings.address, settings.phone],
        details,
        items,
        totals,
        footer: settings.receiptFooter,
      });
    } catch {
      toast.error(t("thePdfReceiptCouldNotBeGenerated"));
    }
  }

  async function printReceipt() {
    const printWindow = window.open("", "_blank", "width=420,height=720");
    if (!printWindow) {
      toast.error(t("allowPopUpsToPrintTheReceipt"));
      return;
    }

    printWindow.document.write(buildReceiptHtml(activeReceipt.sale_number, settings, locale, dir, details, items, totals));
    printWindow.document.close();
    await printWindow.document.fonts.ready;
    printWindow.focus();
    printWindow.print();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("saleCompleted2")}</DialogTitle>
          <DialogDescription>
            {t("receipt")} <bdi dir="ltr">{receipt.sale_number}</bdi>
          </DialogDescription>
        </DialogHeader>

        <div className="mx-auto w-full max-w-sm rounded-lg border bg-card p-5 text-sm text-card-foreground shadow-sm">
          <div className="text-center">
            <p className="text-lg font-bold">{settings.pharmacyName}</p>
            {settings.address ? (
              <p className="mt-1 text-xs text-muted-foreground"><bdi>{settings.address}</bdi></p>
            ) : null}
            {settings.phone ? (
              <p className="text-xs text-muted-foreground"><bdi dir="ltr">{settings.phone}</bdi></p>
            ) : null}
          </div>

          <div className="my-4 border-y border-dashed py-3 text-xs">
            {details.map((row) => <ReceiptRow key={row.label} {...row} />)}
          </div>

          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id}>
                <div className="flex justify-between gap-4 font-medium">
                  <bdi>{item.label}</bdi>
                  <bdi>{item.value}</bdi>
                </div>
                <p className="text-xs text-muted-foreground">{item.batch}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-2 border-t border-dashed pt-3">
            {totals.map((row, index) => (
              <ReceiptRow key={row.label} {...row} strong={index === totals.length - 1} />
            ))}
          </div>

          {settings.receiptFooter ? (
            <p className="mt-5 text-center text-xs text-muted-foreground">
              {settings.receiptFooter}
            </p>
          ) : null}
        </div>

        <DialogFooter className="gap-2 sm:flex-wrap">
          <div className="flex gap-2">
            <Button variant="outline" onClick={printReceipt}>
              <Printer className="size-4" />
              {t("print")}
            </Button>
            <Button variant="outline" onClick={downloadPdf}>
              <Download className="size-4" />
              PDF
            </Button>
          </div>
          <Button onClick={onStartNextSale}>
            <Plus className="size-4" />
            {t("startNextSale")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ReceiptRow({ label, value, strong }: ReceiptRowData & { strong?: boolean }) {
  return (
    <div className={strong ? "flex justify-between gap-4 text-base font-bold" : "flex justify-between gap-4"}>
      <span>{label}</span>
      <bdi className="text-end">{value}</bdi>
    </div>
  );
}

type ReceiptRowData = { label: string; value: string };

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      })[character] ?? character,
  );
}

function buildReceiptHtml(
  number: string,
  settings: ReceiptSettings,
  locale: string,
  dir: "ltr" | "rtl",
  details: ReceiptRowData[],
  items: Array<ReceiptRowData & { batch: string }>,
  totals: ReceiptRowData[],
) {
  const row = ({ label, value }: ReceiptRowData, classes = "") =>
    `<div class="row ${classes}"><bdi>${escapeHtml(label)}</bdi><bdi>${escapeHtml(value)}</bdi></div>`;

  return `<!doctype html>
    <html lang="${escapeHtml(locale)}" dir="${dir}">
      <head>
        <meta charset="utf-8">
        <title>${escapeHtml(number)}</title>
        <style>
          @font-face { font-family: "Noto Sans Arabic"; src: url("/fonts/noto-sans-arabic.woff2") format("woff2"); font-weight: 400 700; }
          body { font-family: Arial, "Noto Sans Arabic", sans-serif; color: #111; margin: 0; padding: 20px; }
          .receipt { max-width: 320px; margin: auto; font-size: 12px; }
          h1 { font-size: 18px; text-align: center; margin: 0 0 4px; }
          .center { text-align: center; }
          .muted { color: #666; font-size: 10px; }
          .divider { border-top: 1px dashed #777; margin: 12px 0; }
          .row { display: flex; justify-content: space-between; gap: 12px; margin: 3px 0; }
          .strong { font-weight: 700; }
          .item { margin: 10px 0; break-inside: avoid; }
          .total { font-size: 16px; font-weight: 700; }
          @media print { body { padding: 0; } }
        </style>
      </head>
      <body>
        <div class="receipt">
          <h1><bdi>${escapeHtml(settings.pharmacyName)}</bdi></h1>
          ${settings.address ? `<div class="center muted"><bdi>${escapeHtml(settings.address)}</bdi></div>` : ""}
          ${settings.phone ? `<div class="center muted"><bdi dir="ltr">${escapeHtml(settings.phone)}</bdi></div>` : ""}
          <div class="divider"></div>
          ${details.map((detail) => row(detail)).join("")}
          <div class="divider"></div>
          ${items.map((item) => `<div class="item">${row(item, "strong")}<div class="muted">${escapeHtml(item.batch)}</div></div>`).join("")}
          <div class="divider"></div>
          ${totals.map((total, index) => row(total, index === totals.length - 1 ? "total" : "")).join("")}
          ${settings.receiptFooter ? `<div class="divider"></div><div class="center muted"><bdi>${escapeHtml(settings.receiptFooter)}</bdi></div>` : ""}
        </div>
      </body>
    </html>`;
}
