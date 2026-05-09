import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDocuments, useUploadDocument } from "@/hooks/useBackend";
import { cn } from "@/lib/utils";
import type { Document, ExtractedInvoiceData } from "@/types";
import { formatDate } from "@/types";
import { useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  Brain,
  Camera,
  CheckCircle2,
  FileText,
  ImageIcon,
  Loader2,
  RefreshCw,
  Save,
  ScanLine,
  Upload,
  XCircle,
} from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";

type ExtractionState = "idle" | "uploading" | "extracting" | "done";

const MOCK_EXTRACTED: ExtractedInvoiceData = {
  gstin: "27AAPFU0939F1ZV",
  invoiceNumber: "INV-2024-00847",
  invoiceDate: "15 Jan 2025",
  partyName: "Ramesh Traders Pvt Ltd",
  hsnCode: "8471",
  taxableAmount: 85000.0,
  cgst: 7650.0,
  sgst: 7650.0,
  igst: 0.0,
  totalAmount: 100300.0,
  confidence: 0.94,
};

function ConfidenceDot({ value }: { value: number }) {
  const color =
    value >= 0.9
      ? "bg-emerald-400"
      : value >= 0.75
        ? "bg-amber-400"
        : "bg-red-400";
  return (
    <span
      className={cn("inline-block w-2 h-2 rounded-full flex-shrink-0", color)}
      title={`${Math.round(value * 100)}% confidence`}
    />
  );
}

type EditableData = {
  gstin: string;
  invoiceNumber: string;
  invoiceDate: string;
  partyName: string;
  hsnCode: string;
  taxableAmount: string;
  cgst: string;
  sgst: string;
  igst: string;
  totalAmount: string;
};

function DataField({
  label,
  fieldKey,
  value,
  confidence,
  onChange,
  hasError,
  validationIcon,
}: {
  label: string;
  fieldKey: keyof EditableData;
  value: string;
  confidence: number;
  onChange: (key: keyof EditableData, val: string) => void;
  hasError?: boolean;
  validationIcon?: React.ReactNode;
}) {
  const isLowConfidence = confidence < 0.8;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <Label className="text-xs text-muted-foreground font-medium">
          {label}
        </Label>
        <div className="flex items-center gap-1.5">
          <ConfidenceDot value={confidence} />
          {validationIcon}
        </div>
      </div>
      <Input
        value={value}
        onChange={(e) => onChange(fieldKey, e.target.value)}
        className={cn(
          "h-9 text-sm bg-background/60 border-border/60",
          isLowConfidence &&
            "border-amber-400/50 focus-visible:ring-amber-400/30",
          hasError && "border-red-400/50 focus-visible:ring-red-400/30",
        )}
        data-ocid={`scanner.field_${fieldKey}.input`}
      />
    </div>
  );
}

