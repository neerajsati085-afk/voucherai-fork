import { GSTMismatchSeverity } from "@/backend";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useGSTMismatches,
  useGSTReport,
  useHSNSummary,
} from "@/hooks/useBackend";
import { formatCurrency } from "@/types";
import type { GSTMismatch, GSTReport, HSNSummary } from "@/types";
import {
  AlertTriangle,
  ArrowUpDown,
  Calculator,
  CheckCircle2,
  ChevronDown,
  Download,
  FileText,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import { useState } from "react";

const PERIODS = [
  "January 2024",
  "February 2024",
  "March 2024",
  "April 2024",
  "May 2024",
  "June 2024",
  "July 2024",
  "August 2024",
  "September 2024",
  "October 2024",
  "November 2024",
  "December 2024",
];

const RATE_BREAKDOWN = [
  { rate: "5%", taxable: 0.12, cgst: 0.03, sgst: 0.03, igst: 0 },
  { rate: "12%", taxable: 0.28, cgst: 0.07, sgst: 0.07, igst: 0.02 },
  { rate: "18%", taxable: 0.42, cgst: 0.11, sgst: 0.11, igst: 0.04 },
  { rate: "28%", taxable: 0.18, cgst: 0.07, sgst: 0.07, igst: 0.04 },
];

function StatCard({
  label,
  value,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string;
  icon: React.ElementType;
  accent?: boolean;
}) {
  return (
    <div
      className={`glass rounded-2xl p-5 flex flex-col gap-3 transition-smooth hover:bg-white/10 ${
        accent ? "border-primary/30 shadow-glow-primary" : ""
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          {label}
        </span>
        <div
          className={`w-8 h-8 rounded-lg flex items-center justify-center ${
            accent ? "bg-primary/20" : "bg-white/5"
          }`}
        >
          <Icon
            className={`w-4 h-4 ${accent ? "text-primary" : "text-muted-foreground"}`}
          />
        </div>
      </div>
      <div
        className={`font-display font-bold text-xl ${
          accent ? "text-primary" : "text-foreground"
        }`}
      >
        {value}
      </div>
    </div>
  );
}

function SeverityBadge({ severity }: { severity: GSTMismatchSeverity }) {
  const styles = {
    High: "bg-red-500/15 text-red-400 border-red-500/30",
    Medium: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    Low: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
        styles[severity]
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          severity === "High"
            ? "bg-red-400"
            : severity === "Medium"
              ? "bg-amber-400"
              : "bg-blue-400"
        }`}
      />
      {severity}
    </span>
  );
}

function exportCSV(filename: string, headers: string[], rows: string[][]) {
  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Tab: GSTR-1 ──────────────────────────────────────────────────────────────
function GSTR1Tab({
  report,
  period,
}: { report: GSTReport | null | undefined; period: string }) {
  if (!report) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
        {Array.from({ length: 5 }).map((_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: static skeleton
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
    );
  }

  const handleExport = () => {
    exportCSV(
      `GSTR1_${period}.csv`,
      ["Tax Rate", "Taxable Value", "CGST", "SGST", "IGST"],
      RATE_BREAKDOWN.map((r) => [
        r.rate,
        formatCurrency(report.totalTaxableValue * r.taxable),
        formatCurrency(report.totalCgst * r.cgst * 10),
        formatCurrency(report.totalSgst * r.sgst * 10),
        formatCurrency(report.totalIgst * r.igst * 10),
      ]),
    );
  };

  return (
    <div className="animate-fade-in">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
        <StatCard
          label="Outward Supplies"
          value={formatCurrency(report.totalOutwardSupply)}
          icon={TrendingUp}
        />
        <StatCard
          label="Taxable Value"
          value={formatCurrency(report.totalTaxableValue)}
          icon={Calculator}
        />
        <StatCard
          label="Total CGST"
          value={formatCurrency(report.totalCgst)}
          icon={FileText}
        />
        <StatCard
          label="Total SGST"
          value={formatCurrency(report.totalSgst)}
          icon={FileText}
        />
        <StatCard
          label="Total IGST"
          value={formatCurrency(report.totalIgst)}
          icon={FileText}
          accent
        />
      </div>

      <div className="glass rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <h3 className="font-display font-semibold text-foreground">
            Rate-wise Breakdown
          </h3>
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={handleExport}
            data-ocid="gst.gstr1.export_button"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/3">
                {["Tax Rate", "Taxable Value", "CGST", "SGST", "IGST"].map(
                  (col) => (
                    <th
                      key={col}
                      className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider"
                    >
                      <button
                        type="button"
                        className="flex items-center gap-1 hover:text-foreground transition-colors"
                      >
                        {col}
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {RATE_BREAKDOWN.map((row) => (
                <tr
                  key={row.rate}
                  className="border-b border-white/5 hover:bg-white/5 transition-colors"
                >
                  <td className="px-6 py-4">
                    <Badge
                      variant="outline"
                      className="font-mono text-primary border-primary/30"
                    >
                      {row.rate}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 font-mono text-foreground">
                    {formatCurrency(report.totalTaxableValue * row.taxable)}
                  </td>
                  <td className="px-6 py-4 font-mono text-foreground">
                    {formatCurrency(report.totalCgst * row.cgst * 10)}
                  </td>
                  <td className="px-6 py-4 font-mono text-foreground">
                    {formatCurrency(report.totalSgst * row.sgst * 10)}
                  </td>
                  <td className="px-6 py-4 font-mono text-foreground">
                    {formatCurrency(report.totalIgst * row.igst * 10)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-white/20 bg-white/5">
                <td className="px-6 py-4 font-semibold text-foreground">
                  Total
                </td>
                <td className="px-6 py-4 font-mono font-bold text-foreground">
                  {formatCurrency(report.totalTaxableValue)}
                </td>
                <td className="px-6 py-4 font-mono font-bold text-foreground">
                  {formatCurrency(report.totalCgst)}
                </td>
                <td className="px-6 py-4 font-mono font-bold text-foreground">
                  {formatCurrency(report.totalSgst)}
                </td>
                <td className="px-6 py-4 font-mono font-bold text-primary">
                  {formatCurrency(report.totalIgst)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── Tab: GSTR-3B ─────────────────────────────────────────────────────────────
function GSTR3BTab({ report }: { report: GSTReport | null | undefined }) {
  if (!report) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: static skeleton
          <Skeleton key={i} className="h-32 rounded-2xl" />
        ))}
      </div>
    );
  }

  const itcPercent = Math.min(
    100,
    (report.inputTaxCredit / (report.totalTax || 1)) * 100,
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Net Tax Payable — hero card */}
      <div className="glass rounded-2xl p-6 border-primary/20 shadow-glow-primary">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground mb-1">
              Net GST Payable
            </p>
            <p className="font-display font-bold text-4xl text-primary">
              {formatCurrency(report.netTaxPayable)}
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              After adjusting Input Tax Credit of{" "}
              {formatCurrency(report.inputTaxCredit)}
            </p>
          </div>
          <div className="w-16 h-16 rounded-2xl bg-primary/15 flex items-center justify-center">
            <Calculator className="w-8 h-8 text-primary" />
          </div>
        </div>
      </div>

      {/* ITC vs Tax Liability comparison */}
      <div className="glass rounded-2xl p-6">
        <h3 className="font-display font-semibold text-foreground mb-5">
          ITC vs Tax Liability
        </h3>
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-muted-foreground">ITC Available</span>
              <span className="font-mono font-medium text-emerald-400">
                {formatCurrency(report.inputTaxCredit)}
              </span>
            </div>
            <div className="h-3 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-smooth"
                style={{ width: `${itcPercent}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-muted-foreground">Tax Liability</span>
              <span className="font-mono font-medium text-red-400">
                {formatCurrency(report.totalTax)}
              </span>
            </div>
            <div className="h-3 bg-white/10 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-red-500 to-red-400 rounded-full transition-smooth w-full" />
            </div>
          </div>
        </div>
      </div>

      {/* ITC breakdown */}
      <div className="glass rounded-2xl p-6">
        <h3 className="font-display font-semibold text-foreground mb-5">
          Input Tax Credit Breakdown
        </h3>
        <div className="grid grid-cols-3 gap-4">
          {[
            {
              label: "CGST ITC",
              value: report.totalCgst * 0.4,
              color: "text-blue-400",
            },
            {
              label: "SGST ITC",
              value: report.totalSgst * 0.4,
              color: "text-purple-400",
            },
            {
              label: "IGST ITC",
              value: report.totalIgst * 0.3,
              color: "text-cyan-400",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="bg-white/5 rounded-xl p-4 text-center"
            >
              <p className="text-xs text-muted-foreground mb-2">{item.label}</p>
              <p className={`font-mono font-bold text-lg ${item.color}`}>
                {formatCurrency(item.value)}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Reconciliation status */}
      <div className="glass rounded-2xl p-6">
        <h3 className="font-display font-semibold text-foreground mb-4">
          Reconciliation Status
        </h3>
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-sm text-muted-foreground">
              <strong className="text-emerald-400 font-mono">24</strong> matched
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
            <span className="text-sm text-muted-foreground">
              <strong className="text-red-400 font-mono">3</strong> mismatches
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span className="text-sm text-muted-foreground">
              <strong className="text-amber-400 font-mono">7</strong> pending
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Tab: HSN Summary ─────────────────────────────────────────────────────────
function HSNTab({
  items,
  period,
}: { items: HSNSummary[] | undefined; period: string }) {
  const [search, setSearch] = useState("");

  if (!items) {
    return <Skeleton className="h-64 rounded-2xl" />;
  }

  const filtered = items.filter(
    (item) =>
      item.hsnCode.toLowerCase().includes(search.toLowerCase()) ||
      item.description.toLowerCase().includes(search.toLowerCase()),
  );

  const totals = filtered.reduce(
    (acc, item) => ({
      value: acc.value + item.value,
      cgst: acc.cgst + item.cgst,
      sgst: acc.sgst + item.sgst,
      igst: acc.igst + item.igst,
    }),
    { value: 0, cgst: 0, sgst: 0, igst: 0 },
  );

  const handleExport = () => {
    exportCSV(
      `HSN_Summary_${period}.csv`,
      [
        "HSN Code",
        "Description",
        "Quantity",
        "Unit",
        "Taxable Value",
        "CGST",
        "SGST",
        "IGST",
      ],
      filtered.map((r) => [
        r.hsnCode,
        `"${r.description}"`,
        r.quantity.toString(),
        r.unit,
        r.value.toFixed(2),
        r.cgst.toFixed(2),
        r.sgst.toFixed(2),
        r.igst.toFixed(2),
      ]),
    );
  };

  return (
    <div className="animate-fade-in">
      <div className="glass rounded-2xl overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 px-6 py-4 border-b border-white/10">
          <Input
            placeholder="Search by HSN code or description…"
            className="max-w-xs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            data-ocid="gst.hsn.search_input"
          />
          <Button
            variant="outline"
            size="sm"
            className="gap-2 shrink-0"
            onClick={handleExport}
            data-ocid="gst.hsn.export_button"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </Button>
        </div>

        {filtered.length === 0 ? (
          <div
            className="py-16 text-center text-muted-foreground"
            data-ocid="gst.hsn.empty_state"
          >
            No HSN codes match your search.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-white/3">
                  {[
                    "HSN Code",
                    "Description",
                    "Qty",
                    "Unit",
                    "Taxable Value",
                    "CGST",
                    "SGST",
                    "IGST",
                  ].map((col) => (
                    <th
                      key={col}
                      className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider"
                    >
                      <button
                        type="button"
                        className="flex items-center gap-1 hover:text-foreground transition-colors"
                      >
                        {col} <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((item, idx) => (
                  <tr
                    key={item.hsnCode}
                    className={`border-b border-white/5 hover:bg-white/5 transition-colors ${
                      idx % 2 === 0 ? "" : "bg-white/2"
                    }`}
                    data-ocid={`gst.hsn.item.${idx + 1}`}
                  >
                    <td className="px-5 py-3.5">
                      <code className="text-primary font-mono text-xs">
                        {item.hsnCode}
                      </code>
                    </td>
                    <td className="px-5 py-3.5 text-foreground max-w-48 truncate">
                      {item.description}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-right text-muted-foreground">
                      {item.quantity.toFixed(2)}
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground">
                      {item.unit}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-right text-foreground">
                      {formatCurrency(item.value)}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-right text-foreground">
                      {formatCurrency(item.cgst)}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-right text-foreground">
                      {formatCurrency(item.sgst)}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-right text-foreground">
                      {formatCurrency(item.igst)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-white/20 bg-white/5">
                  <td
                    colSpan={4}
                    className="px-5 py-4 font-semibold text-foreground"
                  >
                    Grand Total
                  </td>
                  <td className="px-5 py-4 font-mono font-bold text-right text-primary">
                    {formatCurrency(totals.value)}
                  </td>
                  <td className="px-5 py-4 font-mono font-bold text-right text-foreground">
                    {formatCurrency(totals.cgst)}
                  </td>
                  <td className="px-5 py-4 font-mono font-bold text-right text-foreground">
                    {formatCurrency(totals.sgst)}
                  </td>
                  <td className="px-5 py-4 font-mono font-bold text-right text-foreground">
                    {formatCurrency(totals.igst)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Tab: Mismatch Alerts ─────────────────────────────────────────────────────
function MismatchTab({
  mismatches,
}: { mismatches: GSTMismatch[] | undefined }) {
  const [severityFilter, setSeverityFilter] = useState<
    GSTMismatchSeverity | "All"
  >("All");

  if (!mismatches) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: static skeleton
          <Skeleton key={i} className="h-24 rounded-2xl" />
        ))}
      </div>
    );
  }

  const filtered =
    severityFilter === "All"
      ? mismatches
      : mismatches.filter((m) => m.severity === severityFilter);

  return (
    <div className="animate-fade-in">
      <div className="flex flex-wrap gap-2 mb-5">
        {(
          [
            "All",
            GSTMismatchSeverity.High,
            GSTMismatchSeverity.Medium,
            GSTMismatchSeverity.Low,
          ] as (GSTMismatchSeverity | "All")[]
        ).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSeverityFilter(s as GSTMismatchSeverity | "All")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-smooth ${
              severityFilter === s
                ? "bg-primary text-primary-foreground"
                : "glass hover:bg-white/10 text-muted-foreground"
            }`}
            data-ocid={`gst.mismatch.filter.${s.toLowerCase()}`}
          >
            {s}
            {s !== "All" && (
              <span className="ml-1.5 opacity-70">
                ({mismatches.filter((m) => m.severity === s).length})
              </span>
            )}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div
          className="glass rounded-2xl p-16 text-center"
          data-ocid="gst.mismatch.empty_state"
        >
          <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-4" />
          <h3 className="font-display font-semibold text-foreground mb-2">
            No mismatches detected!
          </h3>
          <p className="text-muted-foreground text-sm">
            Your GST data is clean and reconciled.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((m, idx) => (
            <div
              key={m.id}
              className="glass rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center gap-4 hover:bg-white/8 transition-smooth"
              data-ocid={`gst.mismatch.item.${idx + 1}`}
            >
              <div className="flex items-start gap-4 flex-1 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    m.severity === "High"
                      ? "bg-red-500/15"
                      : m.severity === "Medium"
                        ? "bg-amber-500/15"
                        : "bg-blue-500/15"
                  }`}
                >
                  <AlertTriangle
                    className={`w-5 h-5 ${
                      m.severity === "High"
                        ? "text-red-400"
                        : m.severity === "Medium"
                          ? "text-amber-400"
                          : "text-blue-400"
                    }`}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <SeverityBadge severity={m.severity} />
                    <code className="text-xs text-muted-foreground font-mono">
                      #{m.voucherId.slice(-8)}
                    </code>
                  </div>
                  <p className="text-sm text-foreground font-medium leading-relaxed">
                    {m.description}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Detected:{" "}
                    {new Date(
                      Number(m.detectedAt) / 1_000_000,
                    ).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="shrink-0 border-primary/30 text-primary hover:bg-primary/10"
                data-ocid={`gst.mismatch.resolve_button.${idx + 1}`}
              >
                Resolve
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
const TABS = [
  { id: "gstr1", label: "GSTR-1" },
  { id: "gstr3b", label: "GSTR-3B" },
  { id: "hsn", label: "HSN Summary" },
  { id: "mismatch", label: "Mismatch Alerts" },
] as const;
type TabId = (typeof TABS)[number]["id"];

export default function GSTPage() {
  const [activeTab, setActiveTab] = useState<TabId>("gstr1");
  const [period, setPeriod] = useState("January 2024");
  const [showPeriod, setShowPeriod] = useState(false);

  const { data: gstReport, isLoading: reportLoading } = useGSTReport(period);
  const { data: hsnSummary, isLoading: hsnLoading } = useHSNSummary(period);
  const { data: mismatches } = useGSTMismatches();

  return (
    <div className="p-6 lg:p-8 min-h-screen" data-ocid="gst.page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="font-display font-bold text-2xl text-foreground">
              GST Compliance
            </h1>
            <p className="text-xs text-muted-foreground">
              GSTR filing &amp; reconciliation dashboard
            </p>
          </div>
        </div>

        {/* Period Selector */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowPeriod(!showPeriod)}
            className="glass flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-foreground hover:bg-white/10 transition-smooth"
            data-ocid="gst.period.select"
          >
            <FileText className="w-4 h-4 text-muted-foreground" />
            {period}
            <ChevronDown
              className={`w-4 h-4 text-muted-foreground transition-transform ${
                showPeriod ? "rotate-180" : ""
              }`}
            />
          </button>
          {showPeriod && (
            <div
              className="absolute right-0 top-full mt-2 w-52 glass rounded-xl py-2 z-20 shadow-xl border border-white/20"
              data-ocid="gst.period.popover"
            >
              {PERIODS.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`w-full text-left px-4 py-2 text-sm transition-colors hover:bg-white/10 ${
                    period === p ? "text-primary" : "text-foreground"
                  }`}
                  onClick={() => {
                    setPeriod(p);
                    setShowPeriod(false);
                  }}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 glass rounded-xl mb-8 w-fit">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-smooth ${
              activeTab === tab.id
                ? "bg-primary text-primary-foreground shadow-glow-primary"
                : "text-muted-foreground hover:text-foreground hover:bg-white/10"
            }`}
            data-ocid={`gst.tab.${tab.id}`}
          >
            {tab.label}
            {tab.id === "mismatch" && mismatches && mismatches.length > 0 && (
              <span className="ml-2 bg-red-500 text-white text-xs px-1.5 py-0.5 rounded-full">
                {mismatches.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === "gstr1" && (
        <GSTR1Tab
          report={reportLoading ? undefined : gstReport}
          period={period}
        />
      )}
      {activeTab === "gstr3b" && (
        <GSTR3BTab report={reportLoading ? undefined : gstReport} />
      )}
      {activeTab === "hsn" && (
        <HSNTab
          items={hsnLoading ? undefined : (hsnSummary ?? [])}
          period={period}
        />
      )}
      {activeTab === "mismatch" && <MismatchTab mismatches={mismatches} />}
    </div>
  );
}
