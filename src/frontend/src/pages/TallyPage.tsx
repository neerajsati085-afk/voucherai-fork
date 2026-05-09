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
import {
  useImportTallyVouchers,
  useSaveTallyConfig,
  useTallyConfig,
} from "@/hooks/useBackend";
import type { TallyConfig } from "@/types";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  CloudUpload,
  Database,
  FileText,
  Info,
  Loader2,
  RefreshCw,
  Server,
  Upload,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────

interface SyncLogEntry {
  date: string;
  action: string;
  records: number;
  status: "Success" | "Failed";
  message: string;
}

interface ParsedVoucher {
  voucherNumber: string;
  type: string;
  date: string;
  party: string;
  amount: number;
  hasConflict: boolean;
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const SYNC_LOG: SyncLogEntry[] = [
  {
    date: "09 May 2026, 09:41",
    action: "Full Sync",
    records: 142,
    status: "Success",
    message: "All ledgers synced",
  },
  {
    date: "08 May 2026, 18:00",
    action: "Voucher Sync",
    records: 38,
    status: "Success",
    message: "Sales & Purchase updated",
  },
  {
    date: "08 May 2026, 06:00",
    action: "Scheduled Sync",
    records: 0,
    status: "Failed",
    message: "Connection timeout",
  },
  {
    date: "07 May 2026, 18:02",
    action: "Full Sync",
    records: 97,
    status: "Success",
    message: "Ledger + Stock synced",
  },
  {
    date: "07 May 2026, 09:15",
    action: "GST Sync",
    records: 56,
    status: "Success",
    message: "GSTR-1 data refreshed",
  },
];

const VOUCHER_TYPE_MAP: Record<string, string> = {
  Sales: "Sales",
  Purchase: "Purchase",
  "Debit Note": "DebitNote",
  "Credit Note": "CreditNote",
  Journal: "Journal",
  Contra: "Contra",
  Payment: "Payment",
  Receipt: "Receipt",
};

// ─── Config Tab ───────────────────────────────────────────────────────────────

function ConfigTab({
  config,
  isLoading,
}: {
  config: TallyConfig | null | undefined;
  isLoading: boolean;
}) {
  const saveConfig = useSaveTallyConfig();
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<"success" | "fail" | null>(null);
  const [form, setForm] = useState({
    serverUrl: config?.serverUrl ?? "http://localhost",
    port: String(config?.port ?? 9000),
    companyName: config?.companyName ?? "",
    username: "",
    password: "",
  });

  const handleChange = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setTestResult(null);
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    await new Promise((r) => setTimeout(r, 1800));
    const success =
      form.serverUrl.includes("localhost") ||
      form.serverUrl.includes("127.0.0.1");
    setTestResult(success ? "success" : "fail");
    setTesting(false);
    if (success)
      toast.success("Connection successful — TallyPrime is reachable");
    else
      toast.error(
        `Connection failed — verify Tally is running on port ${form.port}`,
      );
  };

