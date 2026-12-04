import type { jsPDF } from "jspdf";

export const arabicScript = /\p{Script=Arabic}/u;
type Direction = "ltr" | "rtl";
type Align = "left" | "center" | "right";

export async function preparePdfText(values: Iterable<unknown>) {
  if (Array.from(values).some((value) => arabicScript.test(String(value)))) {
    await window.document.fonts.load('12px "Noto Sans Arabic"', "درمل پښتو");
  }
}

export function createPdfText(pdf: jsPDF, direction: Direction) {
  const scale = 8;
  let canvas: HTMLCanvasElement | undefined;

  function measure() {
    canvas ??= window.document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Cannot render PDF text.");
    const fontSize = pdf.getFontSize() / pdf.internal.scaleFactor * scale;
    const weight = pdf.getFont().fontStyle === "bold" ? 700 : 400;
    context.font = `${weight} ${fontSize}px "Noto Sans Arabic", Arial, sans-serif`;
    context.direction = direction;
    return { canvas, context, fontSize };
  }

  function wrap(text: string, width: number): string[] {
    if (!arabicScript.test(text)) return pdf.splitTextToSize(text.replace(/[\u2066-\u2069]/g, ""), width);

    const { context } = measure();
    const lines: string[] = [];
    for (const paragraph of text.split(/\r?\n/)) {
      let line = "";
      for (const word of paragraph.split(/\s+/)) {
        const candidate = line ? `${line} ${word}` : word;
        if (line && context.measureText(candidate).width > width * scale) {
          lines.push(line);
          line = word;
        } else {
          line = candidate;
        }
      }
      lines.push(line);
    }
    return lines;
  }

  function write(text: string, x: number, y: number, align: Align, width: number) {
    if (!arabicScript.test(text)) {
      pdf.text(text.replace(/[\u2066-\u2069]/g, ""), x, y, { align });
      return;
    }

    const { canvas, context, fontSize } = measure();
    const font = context.font;
    const textWidth = Math.min(context.measureText(text).width, width * scale - 4);
    canvas.width = Math.ceil(textWidth + 4);
    canvas.height = Math.ceil(fontSize * 1.8);
    context.font = font;
    context.direction = direction;
    context.textAlign = "left";
    context.fillStyle = pdf.getTextColor();
    const baseline = fontSize * 1.15;
    context.fillText(text, 2, baseline, textWidth);
    const widthMm = canvas.width / scale;
    const left = align === "right" ? x - widthMm : align === "center" ? x - widthMm / 2 : x;
    pdf.addImage(canvas.toDataURL("image/png"), "PNG", left, y - baseline / scale, widthMm, canvas.height / scale, undefined, "FAST");
  }

  return { wrap, write };
}
