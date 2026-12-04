import { createPdfText, preparePdfText } from "@/lib/pdf-text";

type Row = { label: string; value: string };

export async function downloadReceiptPdf({
  filename,
  direction,
  identity,
  details,
  items,
  totals,
  footer,
}: {
  filename: string;
  direction: "ltr" | "rtl";
  identity: Array<string | null>;
  details: Row[];
  items: Array<Row & { batch: string }>;
  totals: Row[];
  footer: string | null;
}) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: [80, 180] });
  const text = createPdfText(pdf, direction);
  await preparePdfText([
    ...identity, footer,
    ...[...details, ...items, ...totals].flatMap(({ label, value }) => [label, value]),
    ...items.map(({ batch }) => batch),
  ]);

  const rtl = direction === "rtl";
  const start = rtl ? 74 : 6;
  const end = rtl ? 6 : 74;
  const startAlign = rtl ? "right" : "left";
  const endAlign = rtl ? "left" : "right";
  const lineHeight = 4.5;
  let y = 10;

  function ensureSpace(height: number) {
    if (y + height > 174) {
      pdf.addPage();
      y = 10;
    }
  }

  function paragraph(value: string, size: number, centered = false) {
    pdf.setFontSize(size);
    for (const line of text.wrap(value, 68)) {
      ensureSpace(lineHeight);
      text.write(line, centered ? 40 : start, y, centered ? "center" : startAlign, 68);
      y += lineHeight;
    }
  }

  function row({ label, value }: Row, size = 9) {
    pdf.setFontSize(size);
    const labels = text.wrap(label, 36);
    const values = text.wrap(value, 30);
    const height = Math.max(labels.length, values.length) * lineHeight;
    ensureSpace(height);
    labels.forEach((line, index) => text.write(line, start, y + index * lineHeight, startAlign, 36));
    values.forEach((line, index) => text.write(line, end, y + index * lineHeight, endAlign, 30));
    y += height;
  }

  function divider() {
    ensureSpace(8);
    pdf.line(6, y - 2, 74, y - 2);
    y += 3;
  }

  identity.forEach((value, index) => {
    if (value) paragraph(value, index === 0 ? 13 : 8, true);
    if (index === 0) y += 2;
  });
  divider();
  details.forEach((detail) => row(detail));
  divider();
  for (const item of items) {
    pdf.setFontSize(8);
    ensureSpace((Math.max(text.wrap(item.label, 36).length, text.wrap(item.value, 30).length)
      + text.wrap(item.batch, 68).length) * lineHeight + 1);
    row(item, 8);
    paragraph(item.batch, 8);
    y += 1;
  }
  ensureSpace(24);
  divider();
  totals.forEach((total, index) => row(total, index === totals.length - 1 ? 11 : 9));
  if (footer) {
    y += 3;
    paragraph(footer, 8, true);
  }
  pdf.save(`${filename}.pdf`);
}