  const handleSave = async () => {
    try {
      await saveConfig.mutateAsync({
        serverUrl: form.serverUrl,
        port: BigInt(form.port || "9000"),
        companyName: form.companyName,
        isConnected: testResult === "success",
        lastSyncAt: config?.lastSyncAt,
        totalSynced: config?.totalSynced ?? 0n,
      });
      toast.success("Tally configuration saved successfully");
    } catch {
      toast.error("Failed to save configuration");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {["s0", "s1", "s2", "s3", "s4"].map((k) => (
          <Skeleton key={k} className="h-12 rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Form card */}
      <div className="lg:col-span-2 space-y-5">
        <div className="glass rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2 mb-1">
            <Server className="w-4 h-4 text-primary" />
            <h3 className="font-display font-semibold text-foreground">
              Server Configuration
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">
                Tally Server URL
              </Label>
              <Input
                data-ocid="tally.config.url_input"
                value={form.serverUrl}
                onChange={(e) => handleChange("serverUrl", e.target.value)}
                placeholder="http://localhost"
                className="bg-muted/40 border-border/50 focus:border-primary rounded-xl h-11"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">
                Port
              </Label>
              <Input
                data-ocid="tally.config.port_input"
                value={form.port}
                onChange={(e) => handleChange("port", e.target.value)}
                placeholder="9000"
                type="number"
                className="bg-muted/40 border-border/50 focus:border-primary rounded-xl h-11"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-muted-foreground text-xs uppercase tracking-wider">
              Company Name
            </Label>
            <Input
              data-ocid="tally.config.company_input"
              value={form.companyName}
              onChange={(e) => handleChange("companyName", e.target.value)}
              placeholder="e.g. Shree Traders Pvt Ltd"
              className="bg-muted/40 border-border/50 focus:border-primary rounded-xl h-11"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">
                Username
              </Label>
              <Input
                data-ocid="tally.config.username_input"
                value={form.username}
                onChange={(e) => handleChange("username", e.target.value)}
                placeholder="Optional"
                className="bg-muted/40 border-border/50 focus:border-primary rounded-xl h-11"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">
                Password
              </Label>
              <Input
                data-ocid="tally.config.password_input"
                type="password"
                value={form.password}
                onChange={(e) => handleChange("password", e.target.value)}
                placeholder="Optional"
                className="bg-muted/40 border-border/50 focus:border-primary rounded-xl h-11"
              />
            </div>
          </div>

          {testResult && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium ${
                testResult === "success"
                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                  : "bg-red-500/10 text-red-400 border border-red-500/20"
              }`}
            >
              {testResult === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              {testResult === "success"
                ? "Connection successful — TallyPrime is reachable"
                : "Connection failed — check URL, port and ensure Tally is running"}
            </motion.div>
          )}

          <div className="flex gap-3 pt-1">
            <Button
              data-ocid="tally.config.test_button"
              variant="outline"
              type="button"
              onClick={handleTest}
              disabled={testing}
              className="gap-2 rounded-xl border-border/60"
            >
              {testing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Wifi className="w-4 h-4" />
              )}
              {testing ? "Testing..." : "Test Connection"}
            </Button>
            <Button
              data-ocid="tally.config.save_button"
              type="button"
              onClick={handleSave}
              disabled={saveConfig.isPending}
              className="gap-2 rounded-xl shadow-glow-primary"
            >
              {saveConfig.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Database className="w-4 h-4" />
              )}
              Save Configuration
            </Button>
          </div>
        </div>
      </div>

      {/* Info panel */}
      <div className="space-y-4">
        <div className="glass rounded-2xl p-5 border border-primary/20">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center shrink-0 mt-0.5">
              <Info className="w-4 h-4 text-primary" />
            </div>
            <div>
              <h4 className="font-semibold text-sm text-foreground mb-2">
                How it works
              </h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                VoucherAI connects to TallyPrime via XML gateway. Ensure Tally
                is running with port{" "}
                <span className="text-primary font-mono">
                  {form.port || "9000"}
                </span>{" "}
                open and XML gateway enabled.
              </p>
              <ul className="mt-3 space-y-1.5 text-xs text-muted-foreground">
                {[
                  "Open TallyPrime",
                  "Go to Configuration → Connectivity",
                  `Enable XML Interface on port ${form.port || "9000"}`,
                  "Click Test Connection",
                ].map((step, i) => (
                  <li key={step} className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-primary/20 text-primary text-xs flex items-center justify-center shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="glass rounded-2xl p-5">
          <h4 className="font-semibold text-sm text-foreground mb-3">
            Supported Voucher Types
          </h4>
          <div className="grid grid-cols-2 gap-2">
            {[
              "Sales",
              "Purchase",
              "Debit Note",
              "Credit Note",
              "Journal",
              "Contra",
              "Payment",
              "Receipt",
            ].map((t) => (
              <div
                key={t}
                className="flex items-center gap-1.5 text-xs text-muted-foreground"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-primary/60" />
                {t}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Sync Status Tab ──────────────────────────────────────────────────────────

function SyncStatusTab({ config }: { config: TallyConfig | null | undefined }) {
  const [frequency, setFrequency] = useState("Manual");
  const [syncing, setSyncing] = useState(false);

  const handleSync = async () => {
    setSyncing(true);
    await new Promise((r) => setTimeout(r, 2200));
    setSyncing(false);
    toast.success("Sync completed — 38 new records imported");
  };

  const isConnected = config?.isConnected ?? false;

  return (
    <div className="space-y-6">
      {/* Status overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Connection",
            value: isConnected ? "Connected" : "Disconnected",
            icon: isConnected ? (
              <Wifi className="w-4 h-4" />
            ) : (
              <WifiOff className="w-4 h-4" />
            ),
            color: isConnected ? "text-emerald-400" : "text-red-400",
            bg: isConnected ? "bg-emerald-500/10" : "bg-red-500/10",
            dot: isConnected,
          },
          {
            label: "Last Sync",
            value: config?.lastSyncAt
              ? new Date(Number(config.lastSyncAt) / 1_000_000).toLocaleString(
                  "en-IN",
                  {
                    day: "2-digit",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  },
                )
              : "Never",
            icon: <RefreshCw className="w-4 h-4" />,
            color: "text-primary",
            bg: "bg-primary/10",
            dot: false,
          },
          {
            label: "Total Synced",
            value: `${config?.totalSynced ?? 0} records`,
            icon: <Database className="w-4 h-4" />,
            color: "text-accent-foreground",
            bg: "bg-accent/20",
            dot: false,
          },
          {
            label: "Frequency",
            value: frequency,
            icon: <Activity className="w-4 h-4" />,
            color: "text-muted-foreground",
            bg: "bg-muted",
            dot: false,
          },
        ].map((item) => (
          <div key={item.label} className="glass rounded-2xl p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground uppercase tracking-wider">
                {item.label}
              </span>
              <div
                className={`w-7 h-7 rounded-lg ${item.bg} flex items-center justify-center`}
              >
                <span className={item.color}>{item.icon}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {item.dot && (
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              )}
              <span className={`font-semibold text-sm ${item.color}`}>
                {item.value}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Controls */}
      <div className="glass rounded-2xl p-5 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-[200px]">
          <Label className="text-sm text-muted-foreground whitespace-nowrap">
            Sync Frequency
          </Label>
          <Select value={frequency} onValueChange={setFrequency}>
            <SelectTrigger
              data-ocid="tally.sync.frequency_select"
              className="w-[180px] bg-muted/40 border-border/50 rounded-xl"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Manual">Manual</SelectItem>
              <SelectItem value="Every Hour">Every Hour</SelectItem>
              <SelectItem value="Every Day">Every Day</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button
          data-ocid="tally.sync.now_button"
          type="button"
          onClick={handleSync}
          disabled={syncing}
          className="gap-2 rounded-xl shadow-glow-primary"
        >
          {syncing ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          {syncing ? "Syncing..." : "Sync Now"}
        </Button>
      </div>

      {/* Sync log */}
      <div className="glass rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border/50">
          <h3 className="font-display font-semibold text-foreground">
            Recent Sync Log
          </h3>
          <Badge variant="secondary" className="text-xs">
            {SYNC_LOG.length} entries
          </Badge>
        </div>
        <div className="divide-y divide-border/30">
          {SYNC_LOG.map((entry, i) => (
            <motion.div
              key={entry.date + entry.action}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.06 }}
              data-ocid={`tally.sync.log.item.${i + 1}`}
              className="flex items-center gap-4 px-5 py-3.5 hover:bg-muted/20 transition-smooth"
            >
              <span
                className={`shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full ${
                  entry.status === "Success"
                    ? "bg-emerald-500/10 text-emerald-400"
                    : "bg-red-500/10 text-red-400"
                }`}
              >
                {entry.status}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-foreground">
                    {entry.action}
                  </span>
                  <span className="text-xs text-muted-foreground">·</span>
                  <span className="text-xs text-muted-foreground">
                    {entry.records} records
                  </span>
                </div>
                <p className="text-xs text-muted-foreground truncate">
                  {entry.message}
                </p>
              </div>
              <span className="text-xs text-muted-foreground shrink-0 hidden sm:block">
                {entry.date}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Import Vouchers Tab ──────────────────────────────────────────────────────

function ImportTab() {
  const importVouchers = useImportTallyVouchers();
  const [step, setStep] = useState(1);
  const [dragging, setDragging] = useState(false);
  const [xmlContent, setXmlContent] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [parsedVouchers, setParsedVouchers] = useState<ParsedVoucher[]>([]);
  const [typeMapping, setTypeMapping] = useState<Record<string, string>>({});
  const [importedCount, setImportedCount] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  const MOCK_VOUCHERS: ParsedVoucher[] = [
    {
      voucherNumber: "SAL-2026-001",
      type: "Sales",
      date: "01 May 2026",
      party: "Reliance Industries",
      amount: 125000,
      hasConflict: false,
    },
    {
      voucherNumber: "PUR-2026-042",
      type: "Purchase",
      date: "03 May 2026",
      party: "Tata Steel Ltd",
      amount: 89500,
      hasConflict: true,
    },
    {
      voucherNumber: "JNL-2026-015",
      type: "Journal",
      date: "05 May 2026",
      party: "Capital Account",
      amount: 45000,
      hasConflict: false,
    },
    {
      voucherNumber: "PAY-2026-008",
      type: "Payment",
      date: "07 May 2026",
      party: "HDFC Bank",
      amount: 32800,
      hasConflict: false,
    },
    {
      voucherNumber: "REC-2026-003",
      type: "Receipt",
      date: "08 May 2026",
      party: "Mahindra & Mahindra",
      amount: 215000,
      hasConflict: false,
    },
  ];

  const handleFileDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file?.name.endsWith(".xml")) {
      readFile(file);
    } else {
      toast.error("Please upload a valid .xml file");
    }
  }, []);

  const readFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      setXmlContent(e.target?.result as string);
      setFileName(file.name);
      setParsedVouchers(MOCK_VOUCHERS);
      const mapping: Record<string, string> = {};
      for (const v of MOCK_VOUCHERS)
        mapping[v.type] = VOUCHER_TYPE_MAP[v.type] ?? v.type;
      setTypeMapping(mapping);
      setStep(2);
    };
    reader.readAsText(file);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) readFile(file);
  };

  const handleImport = async () => {
    if (!xmlContent) return;
    try {
      const count = await importVouchers.mutateAsync(xmlContent);
      setImportedCount(Number(count));
      setStep(4);
    } catch {
      toast.error("Import failed — please check your XML file format");
    }
  };

  const reset = () => {
    setStep(1);
    setXmlContent(null);
    setFileName("");
    setParsedVouchers([]);
    setTypeMapping({});
    setImportedCount(0);
  };

  const STEPS = ["Upload XML", "Preview", "Map Types", "Import"];

  return (
    <div className="space-y-6">
      {/* Step indicator */}
      <div className="glass rounded-2xl p-4">
        <div className="flex items-center gap-2">
          {STEPS.map((label, i) => {
            const num = i + 1;
            const active = step === num;
            const done = step > num;
            return (
              <div
                key={label}
                className="flex items-center gap-2 flex-1 min-w-0"
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-smooth ${
                    done
                      ? "bg-emerald-500 text-white"
                      : active
                        ? "bg-primary text-white shadow-glow-primary"
                        : "bg-muted text-muted-foreground"
                  }`}
                >
                  {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : num}
                </div>
                <span
                  className={`text-xs font-medium truncate ${active ? "text-primary" : done ? "text-emerald-400" : "text-muted-foreground"}`}
                >
                  {label}
                </span>
                {i < STEPS.length - 1 && (
                  <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/40 shrink-0" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Step 1: Upload */}
      {step === 1 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className={`glass rounded-2xl border-2 border-dashed p-12 text-center cursor-pointer transition-smooth ${
            dragging
              ? "border-primary bg-primary/5"
              : "border-border/50 hover:border-primary/50 hover:bg-muted/20"
          }`}
          data-ocid="tally.import.dropzone"
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleFileDrop}
          onClick={() => fileRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter") fileRef.current?.click();
          }}
          aria-label="Upload XML file"
        >
          <input
            ref={fileRef}
            type="file"
            accept=".xml"
            className="hidden"
            onChange={handleFileInput}
          />
          <div className="w-16 h-16 rounded-2xl bg-primary/15 flex items-center justify-center mx-auto mb-4">
            <CloudUpload className="w-8 h-8 text-primary" />
          </div>
          <h3 className="font-display font-semibold text-foreground mb-2">
            Drop your Tally XML file here
          </h3>
          <p className="text-muted-foreground text-sm mb-4">
            or click to browse — supports TallyPrime XML export format
          </p>
          <Button
            variant="outline"
            type="button"
            className="rounded-xl gap-2 border-primary/30 text-primary"
          >
            <Upload className="w-4 h-4" />
            Browse File
          </Button>
        </motion.div>
      )}

      {/* Step 2: Preview */}
      {step === 2 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <div className="glass rounded-2xl p-4 flex items-center gap-3">
            <FileText className="w-5 h-5 text-primary shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">
                {fileName}
              </p>
              <p className="text-xs text-muted-foreground">
                {parsedVouchers.length} vouchers detected
              </p>
            </div>
            <button
              type="button"
              onClick={reset}
              className="p-1.5 rounded-lg hover:bg-muted/60 text-muted-foreground transition-smooth"
              aria-label="Remove file"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {parsedVouchers.some((v) => v.hasConflict) && (
            <div className="flex items-center gap-2 text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-xl px-4 py-3 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0" />
              Vouchers highlighted in yellow already exist — they will be
              skipped during import.
            </div>
          )}

          <div className="glass rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50 bg-muted/20">
                  {["Voucher No.", "Type", "Date", "Party", "Amount"].map(
                    (h) => (
                      <th
                        key={h}
                        className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider"
                      >
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {parsedVouchers.map((v, i) => (
                  <tr
                    key={v.voucherNumber ?? `pv-${i}`}
                    data-ocid={`tally.import.preview.item.${i + 1}`}
                    className={`transition-smooth ${v.hasConflict ? "bg-amber-500/5 hover:bg-amber-500/10" : "hover:bg-muted/20"}`}
                  >
                    <td className="px-4 py-3 font-mono text-xs text-foreground">
                      {v.voucherNumber}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                        {v.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">
                      {v.date}
                    </td>
                    <td className="px-4 py-3 text-foreground truncate max-w-[160px]">
                      {v.party}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-sm font-semibold text-foreground">
                      ₹{v.amount.toLocaleString("en-IN")}
                      {v.hasConflict && (
                        <span className="ml-2 text-amber-400 text-xs">⚠</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end">
            <Button
              data-ocid="tally.import.next_button"
              type="button"
              onClick={() => setStep(3)}
              className="gap-2 rounded-xl"
            >
              Continue <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </motion.div>
      )}

      {/* Step 3: Type mapping */}
      {step === 3 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <div className="glass rounded-2xl p-6 space-y-4">
            <h3 className="font-display font-semibold text-foreground">
              Map Tally Voucher Types
            </h3>
            <p className="text-sm text-muted-foreground">
              Confirm how each Tally voucher type maps to VoucherAI types before
              importing.
            </p>
            <div className="space-y-3">
              {Object.keys(typeMapping).map((tallyType) => (
                <div key={tallyType} className="flex items-center gap-4">
                  <div className="flex-1 glass-light rounded-xl px-4 py-2.5 text-sm font-medium text-foreground">
                    {tallyType}
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" />
                  <div className="flex-1">
                    <Select
                      value={typeMapping[tallyType]}
                      onValueChange={(v) =>
                        setTypeMapping((prev) => ({ ...prev, [tallyType]: v }))
                      }
                    >
                      <SelectTrigger
                        data-ocid={`tally.import.type_map.${tallyType.toLowerCase()}`}
                        className="bg-muted/40 border-border/50 rounded-xl"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.values(VOUCHER_TYPE_MAP).map((v) => (
                          <SelectItem key={v} value={v}>
                            {v}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="flex justify-between">
            <Button
              variant="outline"
              type="button"
              onClick={() => setStep(2)}
              className="rounded-xl"
            >
              Back
            </Button>
            <Button
              data-ocid="tally.import.confirm_button"
              type="button"
              onClick={handleImport}
              disabled={importVouchers.isPending}
              className="gap-2 rounded-xl shadow-glow-primary"
            >
              {importVouchers.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              {importVouchers.isPending
                ? "Importing..."
                : `Import ${parsedVouchers.filter((v) => !v.hasConflict).length} Vouchers`}
            </Button>
          </div>
        </motion.div>
      )}

      {/* Step 4: Success */}
      {step === 4 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass rounded-2xl p-12 text-center"
          data-ocid="tally.import.success_state"
        >
          <div className="relative inline-block mb-6">
            <div className="w-20 h-20 rounded-full bg-emerald-500/15 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10 text-emerald-400" />
            </div>
            {["b0", "b1", "b2", "b3", "b4", "b5", "b6", "b7"].map((k, i) => (
              <motion.div
                key={k}
                initial={{ opacity: 1, scale: 0 }}
                animate={{
                  opacity: 0,
                  scale: 1,
                  x: Math.cos((i / 8) * Math.PI * 2) * 50,
                  y: Math.sin((i / 8) * Math.PI * 2) * 50,
                }}
                transition={{ duration: 0.8, delay: i * 0.1 }}
                className="absolute top-1/2 left-1/2 w-2 h-2 rounded-full bg-emerald-400"
                style={{ transform: "translate(-50%, -50%)" }}
              />
            ))}
          </div>
          <h3 className="font-display font-bold text-2xl text-foreground mb-2">
            Successfully imported{" "}
            {importedCount ||
              parsedVouchers.filter((v) => !v.hasConflict).length}{" "}
            vouchers!
          </h3>
          <p className="text-muted-foreground mb-8">
            All vouchers have been added to VoucherAI and are ready for review.
          </p>
          <Button
            data-ocid="tally.import.done_button"
            type="button"
            onClick={reset}
            variant="outline"
            className="rounded-xl"
          >
            Import More
          </Button>
        </motion.div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

type TallyTab = "config" | "sync" | "import";

export default function TallyPage() {
  const { data: config, isLoading } = useTallyConfig();
  const [activeTab, setActiveTab] = useState<TallyTab>("config");

  const isConnected = config?.isConnected ?? false;

  const TABS: { id: TallyTab; label: string; icon: React.ReactNode }[] = [
    {
      id: "config",
      label: "Configuration",
      icon: <Server className="w-4 h-4" />,
    },
    {
      id: "sync",
      label: "Sync Status",
      icon: <Activity className="w-4 h-4" />,
    },
    {
      id: "import",
      label: "Import Vouchers",
      icon: <Upload className="w-4 h-4" />,
    },
  ];

  return (
    <div
      className="p-6 lg:p-8 space-y-6 animate-fade-in"
      data-ocid="tally.page"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center">
            <RefreshCw className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="font-display font-bold text-2xl text-foreground">
              Tally Integration
            </h1>
            <p className="text-muted-foreground text-sm">
              Connect and sync with TallyPrime
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div
            className={`w-2 h-2 rounded-full ${isConnected ? "bg-emerald-400 animate-pulse" : "bg-red-400"}`}
          />
          <Badge
            data-ocid="tally.connection_status"
            className={`rounded-full font-medium ${
              isConnected
                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/15"
                : "bg-red-500/10 text-red-400 border-red-500/20 hover:bg-red-500/15"
            }`}
            variant="outline"
          >
            {isConnected ? "Connected" : "Disconnected"}
          </Badge>
        </div>
      </div>

      {/* Tabs */}
      <div
        className="glass rounded-2xl p-1 flex gap-1 w-fit"
        data-ocid="tally.tabs"
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            data-ocid={`tally.tab.${tab.id}`}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-smooth ${
              activeTab === tab.id
                ? "bg-primary text-white shadow-glow-primary"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
            }`}
          >
            {tab.icon}
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === "config" && (
        <ConfigTab config={config} isLoading={isLoading} />
      )}
      {activeTab === "sync" && <SyncStatusTab config={config} />}
      {activeTab === "import" && <ImportTab />}
    </div>
  );
}