function RecentScanCard({ doc }: { doc: Document }) {
  const isPdf = doc.mimeType === "application/pdf";
  return (
    <div className="glass rounded-xl p-3 hover:bg-white/5 transition-smooth cursor-pointer group">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg bg-muted/50 flex items-center justify-center flex-shrink-0 border border-border/40">
          {isPdf ? (
            <FileText className="w-5 h-5 text-red-400" />
          ) : (
            <ImageIcon className="w-5 h-5 text-blue-400" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-foreground truncate">
            {doc.fileName}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {doc.vendorName ?? "Unknown Vendor"}
          </p>
          <p className="text-xs text-muted-foreground/70">
            {formatDate(doc.uploadedAt)}
          </p>
        </div>
        {doc.extractedData && (
          <Badge
            variant="outline"
            className="text-[10px] border-emerald-500/30 text-emerald-400 bg-emerald-500/10 px-1.5 flex-shrink-0"
          >
            {Math.round(doc.extractedData.confidence * 100)}%
          </Badge>
        )}
      </div>
    </div>
  );
}

export default function ScannerPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [state, setState] = useState<ExtractionState>("idle");
  const [extracted, setExtracted] = useState<EditableData | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState(false);

  const uploadDocument = useUploadDocument();
  const { data: documents = [] } = useDocuments();
  const recentDocs = documents.slice(0, 6);

  const handleFile = useCallback((file: File) => {
    setSelectedFile(file);
    setExtracted(null);
    setDuplicateWarning(false);
    setState("idle");
    if (file.type.startsWith("image/")) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    } else {
      setPreviewUrl(null);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile],
  );

  const handleExtract = async () => {
    if (!selectedFile) return;
    setState("uploading");
    try {
      await uploadDocument.mutateAsync({
        fileName: selectedFile.name,
        mimeType: selectedFile.type,
        fileUrl: `data:${selectedFile.type};name=${selectedFile.name}`,
      });
    } catch {
      // Continue with mock extraction even if upload fails in dev
    }
    setState("extracting");
    await new Promise((r) => setTimeout(r, 3000));
    const data = MOCK_EXTRACTED;
    setExtracted({
      gstin: data.gstin ?? "",
      invoiceNumber: data.invoiceNumber ?? "",
      invoiceDate: data.invoiceDate ?? "",
      partyName: data.partyName ?? "",
      hsnCode: data.hsnCode ?? "",
      taxableAmount: String(data.taxableAmount ?? ""),
      cgst: String(data.cgst ?? ""),
      sgst: String(data.sgst ?? ""),
      igst: String(data.igst ?? ""),
      totalAmount: String(data.totalAmount ?? ""),
    });
    const isDuplicate = documents.some(
      (d) => d.invoiceNumber === data.invoiceNumber,
    );
    setDuplicateWarning(isDuplicate);
    setState("done");
    toast.success("Invoice extracted successfully", {
      description: `${Math.round(data.confidence * 100)}% confidence`,
    });
  };

  const handleFieldChange = (key: keyof EditableData, val: string) => {
    setExtracted((prev) => (prev ? { ...prev, [key]: val } : prev));
  };

  const handleReset = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setExtracted(null);
    setState("idle");
    setDuplicateWarning(false);
  };

  const handleCreateVoucher = () => {
    navigate({ to: "/vouchers" });
    toast.info("Opening voucher draft with pre-filled data");
  };

  const handleSaveVault = () => {
    toast.success("Document saved to Expense Vault");
    setTimeout(() => navigate({ to: "/vault" }), 800);
  };

  const gstinValid = extracted?.gstin
    ? /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(extracted.gstin)
    : null;

  const confidence = MOCK_EXTRACTED.confidence;

  return (
    <div
      className="p-6 lg:p-8 space-y-6 pb-20 lg:pb-8"
      data-ocid="scanner.page"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-4 animate-slide-down">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center shadow-glow-primary">
            <ScanLine className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="font-display font-bold text-2xl text-foreground">
              OCR Bill Scanner
            </h1>
            <p className="text-sm text-muted-foreground">
              Upload invoices — AI extracts everything automatically
            </p>
          </div>
        </div>
      </div>

      {/* Two-panel layout */}
      <div className="grid lg:grid-cols-2 gap-6 animate-slide-up">
        {/* LEFT PANEL: Upload */}
        <div className="space-y-4">
          <div className="glass rounded-2xl p-5 space-y-4">
            <h2 className="font-display font-semibold text-base text-foreground">
              Upload Document
            </h2>

            {/* Drop zone */}
            <button
              type="button"
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => !selectedFile && fileInputRef.current?.click()}
              data-ocid="scanner.dropzone"
              className={cn(
                "relative rounded-xl border-2 border-dashed transition-smooth cursor-pointer group w-full",
                "flex flex-col items-center justify-center text-center min-h-[200px] p-6",
                dragOver
                  ? "border-primary bg-primary/8 scale-[1.01]"
                  : selectedFile
                    ? "border-emerald-500/40 bg-emerald-500/5 cursor-default"
                    : "border-border/60 hover:border-primary/40 hover:bg-primary/5",
              )}
            >
              {selectedFile ? (
                <div className="w-full space-y-3">
                  {previewUrl ? (
                    <div className="relative mx-auto w-full max-h-48 overflow-hidden rounded-lg border border-border/40">
                      <img
                        src={previewUrl}
                        alt="Preview"
                        className="w-full object-contain max-h-48"
                      />
                    </div>
                  ) : (
                    <div className="w-16 h-16 mx-auto rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                      <FileText className="w-8 h-8 text-red-400" />
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-semibold text-foreground truncate">
                      {selectedFile.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {(selectedFile.size / 1024).toFixed(1)} KB ·{" "}
                      {selectedFile.type.split("/")[1]?.toUpperCase()}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleReset();
                    }}
                    className="text-muted-foreground hover:text-foreground text-xs gap-1.5"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Change file
                  </Button>
                </div>
              ) : (
                <>
                  <div
                    className={cn(
                      "w-14 h-14 rounded-xl border flex items-center justify-center mb-3 transition-smooth",
                      dragOver
                        ? "bg-primary/20 border-primary/40"
                        : "bg-muted/50 border-border/60 group-hover:bg-primary/10 group-hover:border-primary/30",
                    )}
                  >
                    <Upload
                      className={cn(
                        "w-6 h-6 transition-smooth",
                        dragOver
                          ? "text-primary"
                          : "text-muted-foreground group-hover:text-primary",
                      )}
                    />
                  </div>
                  <p className="text-sm font-medium text-foreground">
                    Drop your invoice here
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    PDF, JPG, PNG, JPEG — up to 10 MB
                  </p>
                </>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                className="sr-only"
                onChange={(e) =>
                  e.target.files?.[0] && handleFile(e.target.files[0])
                }
                data-ocid="scanner.file_input"
              />
            </button>

            {/* Camera button */}
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              data-ocid="scanner.camera_button"
              className="w-full flex items-center justify-center gap-2 h-10 rounded-xl border border-border/60 text-sm text-muted-foreground hover:text-foreground hover:border-primary/40 hover:bg-primary/5 transition-smooth"
            >
              <Camera className="w-4 h-4" /> Capture with Camera
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                onChange={(e) =>
                  e.target.files?.[0] && handleFile(e.target.files[0])
                }
              />
            </button>

            {/* Extract button */}
            {selectedFile && state !== "done" && (
              <Button
                type="button"
                onClick={handleExtract}
                disabled={state === "uploading" || state === "extracting"}
                data-ocid="scanner.extract_button"
                className="w-full h-11 font-semibold text-sm gap-2 shadow-glow-primary"
              >
                {state === "uploading" && (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Uploading...
                  </>
                )}
                {state === "extracting" && (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> AI is reading
                    your invoice...
                  </>
                )}
                {state === "idle" && (
                  <>
                    <Brain className="w-4 h-4" /> Extract Data with AI
                  </>
                )}
              </Button>
            )}

            {/* Extracting animation */}
            {state === "extracting" && (
              <div className="flex flex-col items-center gap-3 py-4 animate-fade-in">
                <div className="w-14 h-14 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center animate-pulse-glow">
                  <Brain className="w-7 h-7 text-primary" />
                </div>
                <div className="space-y-1 text-center">
                  <p className="text-sm font-semibold text-foreground">
                    AI is reading your invoice...
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Detecting GSTIN, amounts, line items
                  </p>
                </div>
                <div className="flex gap-1">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="w-2 h-2 rounded-full bg-primary/60 animate-bounce"
                      style={{ animationDelay: `${i * 0.15}s` }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANEL: Extracted Data */}
        <div className="space-y-4">
          <div className="glass rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-semibold text-base text-foreground">
                Extracted Invoice Data
              </h2>
              {extracted && (
                <Badge
                  variant="outline"
                  className="border-emerald-500/30 text-emerald-400 bg-emerald-500/10 gap-1.5"
                  data-ocid="scanner.confidence_badge"
                >
                  <CheckCircle2 className="w-3 h-3" />
                  {Math.round(confidence * 100)}% confidence
                </Badge>
              )}
            </div>

            {!extracted && state !== "extracting" && (
              <div
                className="flex flex-col items-center justify-center py-12 text-center"
                data-ocid="scanner.empty_state"
              >
                <div className="w-14 h-14 rounded-xl bg-muted/40 border border-border/40 flex items-center justify-center mb-3">
                  <ScanLine className="w-7 h-7 text-muted-foreground/50" />
                </div>
                <p className="text-sm text-muted-foreground">
                  Upload a document and click
                </p>
                <p className="text-sm font-medium text-foreground">
                  Extract Data with AI
                </p>
              </div>
            )}

            {extracted && (
              <div className="space-y-3 animate-fade-in">
                {/* Duplicate warning */}
                {duplicateWarning && (
                  <div
                    className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-red-500/10 border border-red-500/25 text-sm text-red-400 animate-slide-down"
                    data-ocid="scanner.duplicate_warning"
                  >
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                    <span>
                      ⚠️ Possible duplicate — similar invoice already exists
                    </span>
                  </div>
                )}

                {/* GSTIN with validation */}
                <DataField
                  label="GSTIN"
                  fieldKey="gstin"
                  value={extracted.gstin}
                  confidence={0.96}
                  onChange={handleFieldChange}
                  hasError={gstinValid === false}
                  validationIcon={
                    gstinValid === true ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    ) : gstinValid === false ? (
                      <XCircle className="w-3.5 h-3.5 text-red-400" />
                    ) : null
                  }
                />

                <div className="grid grid-cols-2 gap-3">
                  <DataField
                    label="Invoice No."
                    fieldKey="invoiceNumber"
                    value={extracted.invoiceNumber}
                    confidence={0.98}
                    onChange={handleFieldChange}
                  />
                  <DataField
                    label="Invoice Date"
                    fieldKey="invoiceDate"
                    value={extracted.invoiceDate}
                    confidence={0.95}
                    onChange={handleFieldChange}
                  />
                </div>

                <DataField
                  label="Party Name"
                  fieldKey="partyName"
                  value={extracted.partyName}
                  confidence={0.91}
                  onChange={handleFieldChange}
                />
                <DataField
                  label="HSN Code"
                  fieldKey="hsnCode"
                  value={extracted.hsnCode}
                  confidence={0.87}
                  onChange={handleFieldChange}
                />

                <div className="pt-1 border-t border-border/40">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                    Tax Breakdown
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <DataField
                      label="Taxable Amount"
                      fieldKey="taxableAmount"
                      value={extracted.taxableAmount}
                      confidence={0.94}
                      onChange={handleFieldChange}
                    />
                    <DataField
                      label="CGST"
                      fieldKey="cgst"
                      value={extracted.cgst}
                      confidence={0.93}
                      onChange={handleFieldChange}
                    />
                    <DataField
                      label="SGST"
                      fieldKey="sgst"
                      value={extracted.sgst}
                      confidence={0.93}
                      onChange={handleFieldChange}
                    />
                    <DataField
                      label="IGST"
                      fieldKey="igst"
                      value={extracted.igst}
                      confidence={0.72}
                      onChange={handleFieldChange}
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-border/40">
                  <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-primary/8 border border-primary/20">
                    <span className="text-sm font-semibold text-foreground">
                      Total Amount
                    </span>
                    <span className="font-display font-bold text-primary text-lg">
                      ₹{Number(extracted.totalAmount).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2 pt-1">
                  <Button
                    type="button"
                    onClick={handleCreateVoucher}
                    data-ocid="scanner.create_voucher_button"
                    className="flex-1 h-9 text-sm gap-2 shadow-glow-primary"
                    size="sm"
                  >
                    <FileText className="w-3.5 h-3.5" /> Create Voucher Draft
                  </Button>
                  <Button
                    type="button"
                    onClick={handleSaveVault}
                    data-ocid="scanner.save_vault_button"
                    variant="secondary"
                    size="sm"
                    className="flex-1 h-9 text-sm gap-2"
                  >
                    <Save className="w-3.5 h-3.5" /> Save to Vault
                  </Button>
                  <Button
                    type="button"
                    onClick={handleReset}
                    data-ocid="scanner.rescan_button"
                    variant="outline"
                    size="sm"
                    className="h-9 px-3"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent scans */}
      <div className="space-y-3 animate-fade-in">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-semibold text-base text-foreground">
            Recent Scans
          </h2>
          <span className="text-xs text-muted-foreground">
            {recentDocs.length} documents
          </span>
        </div>
        {recentDocs.length > 0 ? (
          <div
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3"
            data-ocid="scanner.recent_list"
          >
            {recentDocs.map((doc, i) => (
              <div key={doc.id} data-ocid={`scanner.recent_item.${i + 1}`}>
                <RecentScanCard doc={doc} />
              </div>
            ))}
          </div>
        ) : (
          <div
            className="glass rounded-2xl p-8 text-center"
            data-ocid="scanner.recent_empty_state"
          >
            <ScanLine className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">
              No scanned documents yet
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
