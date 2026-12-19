import type { InsightCustomer } from "@/lib/api/services/customerInsights.service";

export type ExportFormat = "csv" | "xlsx" | "pdf";

export interface ExportColumn {
  key: string;
  label: string;
  /** Approximate column width in characters (Excel) */
  width: number;
  value: (c: InsightCustomer) => string | number;
}

/** Normalise Nigerian numbers to +234XXXXXXXXXX so every row looks the same. */
export function formatPhone(raw: string): string {
  const p = (raw || "").replace(/[^\d+]/g, "");
  if (!p) return "";
  if (p.startsWith("+")) return p;
  if (p.startsWith("234")) return `+${p}`;
  if (p.startsWith("0") && p.length === 11) return `+234${p.slice(1)}`;
  if (p.length === 10) return `+234${p}`;
  return p;
}

export function formatDate(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

export const EXPORT_COLUMNS: ExportColumn[] = [
  { key: "name", label: "Name", width: 30, value: (c) => c.name },
  { key: "phone", label: "Phone Number", width: 18, value: (c) => formatPhone(c.phone) },
  { key: "email", label: "Email", width: 32, value: (c) => c.email },
  {
    key: "segment",
    label: "Purchase Status",
    width: 16,
    value: (c) => (c.segment === "purchased" ? "Purchased" : "Not purchased"),
  },
  { key: "signedUpAt", label: "Signed Up", width: 12, value: (c) => formatDate(c.signedUpAt) },
  { key: "completedOrders", label: "Completed Orders", width: 16, value: (c) => c.completedOrders },
  { key: "cancelledOrders", label: "Cancelled Orders", width: 16, value: (c) => c.cancelledOrders },
  { key: "totalSpent", label: "Total Spent (NGN)", width: 16, value: (c) => c.totalSpent },
  {
    key: "firstPurchaseAt",
    label: "First Purchase",
    width: 14,
    value: (c) => formatDate(c.firstPurchaseAt),
  },
  {
    key: "lastPurchaseAt",
    label: "Last Purchase",
    width: 14,
    value: (c) => formatDate(c.lastPurchaseAt),
  },
  {
    key: "status",
    label: "Account Status",
    width: 14,
    value: (c) => (c.status === "suspended" ? "Suspended" : "Active"),
  },
];

export const DEFAULT_EXPORT_KEYS = ["name", "phone", "email", "segment"];

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function csvCell(v: string | number): string {
  const s = String(v ?? "");
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export interface ExportRequest {
  rows: InsightCustomer[];
  columns: ExportColumn[];
  format: ExportFormat;
  /** Used for the filename and the PDF title, e.g. "Purchased customers" */
  title: string;
}

export async function exportCustomers({ rows, columns, format, title }: ExportRequest) {
  const stamp = new Date().toISOString().slice(0, 10);
  const base = `ounje_${title.toLowerCase().replace(/[^a-z0-9]+/g, "_")}_${stamp}`;
  const header = columns.map((c) => c.label);
  const body = rows.map((r) => columns.map((c) => c.value(r)));

  if (format === "csv") {
    const lines = [header, ...body].map((line) => line.map(csvCell).join(","));
    // BOM so Excel opens names with accents (e.g. Oúnjẹ) correctly
    triggerDownload(
      new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" }),
      `${base}.csv`
    );
    return;
  }

  if (format === "xlsx") {
    const ExcelJS = (await import("exceljs")).default;
    const wb = new ExcelJS.Workbook();
    wb.creator = "Ounje Operations";
    const ws = wb.addWorksheet(title.slice(0, 31));
    ws.columns = columns.map((c) => ({ header: c.label, key: c.key, width: c.width }));
    body.forEach((line) => ws.addRow(line));
    const head = ws.getRow(1);
    head.font = { bold: true, color: { argb: "FFFFFFFF" } };
    head.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1A3F1C" } };
    ws.views = [{ state: "frozen", ySplit: 1 }];
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } };
    // Keep phone numbers as text so Excel doesn't drop the leading "+"
    const phoneIdx = columns.findIndex((c) => c.key === "phone");
    if (phoneIdx >= 0) ws.getColumn(phoneIdx + 1).numFmt = "@";
    const buf = await wb.xlsx.writeBuffer();
    triggerDownload(
      new Blob([buf], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
      `${base}.xlsx`
    );
    return;
  }

  // PDF
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const doc = new jsPDF({ orientation: columns.length > 5 ? "landscape" : "portrait" });
  doc.setFontSize(14);
  doc.text(`Ounje — ${title}`, 14, 16);
  doc.setFontSize(9);
  doc.setTextColor(110);
  doc.text(`${rows.length} customer(s) · exported ${new Date().toLocaleString()}`, 14, 22);
  autoTable(doc, {
    startY: 27,
    head: [["#", ...header]],
    body: body.map((line, i) => [i + 1, ...line.map(String)]),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [26, 63, 28], textColor: 255 },
    alternateRowStyles: { fillColor: [245, 247, 245] },
  });
  doc.save(`${base}.pdf`);
}
