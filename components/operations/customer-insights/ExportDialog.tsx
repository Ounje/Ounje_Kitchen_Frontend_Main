"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Download, FileSpreadsheet, FileText, Loader2, Sheet } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import type { InsightCustomer } from "@/lib/api/services/customerInsights.service";
import {
  DEFAULT_EXPORT_KEYS,
  EXPORT_COLUMNS,
  exportCustomers,
  type ExportFormat,
} from "@/lib/customer-insights-export";

export type ExportScope = "purchased" | "not_purchased" | "all" | "filtered" | "selected";

const FORMATS: { key: ExportFormat; label: string; hint: string; Icon: React.ElementType }[] = [
  { key: "xlsx", label: "Excel", hint: ".xlsx", Icon: FileSpreadsheet },
  { key: "csv", label: "CSV", hint: "Google Sheets, Numbers", Icon: Sheet },
  { key: "pdf", label: "PDF", hint: "Print / share", Icon: FileText },
];

const SCOPE_TITLES: Record<ExportScope, string> = {
  purchased: "Purchased customers",
  not_purchased: "Customers with no purchase",
  all: "All customers",
  filtered: "Filtered customers",
  selected: "Selected customers",
};

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  all: InsightCustomer[];
  filtered: InsightCustomer[];
  selected: InsightCustomer[];
  /** Scope pre-selected when the dialog opens */
  initialScope?: ExportScope;
}

export default function ExportDialog({
  open,
  onOpenChange,
  all,
  filtered,
  selected,
  initialScope = "filtered",
}: Props) {
  const [format, setFormat] = useState<ExportFormat>("xlsx");
  const [scope, setScope] = useState<ExportScope>(initialScope);
  const [keys, setKeys] = useState<string[]>(DEFAULT_EXPORT_KEYS);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) setScope(selected.length > 0 ? "selected" : initialScope);
  }, [open, initialScope, selected.length]);

  const scopes: { key: ExportScope; label: string; rows: InsightCustomer[] }[] = [
    { key: "purchased", label: "Purchased", rows: all.filter((c) => c.segment === "purchased") },
    {
      key: "not_purchased",
      label: "Not purchased",
      rows: all.filter((c) => c.segment === "not_purchased"),
    },
    { key: "all", label: "All customers", rows: all },
    { key: "filtered", label: "Current table view", rows: filtered },
    { key: "selected", label: "Selected rows", rows: selected },
  ];
  const rows = scopes.find((s) => s.key === scope)?.rows ?? [];
  const columns = EXPORT_COLUMNS.filter((c) => keys.includes(c.key));

  const toggleKey = (key: string) =>
    setKeys((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));

  const handleExport = async () => {
    if (rows.length === 0) return toast.error("There are no customers in that group to export");
    if (columns.length === 0) return toast.error("Pick at least one column");
    setBusy(true);
    try {
      await exportCustomers({ rows, columns, format, title: SCOPE_TITLES[scope] });
      toast.success(`Exported ${rows.length} customer(s) as ${format.toUpperCase()}`);
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err?.message || "Export failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Export customers</DialogTitle>
          <DialogDescription>
            Choose the format, who to include, and what each row should contain.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {/* Format */}
          <section>
            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground mb-2">
              Format
            </p>
            <div className="grid grid-cols-3 gap-2">
              {FORMATS.map(({ key, label, hint, Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFormat(key)}
                  className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors ${
                    format === key
                      ? "border-primary bg-primary/5 ring-1 ring-primary"
                      : "border-border hover:bg-gray-50"
                  }`}
                >
                  <Icon className="w-4 h-4 text-primary" />
                  <span className="text-sm font-semibold">{label}</span>
                  <span className="text-[11px] text-muted-foreground">{hint}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Scope */}
          <section>
            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground mb-2">
              Who to include
            </p>
            <div className="flex flex-wrap gap-2">
              {scopes.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  disabled={s.rows.length === 0}
                  onClick={() => setScope(s.key)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                    scope === s.key
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border hover:bg-gray-50"
                  }`}
                >
                  {s.label} · {s.rows.length}
                </button>
              ))}
            </div>
          </section>

          {/* Columns */}
          <section>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                Columns
              </p>
              <div className="flex gap-3 text-xs">
                <button
                  type="button"
                  className="font-semibold text-primary hover:underline"
                  onClick={() => setKeys(EXPORT_COLUMNS.map((c) => c.key))}
                >
                  All
                </button>
                <button
                  type="button"
                  className="font-semibold text-primary hover:underline"
                  onClick={() => setKeys(DEFAULT_EXPORT_KEYS)}
                >
                  Contact only
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
              {EXPORT_COLUMNS.map((c) => (
                <label key={c.key} className="flex items-center gap-2 text-sm cursor-pointer">
                  <Checkbox
                    checked={keys.includes(c.key)}
                    onCheckedChange={() => toggleKey(c.key)}
                  />
                  {c.label}
                </label>
              ))}
            </div>
          </section>
        </div>

        <DialogFooter className="items-center sm:justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            {rows.length} row(s) × {columns.length} column(s)
          </p>
          <Button onClick={handleExport} disabled={busy}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Export {format.toUpperCase()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
