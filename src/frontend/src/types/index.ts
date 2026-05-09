import type {
  AIAlert,
  AlertSeverity,
  AlertType,
  AppUser,
  CashFlowPoint,
  CreateVoucherRequest,
  DashboardStats,
  Document,
  ExtractedInvoiceData,
  GSTBreakdown,
  GSTMismatch,
  GSTMismatchSeverity,
  GSTReport,
  HSNSummary,
  LedgerEntry,
  MonthlyPL,
  TallyConfig,
  UserRole,
  Voucher,
  VoucherStatus,
  VoucherType,
} from "@/backend";

export type {
  VoucherType,
  VoucherStatus,
  GSTBreakdown,
  Voucher,
  CreateVoucherRequest,
  Document,
  ExtractedInvoiceData,
  UserRole,
  AppUser,
  LedgerEntry,
  GSTReport,
  HSNSummary,
  GSTMismatch,
  AIAlert,
  TallyConfig,
  DashboardStats,
  MonthlyPL,
  CashFlowPoint,
  AlertType,
  AlertSeverity,
  GSTMismatchSeverity,
};

export function formatCurrency(amount: number): string {
  const formatted = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format(amount);
  return formatted;
}

export function formatDate(timestamp: bigint | number): string {
  const ms =
    typeof timestamp === "bigint" ? Number(timestamp) / 1_000_000 : timestamp;
  return new Date(ms).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function getVoucherTypeLabel(type: VoucherType): string {
  const labels: Record<VoucherType, string> = {
    Sales: "Sales",
    Purchase: "Purchase",
    DebitNote: "Debit Note",
    CreditNote: "Credit Note",
    Journal: "Journal",
    Contra: "Contra",
    Payment: "Payment",
    Receipt: "Receipt",
  };
  return labels[type] ?? type;
}

export function getVoucherStatusColor(status: VoucherStatus): string {
  switch (status) {
    case "Posted":
      return "text-emerald-400 bg-emerald-400/10";
    case "Draft":
      return "text-amber-400 bg-amber-400/10";
    case "Cancelled":
      return "text-red-400 bg-red-400/10";
    default:
      return "text-muted-foreground bg-muted";
  }
}

export function getAlertSeverityColor(severity: AlertSeverity): string {
  switch (severity) {
    case "Critical":
      return "text-red-400 bg-red-400/10 border-red-400/20";
    case "Warning":
      return "text-amber-400 bg-amber-400/10 border-amber-400/20";
    case "Info":
      return "text-blue-400 bg-blue-400/10 border-blue-400/20";
    default:
      return "text-muted-foreground";
  }
}
