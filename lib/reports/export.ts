import { createPdfText, preparePdfText } from "@/lib/pdf-text";

export type ExportColumn = {
  header: string;
  key: string;
  width?: number;
  align?: "left" | "right";
};

export type ExportRow = Record<string, string | number>;

export type ReportExport = {
  title: string;
  filename: string;
  pharmacyName: string;
  generatedLabel: string;
  summary: Array<{ label: string; value: string }>;
  columns: ExportColumn[];
  rows: ExportRow[];
  direction: "ltr" | "rtl";
  emptyLabel: string;
  pageLabel: (page: number, pages: number) => string;
};

function escapeCsv(value: string | number) {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function buildCsv(report: ReportExport) {
  const lines = [
    report.columns.map((column) => escapeCsv(column.header)).join(","),
    ...report.rows.map((row) =>
      report.columns.map((column) => escapeCsv(row[column.key] ?? "")).join(","),
    ),
  ];
  return `\uFEFF${lines.join("\r\n")}`;
}

function downloadBlob(content: BlobPart, type: string, filename: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function downloadCsv(report: ReportExport) {
  downloadBlob(buildCsv(report), "text/csv;charset=utf-8", `${report.filename}.csv`);
}

export async function downloadPdf(report: ReportExport) {
  const document = await buildPdf(report);
  document.save(`${report.filename}.pdf`);
}

export async function buildPdf(report: ReportExport) {
  const { jsPDF } = await import("jspdf");
  const document = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });
  const pageWidth = document.internal.pageSize.getWidth();
  const pageHeight = document.internal.pageSize.getHeight();
  const margin = 12;
  const contentWidth = pageWidth - margin * 2;
  const rtl = report.direction === "rtl";
  const start = rtl ? pageWidth - margin : margin;
  const end = rtl ? margin : pageWidth - margin;
  const startAlign = rtl ? "right" : "left";
  const endAlign = rtl ? "left" : "right";
  const widths = getColumnWidths(report.columns, contentWidth);
  const step = 4;
  await preparePdfText([
    report.pharmacyName, report.title, report.generatedLabel, report.emptyLabel,
    report.pageLabel(1, 1),
    ...report.summary.flatMap(({ label, value }) => [label, value]),
    ...report.columns.map(({ header }) => header),
    ...report.rows.flatMap(Object.values),
  ]);
  const text = createPdfText(document, report.direction);
  let y = 13;

  function drawLines(lines: string[], x: number, baseline: number, align: "left" | "right", width: number) {
    lines.forEach((line, index) => text.write(line, x, baseline + index * step, align, width));
  }

  function addPageHeader() {
    document.setTextColor(20, 30, 40);
    document.setFont("helvetica", "bold");
    document.setFontSize(15);
    const pharmacy = text.wrap(report.pharmacyName, contentWidth);
    pharmacy.forEach((line, index) => text.write(line, start, y + index * 6, startAlign, contentWidth));
    y += pharmacy.length * 6;
    document.setFontSize(11);
    text.write(report.title, start, y, startAlign, contentWidth);
    document.setFont("helvetica", "normal");
    document.setTextColor(95, 105, 115);
    document.setFontSize(8);
    text.write(report.generatedLabel, end, y, endAlign, contentWidth);
    y += 7;

    if (report.summary.length > 0) {
      const summaryText = report.summary
        .map((item) => `${item.label}: ${item.value}`)
        .join("   |   ");
      document.setTextColor(50, 60, 70);
      const lines = text.wrap(summaryText, contentWidth);
      drawLines(lines, start, y, startAlign, contentWidth);
      y += lines.length * step + 3;
    }

    drawTableHeader();
  }

  function drawTableHeader() {
    document.setTextColor(30, 70, 55);
    document.setFont("helvetica", "bold");
    document.setFontSize(8);
    const lines = report.columns.map((column, index) => text.wrap(column.header, widths[index] - 4));
    const headerHeight = 4 + Math.max(1, ...lines.map((cell) => cell.length)) * step;
    document.setFillColor(235, 245, 241);
    document.rect(margin, y, contentWidth, headerHeight, "F");
    drawCells(lines);
    y += headerHeight;
  }

  function drawCells(lines: string[][]) {
    let x = start;
    report.columns.forEach((column, index) => {
      const width = widths[index];
      const left = rtl ? x - width : x;
      const align = column.align === "right" ? endAlign : startAlign;
      const textX = align === "right" ? left + width - 2 : left + 2;
      drawLines(lines[index], textX, y + 4.7, align, width - 4);
      x += rtl ? -width : width;
    });
  }

  addPageHeader();

  if (report.rows.length === 0) {
    document.setFont("helvetica", "normal");
    document.setTextColor(100, 110, 120);
    text.write(report.emptyLabel, start, y + 7, startAlign, contentWidth);
  } else {
    for (let rowIndex = 0; rowIndex < report.rows.length; rowIndex += 1) {
      document.setFont("helvetica", "normal");
      document.setFontSize(7.5);
      const lines = report.columns.map((column, index) =>
        text.wrap(String(report.rows[rowIndex][column.key] ?? ""), widths[index] - 4),
      );
      const rowHeight = 3 + Math.max(1, ...lines.map((cell) => cell.length)) * step;
      if (y + rowHeight > pageHeight - 12) {
        document.addPage();
        y = 13;
        addPageHeader();
      }

      if (rowIndex % 2 === 1) {
        document.setFillColor(249, 250, 251);
        document.rect(margin, y, contentWidth, rowHeight, "F");
      }

      document.setFont("helvetica", "normal");
      document.setTextColor(35, 42, 50);
      document.setFontSize(7.5);
      drawCells(lines);
      y += rowHeight;
    }
  }

  const pageCount = document.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    document.setPage(page);
    document.setFont("helvetica", "normal");
    document.setTextColor(120, 125, 130);
    document.setFontSize(7);
    text.write(report.pageLabel(page, pageCount), end, pageHeight - 6, endAlign, contentWidth);
  }

  return document;
}

function getColumnWidths(columns: ExportColumn[], availableWidth: number) {
  const specified = columns.reduce(
    (total, column) => total + (column.width ?? 0),
    0,
  );
  const unspecified = columns.filter((column) => column.width === undefined).length;
  const remaining = Math.max(availableWidth - specified, 0);
  const automaticWidth = unspecified > 0 ? remaining / unspecified : 0;
  return columns.map((column) => column.width ?? automaticWidth);
}
