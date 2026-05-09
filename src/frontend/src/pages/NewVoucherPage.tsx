import { VoucherType } from "@/backend";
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
import { Textarea } from "@/components/ui/textarea";
import { useCreateVoucher } from "@/hooks/useBackend";
import { cn } from "@/lib/utils";
import type { CreateVoucherRequest, GSTBreakdown } from "@/types";
import { formatCurrency, formatDate, getVoucherTypeLabel } from "@/types";
import { useNavigate } from "@tanstack/react-router";
import {
  ArrowLeftRight,
  BookOpen,
  ChevronLeft,
  CreditCard,
  FileText,
  Minus,
  Plus,
  Receipt,
  ShoppingBag,
  TrendingUp,
  Upload,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

const VOUCHER_TYPE_CONFIG: {
  type: VoucherType;
  label: string;
  icon: React.ElementType;
  color: string;
}[] = [
  {
    type: VoucherType.Sales,
    label: "Sales",
    icon: TrendingUp,
    color: "text-emerald-400",
  },
  {
    type: VoucherType.Purchase,
    label: "Purchase",
    icon: ShoppingBag,
    color: "text-blue-400",
  },
  {
    type: VoucherType.DebitNote,
    label: "Debit Note",
    icon: Minus,
    color: "text-red-400",
  },
  {
    type: VoucherType.CreditNote,
    label: "Credit Note",
    icon: Plus,
    color: "text-purple-400",
  },
  {
    type: VoucherType.Journal,
    label: "Journal",
    icon: BookOpen,
    color: "text-amber-400",
  },
  {
    type: VoucherType.Contra,
    label: "Contra",
    icon: ArrowLeftRight,
    color: "text-cyan-400",
  },
  {
    type: VoucherType.Payment,
    label: "Payment",
    icon: CreditCard,
    color: "text-rose-400",
  },
  {
    type: VoucherType.Receipt,
    label: "Receipt",
    icon: Receipt,
    color: "text-teal-400",
  },
];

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
  const taxable = amount;
  const totalGst = (taxable * rate) / 100;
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

export default function NewVoucherPage() {
  const navigate = useNavigate();
  const createVoucher = useCreateVoucher();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form state
  const [voucherType, setVoucherType] = useState<VoucherType>(
    VoucherType.Sales,
  );
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [partyName, setPartyName] = useState("");
  const [partyGstin, setPartyGstin] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [hsnCode, setHsnCode] = useState("");
  const [amount, setAmount] = useState("");
  const [gstApplicable, setGstApplicable] = useState(false);
  const [taxType, setTaxType] = useState<"IGST" | "CGST_SGST">("CGST_SGST");
  const [taxRate, setTaxRate] = useState(18);
  const [narration, setNarration] = useState("");
  const [ledgerAccount, setLedgerAccount] = useState("Sales Account");
  const [attachedFiles, setAttachedFiles] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isDragging, setIsDragging] = useState(false);
  const [postMode, setPostMode] = useState<"Draft" | "Post">("Draft");

  const amountNum = Number.parseFloat(amount) || 0;
  const gst =
    gstApplicable && amountNum > 0
      ? calcGST(amountNum, taxRate, taxType === "IGST")
      : null;
  const totalAmount = amountNum + (gst?.totalGst ?? 0);

  function validate() {
    const e: Record<string, string> = {};
    if (!partyName.trim()) e.partyName = "Party name is required";
    if (!amount || amountNum <= 0) e.amount = "Valid amount required";
    if (!ledgerAccount) e.ledgerAccount = "Ledger account is required";
    if (partyGstin && partyGstin.length !== 15)
      e.partyGstin = "GSTIN must be 15 characters";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(mode: "Draft" | "Post") {
    if (!validate()) return;
    setPostMode(mode);
    const req: CreateVoucherRequest = {
      voucherType,
      date: BigInt(new Date(date).getTime() * 1_000_000),
      partyName: partyName.trim(),
      partyGstin: partyGstin.trim() || undefined,
      invoiceNumber: invoiceNumber.trim() || undefined,
      hsnCode: hsnCode.trim() || undefined,
      amount: amountNum,
      gst: gst ?? undefined,
      narration: narration.trim(),
      ledgerAccount,
      attachmentIds: [],
    };
    try {
      await createVoucher.mutateAsync(req);
      toast.success(
        mode === "Post"
          ? "Voucher posted successfully!"
          : "Voucher saved as draft!",
      );
      navigate({ to: "/vouchers" });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save voucher",
      );
    }
  }

  function handleFileDrop(files: FileList | null) {
    if (!files) return;
    const names = Array.from(files).map((f) => f.name);
    setAttachedFiles((prev) => [...prev, ...names]);
  }

  const typeConfig = VOUCHER_TYPE_CONFIG.find((t) => t.type === voucherType);

  return (
    <div
      className="p-6 lg:p-8 pb-24 lg:pb-8 min-h-full"
      data-ocid="new_voucher.page"
    >
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate({ to: "/vouchers" })}
          data-ocid="new_voucher.back_button"
          className="w-9 h-9 text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="w-5 h-5" />
        </Button>
        <div className="w-9 h-9 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center">
          <FileText className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="font-display font-bold text-2xl text-foreground">
            New Voucher
          </h1>
          <p className="text-xs text-muted-foreground">
            Create a new accounting entry
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-6">
        {/* Left: Form */}
        <div className="space-y-5">
          {/* Voucher Type */}
          <section className="bg-card rounded-2xl border border-border p-5">
            <h2 className="font-display font-semibold text-sm text-foreground mb-4 uppercase tracking-wide">
              Voucher Type
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {VOUCHER_TYPE_CONFIG.map(({ type, label, icon: Icon, color }) => (
                <button
                  key={type}
                  type="button"
                  data-ocid={`new_voucher.type_${type.toLowerCase()}.button`}
                  onClick={() => setVoucherType(type)}
                  className={cn(
                    "flex flex-col items-center gap-2 p-3 rounded-xl border text-center transition-all duration-200 text-xs font-medium",
                    voucherType === type
                      ? "bg-primary/15 border-primary/40 shadow-glow-primary text-foreground"
                      : "bg-background/60 border-border/60 text-muted-foreground hover:border-primary/30 hover:text-foreground hover:bg-card",
                  )}
                >
                  <Icon
                    className={cn("w-5 h-5", voucherType === type ? color : "")}
                  />
                  {label}
                </button>
              ))}
            </div>
          </section>

          {/* Basic Info */}
          <section className="bg-card rounded-2xl border border-border p-5">
            <h2 className="font-display font-semibold text-sm text-foreground mb-4 uppercase tracking-wide">
              Basic Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs mb-1.5 block text-muted-foreground">
                  Date *
                </Label>
                <Input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-9 bg-background/60"
                  data-ocid="new_voucher.date_input"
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
                  placeholder="Enter party / vendor name"
                  className={cn(
                    "h-9 bg-background/60",
                    errors.partyName && "border-destructive",
                  )}
                  data-ocid="new_voucher.party_name_input"
                />
                {errors.partyName && (
                  <p
                    className="text-xs text-destructive mt-1"
                    data-ocid="new_voucher.party_name.field_error"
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
                    const v = e.target.value.toUpperCase().slice(0, 15);
                    setPartyGstin(v);
                    if (errors.partyGstin)
                      setErrors((p) => ({ ...p, partyGstin: "" }));
                  }}
                  placeholder="22AAAAA0000A1Z5"
                  maxLength={15}
                  className={cn(
                    "h-9 bg-background/60 font-mono text-sm",
                    errors.partyGstin && "border-destructive",
                  )}
                  data-ocid="new_voucher.party_gstin_input"
                />
                {partyGstin && (
                  <p
                    className={cn(
                      "text-xs mt-1",
                      partyGstin.length === 15
                        ? "text-emerald-400"
                        : "text-muted-foreground",
                    )}
                  >
                    {partyGstin.length}/15 characters
                  </p>
                )}
                {errors.partyGstin && (
                  <p
                    className="text-xs text-destructive mt-1"
                    data-ocid="new_voucher.party_gstin.field_error"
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
                  placeholder="e.g. INV-2024-001"
                  className="h-9 bg-background/60"
                  data-ocid="new_voucher.invoice_number_input"
                />
              </div>
              <div>
                <Label className="text-xs mb-1.5 block text-muted-foreground">
                  HSN / SAC Code
                </Label>
                <Input
                  value={hsnCode}
                  onChange={(e) => setHsnCode(e.target.value)}
                  placeholder="e.g. 998314"
                  className="h-9 bg-background/60"
                  data-ocid="new_voucher.hsn_code_input"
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
                  placeholder="0.00"
                  min={0}
                  step={0.01}
                  className={cn(
                    "h-9 bg-background/60 font-mono",
                    errors.amount && "border-destructive",
                  )}
                  data-ocid="new_voucher.amount_input"
                />
                {errors.amount && (
                  <p
                    className="text-xs text-destructive mt-1"
                    data-ocid="new_voucher.amount.field_error"
                  >
                    {errors.amount}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3 pt-5">
                <button
                  type="button"
                  data-ocid="new_voucher.gst_toggle"
                  onClick={() => setGstApplicable(!gstApplicable)}
                  className={cn(
                    "relative w-10 h-6 rounded-full transition-colors duration-200 focus:outline-none",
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
                        data-ocid="new_voucher.tax_type_select"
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
                          data-ocid={`new_voucher.tax_rate_${r}.button`}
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

            {/* GST Breakdown */}
            {gstApplicable && gst && (
              <div className="mt-4 bg-primary/5 border border-primary/15 rounded-xl p-4">
                <p className="text-xs font-semibold text-primary mb-3 uppercase tracking-wide">
                  GST Breakdown
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                  {taxType === "IGST" ? (
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground text-xs">
                        IGST ({gst.igstRate}%)
                      </span>
                      <span className="font-mono font-semibold text-xs">
                        {formatCurrency(gst.igstAmount)}
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between gap-2">
                        <span className="text-muted-foreground text-xs">
                          CGST ({gst.cgstRate}%)
                        </span>
                        <span className="font-mono font-semibold text-xs">
                          {formatCurrency(gst.cgstAmount)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-muted-foreground text-xs">
                          SGST ({gst.sgstRate}%)
                        </span>
                        <span className="font-mono font-semibold text-xs">
                          {formatCurrency(gst.sgstAmount)}
                        </span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between gap-2 col-span-2 sm:col-span-1 border-t border-border/40 pt-2 sm:border-0 sm:pt-0">
                    <span className="text-muted-foreground text-xs">
                      Total GST
                    </span>
                    <span className="font-mono font-bold text-xs text-primary">
                      {formatCurrency(gst.totalGst)}
                    </span>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-primary/15 flex justify-between items-center">
                  <span className="text-sm font-semibold text-foreground">
                    Grand Total
                  </span>
                  <span className="font-display font-bold text-lg text-primary">
                    {formatCurrency(totalAmount)}
                  </span>
                </div>
              </div>
            )}
          </section>

          {/* Narration & Ledger */}
          <section className="bg-card rounded-2xl border border-border p-5">
            <h2 className="font-display font-semibold text-sm text-foreground mb-4 uppercase tracking-wide">
              Narration & Ledger
            </h2>
            <div className="space-y-4">
              <div>
                <Label className="text-xs mb-1.5 block text-muted-foreground">
                  Narration / Description
                </Label>
                <Textarea
                  value={narration}
                  onChange={(e) => setNarration(e.target.value)}
                  placeholder="Describe the transaction..."
                  className="bg-background/60 resize-none"
                  rows={3}
                  data-ocid="new_voucher.narration_textarea"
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
                    data-ocid="new_voucher.ledger_select"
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

          {/* Attachments */}
          <section className="bg-card rounded-2xl border border-border p-5">
            <h2 className="font-display font-semibold text-sm text-foreground mb-4 uppercase tracking-wide">
              Attachments
            </h2>
            <div
              data-ocid="new_voucher.dropzone"
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleFileDrop(e.dataTransfer.files);
              }}
              className={cn(
                "border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-200",
                isDragging
                  ? "border-primary bg-primary/5"
                  : "border-border/60 hover:border-primary/40 hover:bg-primary/3",
              )}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) =>
                e.key === "Enter" && fileInputRef.current?.click()
              }
            >
              <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">
                Drag & drop files or{" "}
                <span className="text-primary font-medium">browse</span>
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                PDF, JPG, PNG up to 10MB
              </p>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => handleFileDrop(e.target.files)}
                data-ocid="new_voucher.upload_button"
              />
            </div>
            {attachedFiles.length > 0 && (
              <div className="mt-3 space-y-1.5">
                {attachedFiles.map((f) => (
                  <div
                    key={f}
                    className="flex items-center justify-between bg-background/60 rounded-lg px-3 py-2"
                  >
                    <span className="text-xs text-foreground truncate">
                      {f}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setAttachedFiles((p) => p.filter((name) => name !== f))
                      }
                      className="ml-2 text-muted-foreground hover:text-destructive transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Form Actions */}
          <div className="flex items-center gap-3 justify-end pt-2">
            <Button
              variant="outline"
              onClick={() => navigate({ to: "/vouchers" })}
              data-ocid="new_voucher.cancel_button"
            >
              Cancel
            </Button>
            <Button
              variant="outline"
              onClick={() => handleSubmit("Draft")}
              disabled={createVoucher.isPending}
              data-ocid="new_voucher.save_draft_button"
            >
              Save as Draft
            </Button>
            <Button
              onClick={() => handleSubmit("Post")}
              disabled={createVoucher.isPending}
              className="shadow-glow-primary"
              data-ocid="new_voucher.post_button"
            >
              {createVoucher.isPending && postMode === "Post"
                ? "Posting..."
                : "Save & Post"}
            </Button>
          </div>
        </div>

        {/* Right: Live Preview */}
        <div className="hidden xl:block">
          <div className="sticky top-6">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">
              Live Preview
            </p>
            <div className="bg-card rounded-2xl border border-border overflow-hidden">
              {/* Preview header */}
              <div className="bg-primary/10 border-b border-primary/15 px-5 py-4">
                <div className="flex items-center justify-between mb-2">
                  <Badge className="bg-primary/20 text-primary border-0 text-xs">
                    {getVoucherTypeLabel(voucherType)}
                  </Badge>
                  <Badge className="bg-amber-400/10 text-amber-400 border-0 text-xs">
                    Draft
                  </Badge>
                </div>
                <p className="font-display font-bold text-lg text-foreground">
                  {partyName || (
                    <span className="text-muted-foreground/50 italic font-normal">
                      Party Name
                    </span>
                  )}
                </p>
                {partyGstin && (
                  <p className="text-xs text-muted-foreground font-mono mt-0.5">
                    {partyGstin}
                  </p>
                )}
              </div>

              <div className="px-5 py-4 space-y-3">
                {date && (
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Date</span>
                    <span className="text-foreground font-medium">
                      {formatDate(BigInt(new Date(date).getTime() * 1_000_000))}
                    </span>
                  </div>
                )}
                {invoiceNumber && (
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Invoice No.</span>
                    <span className="text-foreground font-medium">
                      {invoiceNumber}
                    </span>
                  </div>
                )}
                {hsnCode && (
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">HSN</span>
                    <span className="text-foreground font-medium">
                      {hsnCode}
                    </span>
                  </div>
                )}
                {ledgerAccount && (
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Ledger</span>
                    <span className="text-foreground font-medium">
                      {ledgerAccount}
                    </span>
                  </div>
                )}

                {amountNum > 0 && (
                  <div className="mt-3 pt-3 border-t border-border/40 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">
                        Taxable Amount
                      </span>
                      <span className="font-mono font-semibold">
                        {formatCurrency(amountNum)}
                      </span>
                    </div>
                    {gst &&
                      (taxType === "IGST" ? (
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">
                            IGST ({gst.igstRate}%)
                          </span>
                          <span className="font-mono">
                            {formatCurrency(gst.igstAmount)}
                          </span>
                        </div>
                      ) : (
                        <>
                          <div className="flex justify-between text-xs">
                            <span className="text-muted-foreground">
                              CGST ({gst.cgstRate}%)
                            </span>
                            <span className="font-mono">
                              {formatCurrency(gst.cgstAmount)}
                            </span>
                          </div>
                          <div className="flex justify-between text-xs">
                            <span className="text-muted-foreground">
                              SGST ({gst.sgstRate}%)
                            </span>
                            <span className="font-mono">
                              {formatCurrency(gst.sgstAmount)}
                            </span>
                          </div>
                        </>
                      ))}
                    <div className="flex justify-between items-center pt-2 border-t border-border/40">
                      <span className="text-sm font-semibold text-foreground">
                        Total
                      </span>
                      <span className="font-display font-bold text-xl text-primary">
                        {formatCurrency(totalAmount)}
                      </span>
                    </div>
                  </div>
                )}

                {narration && (
                  <div className="mt-3 pt-3 border-t border-border/40">
                    <p className="text-xs text-muted-foreground mb-1">
                      Narration
                    </p>
                    <p className="text-xs text-foreground line-clamp-3">
                      {narration}
                    </p>
                  </div>
                )}

                {attachedFiles.length > 0 && (
                  <div className="mt-2">
                    <p className="text-xs text-muted-foreground">
                      {attachedFiles.length} attachment
                      {attachedFiles.length > 1 ? "s" : ""}
                    </p>
                  </div>
                )}
              </div>

              {/* Voucher type color accent */}
              <div
                className={cn(
                  "h-1",
                  typeConfig?.type === "Sales" && "bg-emerald-500",
                  typeConfig?.type === "Purchase" && "bg-blue-500",
                  typeConfig?.type === "DebitNote" && "bg-red-500",
                  typeConfig?.type === "CreditNote" && "bg-purple-500",
                  typeConfig?.type === "Journal" && "bg-amber-500",
                  typeConfig?.type === "Contra" && "bg-cyan-500",
                  typeConfig?.type === "Payment" && "bg-rose-500",
                  typeConfig?.type === "Receipt" && "bg-teal-500",
                )}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
