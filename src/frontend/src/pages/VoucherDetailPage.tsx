import { VoucherType } from "@/backend";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  useDeleteVoucher,
  useUpdateVoucher,
  useVoucher,
} from "@/hooks/useBackend";
import { cn } from "@/lib/utils";
import type { CreateVoucherRequest, GSTBreakdown } from "@/types";
import {
  formatCurrency,
  formatDate,
  getVoucherStatusColor,
  getVoucherTypeLabel,
} from "@/types";
import { useNavigate, useParams } from "@tanstack/react-router";
import {
  ArrowLeftRight,
  BookOpen,
  ChevronLeft,
  CreditCard,
  Edit2,
  FileText,
  Minus,
  Paperclip,
  Plus,
  Receipt,
  ShoppingBag,
  TrendingUp,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

const VOUCHER_TYPE_ICON: Record<VoucherType, React.ElementType> = {
  [VoucherType.Sales]: TrendingUp,
  [VoucherType.Purchase]: ShoppingBag,
  [VoucherType.DebitNote]: Minus,
  [VoucherType.CreditNote]: Plus,
  [VoucherType.Journal]: BookOpen,
  [VoucherType.Contra]: ArrowLeftRight,
  [VoucherType.Payment]: CreditCard,
  [VoucherType.Receipt]: Receipt,
};

const VOUCHER_TYPE_COLOR: Record<VoucherType, string> = {
  [VoucherType.Sales]: "text-emerald-400",
  [VoucherType.Purchase]: "text-blue-400",
  [VoucherType.DebitNote]: "text-red-400",
  [VoucherType.CreditNote]: "text-purple-400",
  [VoucherType.Journal]: "text-amber-400",
  [VoucherType.Contra]: "text-cyan-400",
  [VoucherType.Payment]: "text-rose-400",
  [VoucherType.Receipt]: "text-teal-400",
};

const VOUCHER_TYPE_BORDER: Record<VoucherType, string> = {
  [VoucherType.Sales]: "border-l-emerald-500",
  [VoucherType.Purchase]: "border-l-blue-500",
  [VoucherType.DebitNote]: "border-l-red-500",
  [VoucherType.CreditNote]: "border-l-purple-500",
  [VoucherType.Journal]: "border-l-amber-500",
  [VoucherType.Contra]: "border-l-cyan-500",
  [VoucherType.Payment]: "border-l-rose-500",
  [VoucherType.Receipt]: "border-l-teal-500",
};

const LEDGER_ACCOUNTS = [
  "Sales Account",
  "Purchase Account",
  "Cash",
  "Bank Account",
  "Capital Account",
  "Expenses",
  "Sundry Debtors",
  "Sundry Creditors",
  "GST Payable",
  "GST Receivable",
  "Fixed Assets",
  "Loans",
];

const TAX_RATES = [5, 12, 18, 28];

function calcGST(amount: number, rate: number, isIGST: boolean): GSTBreakdown {
  const totalGst = (amount * rate) / 100;
  if (isIGST) {
    return {
      igstRate: rate,
      igstAmount: totalGst,
      cgstRate: 0,
      cgstAmount: 0,
      sgstRate: 0,
      sgstAmount: 0,
      totalGst,
    };
  }
  const half = rate / 2;
  return {
    igstRate: 0,
    igstAmount: 0,
    cgstRate: half,
    cgstAmount: totalGst / 2,
    sgstRate: half,
    sgstAmount: totalGst / 2,
    totalGst,
  };
}

export default function VoucherDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams({ strict: false }) as { id: string };
  const { data: voucher, isLoading } = useVoucher(id ?? "");
  const updateVoucher = useUpdateVoucher();
  const deleteVoucher = useDeleteVoucher();

  const [isEditing, setIsEditing] = useState(false);

  // Edit form state
  const [date, setDate] = useState("");
  const [partyName, setPartyName] = useState("");
  const [partyGstin, setPartyGstin] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [hsnCode, setHsnCode] = useState("");
  const [amount, setAmount] = useState("");
  const [gstApplicable, setGstApplicable] = useState(false);
  const [taxType, setTaxType] = useState<"IGST" | "CGST_SGST">("CGST_SGST");
  const [taxRate, setTaxRate] = useState(18);
  const [narration, setNarration] = useState("");
  const [ledgerAccount, setLedgerAccount] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (voucher) {
      const d = new Date(Number(voucher.date) / 1_000_000);
      setDate(d.toISOString().split("T")[0]);
      setPartyName(voucher.partyName);
      setPartyGstin(voucher.partyGstin ?? "");
      setInvoiceNumber(voucher.invoiceNumber ?? "");
      setHsnCode(voucher.hsnCode ?? "");
      setAmount(String(voucher.amount));
      setNarration(voucher.narration);
      setLedgerAccount(voucher.ledgerAccount);
      if (voucher.gst) {
        setGstApplicable(true);
        if (voucher.gst.igstRate > 0) {
          setTaxType("IGST");
          setTaxRate(voucher.gst.igstRate);
        } else {
          setTaxType("CGST_SGST");
          setTaxRate(voucher.gst.cgstRate * 2);
        }
      }
    }
  }, [voucher]);

  const amountNum = Number.parseFloat(amount) || 0;
  const gst =
    gstApplicable && amountNum > 0
      ? calcGST(amountNum, taxRate, taxType === "IGST")
      : null;
  const totalAmount = amountNum + (gst?.totalGst ?? 0);

  function validateEdit() {
    const e: Record<string, string> = {};
    if (!partyName.trim()) e.partyName = "Party name is required";
    if (!amount || amountNum <= 0) e.amount = "Valid amount required";
    if (!ledgerAccount) e.ledgerAccount = "Ledger account is required";
    if (partyGstin && partyGstin.length !== 15)
      e.partyGstin = "GSTIN must be 15 characters";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleUpdate() {
    if (!validateEdit() || !voucher) return;
    const req: CreateVoucherRequest = {
      voucherType: voucher.voucherType,
      date: BigInt(new Date(date).getTime() * 1_000_000),
      partyName: partyName.trim(),
      partyGstin: partyGstin.trim() || undefined,
      invoiceNumber: invoiceNumber.trim() || undefined,
      hsnCode: hsnCode.trim() || undefined,
      amount: amountNum,
      gst: gst ?? undefined,
      narration: narration.trim(),
      ledgerAccount,
      attachmentIds: voucher.attachmentIds,
    };
    try {
      await updateVoucher.mutateAsync({ id: voucher.id, req });
      toast.success("Voucher updated successfully!");
      setIsEditing(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update");
    }
  }

  async function handleDelete() {
    if (!voucher) return;
    try {
      await deleteVoucher.mutateAsync(voucher.id);
      toast.success("Voucher deleted.");
      navigate({ to: "/vouchers" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete");
    }
  }

  if (isLoading) {
    return (
      <div
        className="p-6 lg:p-8 space-y-4"
        data-ocid="voucher_detail.loading_state"
      >
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-48 w-full rounded-2xl" />
        <Skeleton className="h-32 w-full rounded-2xl" />
      </div>
    );
  }

  if (!voucher) {
    return (
      <div
        className="p-6 lg:p-8 text-center"
        data-ocid="voucher_detail.error_state"
      >
        <p className="text-muted-foreground">Voucher not found.</p>
        <Button
          variant="outline"
          className="mt-4"
          onClick={() => navigate({ to: "/vouchers" })}
        >
          Back to Vouchers
        </Button>
      </div>
    );
  }

  const TypeIcon = VOUCHER_TYPE_ICON[voucher.voucherType];

  return (
    <div className="p-6 lg:p-8 pb-24 lg:pb-8" data-ocid="voucher_detail.page">
      {/* Header */}
      <div className="flex items-start justify-between mb-6 gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate({ to: "/vouchers" })}
            data-ocid="voucher_detail.back_button"
            className="w-9 h-9 text-muted-foreground hover:text-foreground flex-shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </Button>
          <div
            className={cn(
              "w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0",
              "bg-card border border-border",
            )}
          >
            <TypeIcon
              className={cn("w-5 h-5", VOUCHER_TYPE_COLOR[voucher.voucherType])}
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display font-bold text-xl text-foreground">
                {voucher.voucherNumber}
              </h1>
              <Badge className="bg-card border border-border text-xs text-muted-foreground">
                {getVoucherTypeLabel(voucher.voucherType)}
              </Badge>
              <Badge
                className={cn(
                  "text-xs border-0 font-medium",
                  getVoucherStatusColor(voucher.status),
                )}
              >
                {voucher.status}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {voucher.partyName} · {formatDate(voucher.date)}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {voucher.status === "Draft" && !isEditing && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditing(true)}
              data-ocid="voucher_detail.edit_button"
              className="gap-1.5"
            >
              <Edit2 className="w-3.5 h-3.5" />
              Edit
            </Button>
          )}
          {isEditing && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsEditing(false)}
              data-ocid="voucher_detail.cancel_button"
            >
              <X className="w-4 h-4 mr-1" /> Cancel
            </Button>
          )}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-destructive hover:text-destructive border-destructive/30 hover:bg-destructive/5"
                data-ocid="voucher_detail.delete_button"
              >
                Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent data-ocid="voucher_detail.dialog">
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Voucher</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete {voucher.voucherNumber}? This
                  action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel data-ocid="voucher_detail.cancel_button">
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDelete}
                  className="bg-destructive hover:bg-destructive/90"
                  data-ocid="voucher_detail.confirm_button"
                >
                  {deleteVoucher.isPending ? "Deleting..." : "Delete"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      {/* Main details or edit form */}
      {!isEditing ? (
        <div className="space-y-5">
          {/* Primary card */}
          <div
            className={cn(
              "bg-card rounded-2xl border border-border border-l-4 overflow-hidden",
              VOUCHER_TYPE_BORDER[voucher.voucherType],
            )}
          >
            <div className="px-6 py-5">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Party</p>
                  <p className="text-sm font-semibold text-foreground">
                    {voucher.partyName}
                  </p>
                  {voucher.partyGstin && (
                    <p className="text-xs font-mono text-muted-foreground mt-0.5">
                      {voucher.partyGstin}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Date</p>
                  <p className="text-sm font-semibold text-foreground">
                    {formatDate(voucher.date)}
                  </p>
                </div>
                {voucher.invoiceNumber && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">
                      Invoice No.
                    </p>
                    <p className="text-sm font-semibold text-foreground">
                      {voucher.invoiceNumber}
                    </p>
                  </div>
                )}
                {voucher.hsnCode && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">
                      HSN Code
                    </p>
                    <p className="text-sm font-semibold text-foreground font-mono">
                      {voucher.hsnCode}
                    </p>
                  </div>
                )}
                <div>
                  <p className="text-xs text-muted-foreground mb-1">
                    Ledger Account
                  </p>
                  <p className="text-sm font-semibold text-foreground">
                    {voucher.ledgerAccount}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Amount</p>
                  <p className="text-base font-display font-bold text-foreground">
                    {formatCurrency(voucher.amount)}
                  </p>
                </div>
              </div>

              {/* Amount summary */}
              <div className="mt-5 pt-5 border-t border-border/50">
                <div className="flex flex-wrap items-end gap-6">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">
                      Taxable Amount
                    </p>
                    <p className="font-display font-bold text-xl text-foreground">
                      {formatCurrency(voucher.amount)}
                    </p>
                  </div>
                  {voucher.gst && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">
                        Total GST
                      </p>
                      <p className="font-display font-bold text-xl text-amber-400">
                        {formatCurrency(voucher.gst.totalGst)}
                      </p>
                    </div>
                  )}
                  <div className="ml-auto text-right">
                    <p className="text-xs text-muted-foreground mb-1">
                      Grand Total
                    </p>
                    <p className="font-display font-bold text-2xl text-primary">
                      {formatCurrency(
                        voucher.amount + (voucher.gst?.totalGst ?? 0),
                      )}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* GST breakdown table */}
            {voucher.gst && (
              <div className="px-6 pb-5">
                <div className="bg-primary/5 border border-primary/15 rounded-xl p-4">
                  <p className="text-xs font-semibold text-primary uppercase tracking-wide mb-3">
                    GST Breakdown
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {voucher.gst.igstRate > 0 ? (
                      <div className="flex justify-between gap-4">
                        <span className="text-xs text-muted-foreground">
                          IGST ({voucher.gst.igstRate}%)
                        </span>
                        <span className="text-xs font-mono font-semibold">
                          {formatCurrency(voucher.gst.igstAmount)}
                        </span>
                      </div>
                    ) : (
                      <>
                        <div className="flex justify-between gap-4">
                          <span className="text-xs text-muted-foreground">
                            CGST ({voucher.gst.cgstRate}%)
                          </span>
                          <span className="text-xs font-mono font-semibold">
                            {formatCurrency(voucher.gst.cgstAmount)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-xs text-muted-foreground">
                            SGST ({voucher.gst.sgstRate}%)
                          </span>
                          <span className="text-xs font-mono font-semibold">
                            {formatCurrency(voucher.gst.sgstAmount)}
                          </span>
                        </div>
                      </>
                    )}
                    <div className="flex justify-between gap-4">
                      <span className="text-xs text-muted-foreground">
                        Total GST
                      </span>
                      <span className="text-xs font-mono font-bold text-primary">
                        {formatCurrency(voucher.gst.totalGst)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Narration */}
          {voucher.narration && (
            <div className="bg-card rounded-2xl border border-border px-6 py-5">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                Narration
              </p>
              <p className="text-sm text-foreground leading-relaxed">
                {voucher.narration}
              </p>
            </div>
          )}

          {/* Attachments */}
          <div className="bg-card rounded-2xl border border-border px-6 py-5">
            <div className="flex items-center gap-2 mb-3">
              <Paperclip className="w-4 h-4 text-muted-foreground" />
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Attachments ({voucher.attachmentIds.length})
              </p>
            </div>
            {voucher.attachmentIds.length === 0 ? (
              <p className="text-xs text-muted-foreground">No attachments</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {voucher.attachmentIds.map((aid) => (
                  <div
                    key={aid}
                    className="bg-background/60 rounded-xl border border-border/60 p-3 flex items-center gap-2"
                  >
                    <FileText className="w-4 h-4 text-primary flex-shrink-0" />
                    <span className="text-xs text-foreground truncate">
                      {aid}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Meta */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-card rounded-2xl border border-border px-5 py-4">
              <p className="text-xs text-muted-foreground mb-1">Created</p>
              <p className="text-sm font-medium text-foreground">
                {formatDate(voucher.createdAt)}
              </p>
            </div>
            <div className="bg-card rounded-2xl border border-border px-5 py-4">
              <p className="text-xs text-muted-foreground mb-1">Last Updated</p>
              <p className="text-sm font-medium text-foreground">
                {formatDate(voucher.updatedAt)}
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* Edit Form */
        <div className="space-y-5">
          <div className="bg-amber-400/10 border border-amber-400/20 rounded-xl px-4 py-3 text-sm text-amber-400">
            Editing Draft Voucher — changes will be saved as Draft
          </div>

          {/* Basic Info */}
          <section className="bg-card rounded-2xl border border-border p-5">
            <h2 className="font-display font-semibold text-sm text-foreground mb-4 uppercase tracking-wide">
              Basic Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs mb-1.5 block text-muted-foreground">
                  Date
                </Label>
                <Input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-9 bg-background/60"
                  data-ocid="voucher_detail.date_input"
                />
              </div>
              <div>
                <Label className="text-xs mb-1.5 block text-muted-foreground">
                  Party Name *
                </Label>
                <Input
                  value={partyName}
                  onChange={(e) => {
                    setPartyName(e.target.value);
                    if (errors.partyName)
                      setErrors((p) => ({ ...p, partyName: "" }));
                  }}
                  className={cn(
                    "h-9 bg-background/60",
                    errors.partyName && "border-destructive",
                  )}
                  data-ocid="voucher_detail.party_name_input"
                />
                {errors.partyName && (
                  <p
                    className="text-xs text-destructive mt-1"
                    data-ocid="voucher_detail.party_name.field_error"
                  >
                    {errors.partyName}
                  </p>
                )}
              </div>
              <div>
                <Label className="text-xs mb-1.5 block text-muted-foreground">
                  Party GSTIN
                </Label>
                <Input
                  value={partyGstin}
                  onChange={(e) => {
                    setPartyGstin(e.target.value.toUpperCase().slice(0, 15));
                    if (errors.partyGstin)
                      setErrors((p) => ({ ...p, partyGstin: "" }));
                  }}
                  maxLength={15}
                  className={cn(
                    "h-9 bg-background/60 font-mono text-sm",
                    errors.partyGstin && "border-destructive",
                  )}
                  data-ocid="voucher_detail.gstin_input"
                />
                {errors.partyGstin && (
                  <p
                    className="text-xs text-destructive mt-1"
                    data-ocid="voucher_detail.gstin.field_error"
                  >
                    {errors.partyGstin}
                  </p>
                )}
              </div>
              <div>
                <Label className="text-xs mb-1.5 block text-muted-foreground">
                  Invoice Number
                </Label>
                <Input
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  className="h-9 bg-background/60"
                  data-ocid="voucher_detail.invoice_number_input"
                />
              </div>
              <div>
                <Label className="text-xs mb-1.5 block text-muted-foreground">
                  HSN / SAC Code
                </Label>
                <Input
                  value={hsnCode}
                  onChange={(e) => setHsnCode(e.target.value)}
                  className="h-9 bg-background/60"
                  data-ocid="voucher_detail.hsn_code_input"
                />
              </div>
            </div>
          </section>

          {/* Financial */}
          <section className="bg-card rounded-2xl border border-border p-5">
            <h2 className="font-display font-semibold text-sm text-foreground mb-4 uppercase tracking-wide">
              Financial Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs mb-1.5 block text-muted-foreground">
                  Taxable Amount (₹) *
                </Label>
                <Input
                  type="number"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    if (errors.amount) setErrors((p) => ({ ...p, amount: "" }));
                  }}
                  min={0}
                  step={0.01}
                  className={cn(
                    "h-9 bg-background/60 font-mono",
                    errors.amount && "border-destructive",
                  )}
                  data-ocid="voucher_detail.amount_input"
                />
                {errors.amount && (
                  <p
                    className="text-xs text-destructive mt-1"
                    data-ocid="voucher_detail.amount.field_error"
                  >
                    {errors.amount}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-3 pt-5">
                <button
                  type="button"
                  onClick={() => setGstApplicable(!gstApplicable)}
                  data-ocid="voucher_detail.gst_toggle"
                  className={cn(
                    "relative w-10 h-6 rounded-full transition-colors duration-200",
                    gstApplicable ? "bg-primary" : "bg-muted",
                  )}
                  aria-label="Toggle GST"
                >
                  <span
                    className={cn(
                      "absolute top-1 w-4 h-4 rounded-full bg-white transition-transform duration-200",
                      gstApplicable ? "translate-x-5" : "translate-x-1",
                    )}
                  />
                </button>
                <Label
                  className="text-sm cursor-pointer"
                  onClick={() => setGstApplicable(!gstApplicable)}
                >
                  GST Applicable
                </Label>
              </div>
              {gstApplicable && (
                <>
                  <div>
                    <Label className="text-xs mb-1.5 block text-muted-foreground">
                      Tax Type
                    </Label>
                    <Select
                      value={taxType}
                      onValueChange={(v) =>
                        setTaxType(v as "IGST" | "CGST_SGST")
                      }
                    >
                      <SelectTrigger
                        className="h-9 bg-background/60"
                        data-ocid="voucher_detail.tax_type_select"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="CGST_SGST">
                          Intrastate (CGST + SGST)
                        </SelectItem>
                        <SelectItem value="IGST">Interstate (IGST)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs mb-1.5 block text-muted-foreground">
                      Tax Rate
                    </Label>
                    <div className="flex gap-2">
                      {TAX_RATES.map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setTaxRate(r)}
                          className={cn(
                            "flex-1 h-9 rounded-lg border text-sm font-medium transition-all duration-200",
                            taxRate === r
                              ? "bg-primary/20 border-primary/50 text-primary"
                              : "bg-background/60 border-border/60 text-muted-foreground hover:border-primary/30",
                          )}
                        >
                          {r}%
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
            {gstApplicable && gst && (
              <div className="mt-4 bg-primary/5 border border-primary/15 rounded-xl p-4">
                <p className="text-xs font-semibold text-primary mb-3 uppercase tracking-wide">
                  GST Preview
                </p>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">
                    Total GST
                  </span>
                  <span className="font-mono font-bold text-sm text-primary">
                    {formatCurrency(gst.totalGst)}
                  </span>
                </div>
                <div className="flex justify-between items-center mt-2 pt-2 border-t border-primary/15">
                  <span className="text-sm font-semibold">Grand Total</span>
                  <span className="font-display font-bold text-lg text-primary">
                    {formatCurrency(totalAmount)}
                  </span>
                </div>
              </div>
            )}
          </section>

          {/* Narration + Ledger */}
          <section className="bg-card rounded-2xl border border-border p-5">
            <h2 className="font-display font-semibold text-sm text-foreground mb-4 uppercase tracking-wide">
              Narration & Ledger
            </h2>
            <div className="space-y-4">
              <div>
                <Label className="text-xs mb-1.5 block text-muted-foreground">
                  Narration
                </Label>
                <Textarea
                  value={narration}
                  onChange={(e) => setNarration(e.target.value)}
                  className="bg-background/60 resize-none"
                  rows={3}
                  data-ocid="voucher_detail.narration_textarea"
                />
              </div>
              <div>
                <Label className="text-xs mb-1.5 block text-muted-foreground">
                  Ledger Account *
                </Label>
                <Select value={ledgerAccount} onValueChange={setLedgerAccount}>
                  <SelectTrigger
                    className={cn(
                      "h-9 bg-background/60",
                      errors.ledgerAccount && "border-destructive",
                    )}
                    data-ocid="voucher_detail.ledger_select"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LEDGER_ACCOUNTS.map((acc) => (
                      <SelectItem key={acc} value={acc}>
                        {acc}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </section>

          {/* Edit Actions */}
          <div className="flex items-center gap-3 justify-end pt-2">
            <Button
              variant="outline"
              onClick={() => setIsEditing(false)}
              data-ocid="voucher_detail.cancel_button"
            >
              Cancel
            </Button>
            <Button
              onClick={handleUpdate}
              disabled={updateVoucher.isPending}
              className="shadow-glow-primary"
              data-ocid="voucher_detail.save_button"
            >
              {updateVoucher.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
