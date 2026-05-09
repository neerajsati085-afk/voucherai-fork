import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useDashboardStats,
  useLedgerReport,
  useTrialBalance,
  useVouchers,
} from "@/hooks/useBackend";
import type { LedgerEntry, MonthlyPL, Voucher, VoucherType } from "@/types";
import { formatCurrency, formatDate, getVoucherTypeLabel } from "@/types";
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  Download,
  FileText,
  Scale,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";

// ─── Helpers ──────────────────────────────────────────────────────────────────
function toTimestamp(dateStr: string): bigint {
  return BigInt(new Date(dateStr).getTime()) * 1_000_000n;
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

function agingBucket(dueDate: string): string {
  const diff = Math.floor(
    (Date.now() - new Date(dueDate).getTime()) / 86_400_000,
  );
  if (diff <= 0) return "Current";
  if (diff <= 30) return "0–30 days";
  if (diff <= 60) return "31–60 days";
  return "60+ days";
}

function agingColorClass(dueDate: string): string {
  const diff = Math.floor(
    (Date.now() - new Date(dueDate).getTime()) / 86_400_000,
  );
  if (diff <= 0)
    return "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
  if (diff <= 30) return "text-amber-400 bg-amber-500/10 border-amber-500/20";
  if (diff <= 60)
    return "text-orange-400 bg-orange-500/10 border-orange-500/20";
  return "text-red-400 bg-red-500/10 border-red-500/20";
}

// ─── Sub-components ───────────────────────────────────────────────────────────
function SectionHeader({
  title,
  onExport,
  exportLabel = "Export CSV",
}: { title: string; onExport?: () => void; exportLabel?: string }) {
  return (
    <div className="flex items-center justify-between mb-5">
      <h2 className="font-display font-bold text-xl text-foreground">
        {title}
      </h2>
      {onExport && (
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          onClick={onExport}
          data-ocid="reports.export_button"
        >
          <Download className="w-4 h-4" />
          {exportLabel}
        </Button>
      )}
    </div>
  );
}

// ─── Ledger Report ────────────────────────────────────────────────────────────
const ACCOUNTS = [
  "Cash",
  "Bank (HDFC)",
  "Sales Account",
  "Purchase Account",
  "Sundry Debtors",
  "Sundry Creditors",
  "GST Payable",
  "GST Receivable",
];

function LedgerReport() {
  const [account, setAccount] = useState(ACCOUNTS[0]);
  const [fromDate, setFromDate] = useState("2024-01-01");
  const [toDate, setToDate] = useState("2024-12-31");

  const fromTs = useMemo(() => toTimestamp(fromDate), [fromDate]);
  const toTs = useMemo(() => toTimestamp(toDate), [toDate]);

  const { data: entries, isLoading } = useLedgerReport(account, fromTs, toTs);

  const handleExport = () => {
    if (!entries) return;
    exportCSV(
      `Ledger_${account}_${fromDate}_${toDate}.csv`,
      ["Date", "Description", "Voucher #", "Debit", "Credit", "Balance"],
      (entries as LedgerEntry[]).map((e) => [
        formatDate(e.date),
        `"${e.description}"`,
        e.voucherId.slice(-8),
        e.debit.toFixed(2),
        e.credit.toFixed(2),
        e.balance.toFixed(2),
      ]),
    );
  };

  return (
    <div className="animate-fade-in">
      <SectionHeader title="Ledger Report" onExport={handleExport} />

      <div className="glass rounded-2xl p-5 mb-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="ledger-account"
              className="text-xs text-muted-foreground mb-1.5 block"
            >
              Account
            </label>
            <select
              id="ledger-account"
              className="w-full glass rounded-lg px-3 py-2 text-sm text-foreground bg-transparent border-white/20 focus:outline-none focus:ring-1 focus:ring-primary"
              value={account}
              onChange={(e) => setAccount(e.target.value)}
              data-ocid="reports.ledger.account.select"
            >
              {ACCOUNTS.map((a) => (
                <option key={a} value={a} className="bg-card">
                  {a}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="ledger-from"
              className="text-xs text-muted-foreground mb-1.5 block"
            >
              From
            </label>
            <Input
              id="ledger-from"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              data-ocid="reports.ledger.from.input"
            />
          </div>
          <div>
            <label
              htmlFor="ledger-to"
              className="text-xs text-muted-foreground mb-1.5 block"
            >
              To
            </label>
            <Input
              id="ledger-to"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              data-ocid="reports.ledger.to.input"
            />
          </div>
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : (
        <div className="glass rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-white/3">
                  {[
                    "Date",
                    "Description",
                    "Voucher #",
                    "Debit (₹)",
                    "Credit (₹)",
                    "Balance (₹)",
                  ].map((col) => (
                    <th
                      key={col}
                      className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {!entries || entries.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-12 text-center text-muted-foreground"
                      data-ocid="reports.ledger.empty_state"
                    >
                      No ledger entries found for this period.
                    </td>
                  </tr>
                ) : (
                  (entries as LedgerEntry[]).map((entry, idx) => (
                    <tr
                      key={`${entry.voucherId}-${idx}`}
                      className={`border-b border-white/5 hover:bg-white/5 transition-colors ${
                        idx % 2 !== 0 ? "bg-white/2" : ""
                      }`}
                      data-ocid={`reports.ledger.item.${idx + 1}`}
                    >
                      <td className="px-5 py-3.5 text-muted-foreground whitespace-nowrap">
                        {formatDate(entry.date)}
                      </td>
                      <td className="px-5 py-3.5 text-foreground max-w-48 truncate">
                        {entry.description}
                      </td>
                      <td className="px-5 py-3.5">
                        <code className="text-xs text-primary font-mono">
                          #{entry.voucherId.slice(-8)}
                        </code>
                      </td>
                      <td
                        className={`px-5 py-3.5 font-mono text-right ${
                          entry.debit > 0
                            ? "text-red-400"
                            : "text-muted-foreground"
                        }`}
                      >
                        {entry.debit > 0 ? formatCurrency(entry.debit) : "—"}
                      </td>
                      <td
                        className={`px-5 py-3.5 font-mono text-right ${
                          entry.credit > 0
                            ? "text-emerald-400"
                            : "text-muted-foreground"
                        }`}
                      >
                        {entry.credit > 0 ? formatCurrency(entry.credit) : "—"}
                      </td>
                      <td
                        className={`px-5 py-3.5 font-mono font-semibold text-right ${
                          entry.balance >= 0
                            ? "text-foreground"
                            : "text-red-400"
                        }`}
                      >
                        {formatCurrency(Math.abs(entry.balance))}
                        {entry.balance < 0 && (
                          <span className="text-xs ml-1">Dr</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Day Book ─────────────────────────────────────────────────────────────────
const VOUCHER_TYPE_COLORS: Partial<Record<VoucherType, string>> = {
  Sales: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  Purchase: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  Payment: "bg-red-500/15 text-red-400 border-red-500/30",
  Receipt: "bg-purple-500/15 text-purple-400 border-purple-500/30",
  Journal: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  DebitNote: "bg-orange-500/15 text-orange-400 border-orange-500/30",
  CreditNote: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30",
  Contra: "bg-pink-500/15 text-pink-400 border-pink-500/30",
};

function DayBook() {
  const { data: vouchers, isLoading } = useVouchers();

  if (isLoading) return <Skeleton className="h-64 rounded-2xl" />;

  const sorted = [...(vouchers ?? [])].sort(
    (a, b) => Number(b.date) - Number(a.date),
  );

  const byDate = sorted.reduce(
    (acc, v) => {
      const d = formatDate(v.date);
      if (!acc[d]) acc[d] = [];
      acc[d].push(v);
      return acc;
    },
    {} as Record<string, Voucher[]>,
  );

  const handleExport = () => {
    exportCSV(
      "DayBook.csv",
      ["Date", "Voucher #", "Type", "Party", "Narration", "Amount"],
      sorted.map((v) => [
        formatDate(v.date),
        v.voucherNumber,
        v.voucherType,
        `"${v.partyName}"`,
        `"${v.narration}"`,
        v.amount.toFixed(2),
      ]),
    );
  };

  return (
    <div className="animate-fade-in">
      <SectionHeader title="Day Book" onExport={handleExport} />

      {Object.keys(byDate).length === 0 ? (
        <div
          className="glass rounded-2xl p-12 text-center text-muted-foreground"
          data-ocid="reports.daybook.empty_state"
        >
          No vouchers recorded yet.
        </div>
      ) : (
        <div className="space-y-5">
          {Object.entries(byDate).map(([date, items]) => (
            <div key={date}>
              <div className="flex items-center gap-3 mb-3">
                <div className="flex items-center gap-2 px-3 py-1 bg-primary/15 rounded-full">
                  <CalendarDays className="w-3.5 h-3.5 text-primary" />
                  <span className="text-xs font-semibold text-primary">
                    {date}
                  </span>
                </div>
                <div className="flex-1 h-px bg-white/10" />
                <span className="text-xs text-muted-foreground">
                  {items.length} entries
                </span>
              </div>
              <div className="glass rounded-2xl overflow-hidden">
                {items.map((v, idx) => (
                  <div
                    key={v.id}
                    className={`flex items-center justify-between px-5 py-3.5 hover:bg-white/5 transition-colors ${
                      idx !== items.length - 1 ? "border-b border-white/5" : ""
                    }`}
                    data-ocid={`reports.daybook.item.${idx + 1}`}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <code className="text-xs text-muted-foreground font-mono shrink-0">
                        {new Date(
                          Number(v.date) / 1_000_000,
                        ).toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </code>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold border shrink-0 ${
                          VOUCHER_TYPE_COLORS[v.voucherType] ??
                          "bg-white/5 text-muted-foreground border-white/10"
                        }`}
                      >
                        {getVoucherTypeLabel(v.voucherType)}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm text-foreground font-medium truncate">
                          {v.partyName}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {v.narration}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0 ml-4">
                      <p
                        className={`font-mono font-semibold ${
                          v.voucherType === "Sales" ||
                          v.voucherType === "Receipt"
                            ? "text-emerald-400"
                            : "text-red-400"
                        }`}
                      >
                        {formatCurrency(v.amount)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        #{v.voucherNumber}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Trial Balance ─────────────────────────────────────────────────────────────
function TrialBalanceReport() {
  const [fromDate, setFromDate] = useState("2024-01-01");
  const [toDate, setToDate] = useState("2024-12-31");
  const fromTs = useMemo(() => toTimestamp(fromDate), [fromDate]);
  const toTs = useMemo(() => toTimestamp(toDate), [toDate]);

  const { data: rows, isLoading } = useTrialBalance(fromTs, toTs);

  const totalDebit = useMemo(
    () => (rows ?? []).reduce((s, r) => s + r[1], 0),
    [rows],
  );
  const totalCredit = useMemo(
    () => (rows ?? []).reduce((s, r) => s + r[2], 0),
    [rows],
  );
  const diff = Math.abs(totalDebit - totalCredit);

  const handleExport = () => {
    if (!rows) return;
    exportCSV(
      `TrialBalance_${fromDate}_${toDate}.csv`,
      ["Account", "Debit Balance", "Credit Balance"],
      rows.map((r) => [r[0], r[1].toFixed(2), r[2].toFixed(2)]),
    );
  };

  return (
    <div className="animate-fade-in">
      <SectionHeader title="Trial Balance" onExport={handleExport} />

      <div className="glass rounded-2xl p-5 mb-5">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="trial-from"
              className="text-xs text-muted-foreground mb-1.5 block"
            >
              From
            </label>
            <Input
              id="trial-from"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              data-ocid="reports.trial.from.input"
            />
          </div>
          <div>
            <label
              htmlFor="trial-to"
              className="text-xs text-muted-foreground mb-1.5 block"
            >
              To
            </label>
            <Input
              id="trial-to"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              data-ocid="reports.trial.to.input"
            />
          </div>
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : (
        <div className="glass rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-white/3">
                  <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Account Name
                  </th>
                  <th className="px-5 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Debit (₹)
                  </th>
                  <th className="px-5 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Credit (₹)
                  </th>
                </tr>
              </thead>
              <tbody>
                {!rows || rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={3}
                      className="px-5 py-12 text-center text-muted-foreground"
                      data-ocid="reports.trial.empty_state"
                    >
                      No data available.
                    </td>
                  </tr>
                ) : (
                  rows.map((row, idx) => (
                    <tr
                      key={row[0]}
                      className={`border-b border-white/5 hover:bg-white/5 transition-colors ${
                        idx % 2 !== 0 ? "bg-white/2" : ""
                      }`}
                      data-ocid={`reports.trial.item.${idx + 1}`}
                    >
                      <td className="px-5 py-3.5 text-foreground">{row[0]}</td>
                      <td
                        className={`px-5 py-3.5 font-mono text-right ${
                          row[1] > 0 ? "text-red-400" : "text-muted-foreground"
                        }`}
                      >
                        {row[1] > 0 ? formatCurrency(row[1]) : "—"}
                      </td>
                      <td
                        className={`px-5 py-3.5 font-mono text-right ${
                          row[2] > 0
                            ? "text-emerald-400"
                            : "text-muted-foreground"
                        }`}
                      >
                        {row[2] > 0 ? formatCurrency(row[2]) : "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-white/20 bg-white/5">
                  <td className="px-5 py-4 font-bold text-foreground">Total</td>
                  <td className="px-5 py-4 font-mono font-bold text-right text-red-400">
                    {formatCurrency(totalDebit)}
                  </td>
                  <td className="px-5 py-4 font-mono font-bold text-right text-emerald-400">
                    {formatCurrency(totalCredit)}
                  </td>
                </tr>
                <tr className="bg-primary/5">
                  <td
                    className="px-5 py-3 text-sm text-muted-foreground"
                    colSpan={2}
                  >
                    Difference (should be ₹0)
                  </td>
                  <td
                    className={`px-5 py-3 font-mono font-bold text-right ${
                      diff === 0 ? "text-emerald-400" : "text-red-400"
                    }`}
                  >
                    {formatCurrency(diff)}
                    {diff === 0 ? " ✓" : ""}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── P&L Statement ────────────────────────────────────────────────────────────
function PLStatement() {
  const { data: stats, isLoading } = useDashboardStats();

  if (isLoading) return <Skeleton className="h-64 rounded-2xl" />;

  const pl = stats?.monthlyPL ?? [];
  const currentMonth = pl[pl.length - 1] as MonthlyPL | undefined;
  const prevMonth = pl[pl.length - 2] as MonthlyPL | undefined;

  const income = currentMonth?.income ?? 0;
  const expenses = currentMonth?.expenses ?? 0;
  const grossProfit = income - expenses * 0.6;
  const netProfit = currentMonth?.profit ?? 0;

  const handleExport = () => {
    if (!pl.length) return;
    exportCSV(
      "PL_Statement.csv",
      ["Month", "Income", "Expenses", "Profit"],
      pl.map((m) => [
        m.month,
        m.income.toFixed(2),
        m.expenses.toFixed(2),
        m.profit.toFixed(2),
      ]),
    );
  };

  return (
    <div className="animate-fade-in">
      <SectionHeader
        title="Profit &amp; Loss Statement"
        onExport={handleExport}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div
          className={`glass rounded-2xl p-6 ${
            netProfit >= 0 ? "border-emerald-500/30" : "border-red-500/30"
          }`}
        >
          <p className="text-xs text-muted-foreground mb-2">Net Profit</p>
          <p
            className={`font-display font-bold text-3xl ${
              netProfit >= 0 ? "text-emerald-400" : "text-red-400"
            }`}
          >
            {formatCurrency(Math.abs(netProfit))}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {netProfit >= 0 ? "Profit" : "Loss"} this period
          </p>
        </div>
        <div className="glass rounded-2xl p-6">
          <p className="text-xs text-muted-foreground mb-2">Gross Profit</p>
          <p
            className={`font-display font-bold text-3xl ${
              grossProfit >= 0 ? "text-primary" : "text-red-400"
            }`}
          >
            {formatCurrency(Math.abs(grossProfit))}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Before tax &amp; operating
          </p>
        </div>
        <div className="glass rounded-2xl p-6">
          <p className="text-xs text-muted-foreground mb-2">Previous Period</p>
          <p className="font-display font-bold text-3xl text-muted-foreground">
            {prevMonth ? formatCurrency(prevMonth.profit) : "—"}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {prevMonth?.month ?? "No prior data"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass rounded-2xl overflow-hidden">
          <div className="flex items-center gap-2 px-5 py-4 border-b border-white/10 bg-emerald-500/5">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <h3 className="font-semibold text-foreground text-sm">Income</h3>
          </div>
          <div className="divide-y divide-white/5">
            {[
              { label: "Sales Revenue", amount: income * 0.88 },
              { label: "Other Income", amount: income * 0.12 },
            ].map((item) => (
              <div
                key={item.label}
                className="flex justify-between px-5 py-3.5 hover:bg-white/5 transition-colors"
              >
                <span className="text-sm text-foreground">{item.label}</span>
                <span className="font-mono text-sm text-emerald-400">
                  {formatCurrency(item.amount)}
                </span>
              </div>
            ))}
            <div className="flex justify-between px-5 py-3.5 bg-white/5">
              <span className="font-semibold text-foreground">
                Total Income
              </span>
              <span className="font-mono font-bold text-emerald-400">
                {formatCurrency(income)}
              </span>
            </div>
          </div>
        </div>

        <div className="glass rounded-2xl overflow-hidden">
          <div className="flex items-center gap-2 px-5 py-4 border-b border-white/10 bg-red-500/5">
            <TrendingDown className="w-4 h-4 text-red-400" />
            <h3 className="font-semibold text-foreground text-sm">Expenses</h3>
          </div>
          <div className="divide-y divide-white/5">
            {[
              { label: "Purchases", amount: expenses * 0.55 },
              { label: "Operating Expenses", amount: expenses * 0.35 },
              { label: "Tax &amp; Duties", amount: expenses * 0.1 },
            ].map((item) => (
              <div
                key={item.label}
                className="flex justify-between px-5 py-3.5 hover:bg-white/5 transition-colors"
              >
                <span className="text-sm text-foreground">{item.label}</span>
                <span className="font-mono text-sm text-red-400">
                  {formatCurrency(item.amount)}
                </span>
              </div>
            ))}
            <div className="flex justify-between px-5 py-3.5 bg-white/5">
              <span className="font-semibold text-foreground">
                Total Expenses
              </span>
              <span className="font-mono font-bold text-red-400">
                {formatCurrency(expenses)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Outstanding Payments ─────────────────────────────────────────────────────
const OUTSTANDING_DATA = [
  {
    vendor: "Sharma Traders Pvt Ltd",
    invoice: "INV-2024-0891",
    invoiceDate: "2024-09-15",
    dueDate: "2024-10-15",
    amount: 142500,
  },
  {
    vendor: "Mehta Distributors",
    invoice: "INV-2024-0934",
    invoiceDate: "2024-10-01",
    dueDate: "2024-11-01",
    amount: 87200,
  },
  {
    vendor: "Kapoor &amp; Sons",
    invoice: "INV-2024-1012",
    invoiceDate: "2024-10-22",
    dueDate: "2024-11-22",
    amount: 56700,
  },
  {
    vendor: "Rajesh Enterprises",
    invoice: "INV-2024-1055",
    invoiceDate: "2024-11-05",
    dueDate: "2024-12-05",
    amount: 218900,
  },
  {
    vendor: "Gupta Wholesale",
    invoice: "INV-2024-1078",
    invoiceDate: "2024-11-20",
    dueDate: "2024-12-20",
    amount: 34500,
  },
];

function OutstandingPayments() {
  const total = OUTSTANDING_DATA.reduce((s, r) => s + r.amount, 0);

  const handleExport = () => {
    exportCSV(
      "Outstanding_Payments.csv",
      ["Vendor", "Invoice #", "Invoice Date", "Due Date", "Amount", "Aging"],
      OUTSTANDING_DATA.map((r) => [
        `"${r.vendor}"`,
        r.invoice,
        r.invoiceDate,
        r.dueDate,
        r.amount.toFixed(2),
        agingBucket(r.dueDate),
      ]),
    );
  };

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="font-display font-bold text-xl text-foreground">
            Outstanding Payments
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Total Outstanding:{" "}
            <span className="font-mono font-bold text-red-400">
              {formatCurrency(total)}
            </span>
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          onClick={handleExport}
          data-ocid="reports.outstanding.export_button"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </Button>
      </div>

      <div className="glass rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/3">
                {[
                  "Vendor",
                  "Invoice #",
                  "Invoice Date",
                  "Due Date",
                  "Amount",
                  "Aging",
                ].map((col) => (
                  <th
                    key={col}
                    className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider"
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {OUTSTANDING_DATA.map((row, idx) => {
                const isOverdue = new Date(row.dueDate) < new Date();
                return (
                  <tr
                    key={row.invoice}
                    className={`border-b border-white/5 hover:bg-white/5 transition-colors ${
                      isOverdue
                        ? "bg-red-500/5"
                        : idx % 2 !== 0
                          ? "bg-white/2"
                          : ""
                    }`}
                    data-ocid={`reports.outstanding.item.${idx + 1}`}
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        {isOverdue && (
                          <span className="w-1.5 h-1.5 rounded-full bg-red-400 shrink-0" />
                        )}
                        <span
                          className={`font-medium ${
                            isOverdue ? "text-red-300" : "text-foreground"
                          }`}
                        >
                          {row.vendor}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <code className="text-xs text-primary font-mono">
                        {row.invoice}
                      </code>
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground whitespace-nowrap">
                      {new Date(row.invoiceDate).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td
                      className={`px-5 py-3.5 whitespace-nowrap ${
                        isOverdue
                          ? "text-red-400 font-medium"
                          : "text-muted-foreground"
                      }`}
                    >
                      {new Date(row.dueDate).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td
                      className={`px-5 py-3.5 font-mono font-semibold ${
                        isOverdue ? "text-red-400" : "text-foreground"
                      }`}
                    >
                      {formatCurrency(row.amount)}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge
                        variant="outline"
                        className={`text-xs border ${agingColorClass(row.dueDate)}`}
                      >
                        {agingBucket(row.dueDate)}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
const NAV_ITEMS = [
  { id: "ledger", label: "Ledger", icon: BookOpen },
  { id: "daybook", label: "Day Book", icon: CalendarDays },
  { id: "trial", label: "Trial Balance", icon: Scale },
  { id: "pl", label: "P&L Statement", icon: TrendingUp },
  { id: "outstanding", label: "Outstanding", icon: Users },
] as const;
type ReportId = (typeof NAV_ITEMS)[number]["id"];

export default function ReportsPage() {
  const [activeReport, setActiveReport] = useState<ReportId>("ledger");

  return (
    <div className="p-6 lg:p-8 min-h-screen" data-ocid="reports.page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center">
            <BarChart3 className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="font-display font-bold text-2xl text-foreground">
              Financial Reports
            </h1>
            <p className="text-xs text-muted-foreground">
              Comprehensive business financial data
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-muted-foreground" />
            <Input
              type="date"
              defaultValue="2024-01-01"
              className="w-36 text-xs"
              data-ocid="reports.global.from.input"
            />
          </div>
          <span className="text-muted-foreground text-sm">to</span>
          <Input
            type="date"
            defaultValue="2024-12-31"
            className="w-36 text-xs"
            data-ocid="reports.global.to.input"
          />
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left sidebar nav */}
        <nav className="lg:w-56 shrink-0">
          <div className="glass rounded-2xl p-2 lg:sticky lg:top-6">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveReport(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-smooth ${
                    activeReport === item.id
                      ? "bg-primary text-primary-foreground shadow-glow-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-white/10"
                  }`}
                  data-ocid={`reports.nav.${item.id}`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Main content */}
        <main className="flex-1 min-w-0">
          {activeReport === "ledger" && <LedgerReport />}
          {activeReport === "daybook" && <DayBook />}
          {activeReport === "trial" && <TrialBalanceReport />}
          {activeReport === "pl" && <PLStatement />}
          {activeReport === "outstanding" && <OutstandingPayments />}
        </main>
      </div>
    </div>
  );
}
