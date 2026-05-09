import { VoucherStatus, VoucherType } from "@/backend";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useDeleteVoucher, useVouchers } from "@/hooks/useBackend";
import {
  formatCurrency,
  formatDate,
  getVoucherStatusColor,
  getVoucherTypeLabel,
} from "@/types";
import { useNavigate } from "@tanstack/react-router";
import {
  Copy,
  Eye,
  FileText,
  Plus,
  Receipt,
  Search,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

const VOUCHER_TYPES: { label: string; value: VoucherType | "all" }[] = [
  { label: "All Types", value: "all" },
  { label: "Sales", value: VoucherType.Sales },
  { label: "Purchase", value: VoucherType.Purchase },
  { label: "Debit Note", value: VoucherType.DebitNote },
  { label: "Credit Note", value: VoucherType.CreditNote },
  { label: "Journal", value: VoucherType.Journal },
  { label: "Contra", value: VoucherType.Contra },
  { label: "Payment", value: VoucherType.Payment },
  { label: "Receipt", value: VoucherType.Receipt },
];

const VOUCHER_STATUSES: { label: string; value: VoucherStatus | "all" }[] = [
  { label: "All Status", value: "all" },
  { label: "Draft", value: VoucherStatus.Draft },
  { label: "Posted", value: VoucherStatus.Posted },
  { label: "Cancelled", value: VoucherStatus.Cancelled },
];

const TYPE_BORDER: Record<VoucherType, string> = {
  [VoucherType.Sales]: "border-l-emerald-500",
  [VoucherType.Purchase]: "border-l-blue-500",
  [VoucherType.DebitNote]: "border-l-red-500",
  [VoucherType.CreditNote]: "border-l-purple-500",
  [VoucherType.Journal]: "border-l-amber-500",
  [VoucherType.Contra]: "border-l-cyan-500",
  [VoucherType.Payment]: "border-l-rose-500",
  [VoucherType.Receipt]: "border-l-teal-500",
};

const PAGE_SIZE = 10;

export default function VouchersPage() {
  const navigate = useNavigate();
  const [typeFilter, setTypeFilter] = useState<VoucherType | "all">("all");
  const [statusFilter, setStatusFilter] = useState<VoucherStatus | "all">(
    "all",
  );
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const deleteVoucher = useDeleteVoucher();

  const fromTs = fromDate
    ? BigInt(new Date(fromDate).getTime() * 1_000_000)
    : undefined;
  const toTs = toDate
    ? BigInt(new Date(toDate).getTime() * 1_000_000)
    : undefined;

  const { data: allVouchers = [], isLoading } = useVouchers({
    voucherType: typeFilter !== "all" ? typeFilter : null,
    status: statusFilter !== "all" ? statusFilter : null,
    fromDate: fromTs ?? null,
    toDate: toTs ?? null,
  });

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return allVouchers;
    return allVouchers.filter(
      (v) =>
        v.voucherNumber.toLowerCase().includes(q) ||
        v.partyName.toLowerCase().includes(q) ||
        (v.invoiceNumber ?? "").toLowerCase().includes(q),
    );
  }, [allVouchers, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="p-6 lg:p-8 pb-24 lg:pb-8" data-ocid="vouchers.page">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center">
            <FileText className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="font-display font-bold text-2xl text-foreground leading-tight">
              Vouchers
            </h1>
            <p className="text-xs text-muted-foreground">
              {filtered.length} voucher{filtered.length !== 1 ? "s" : ""} found
            </p>
          </div>
        </div>
        <Button
          onClick={() => navigate({ to: "/vouchers/new" })}
          data-ocid="vouchers.new_button"
          className="flex items-center gap-2 shadow-glow-primary"
        >
          <Plus className="w-4 h-4" />
          New Voucher
        </Button>
      </div>

      {/* Filters */}
      <div className="glass rounded-2xl p-4 mb-6 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by voucher no., party, invoice..."
            className="pl-9 h-9 bg-background/60 border-border/60 text-sm"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            data-ocid="vouchers.search_input"
          />
        </div>

        <Select
          value={typeFilter}
          onValueChange={(v) => {
            setTypeFilter(v as VoucherType | "all");
            setPage(1);
          }}
        >
          <SelectTrigger
            className="w-[160px] h-9 bg-background/60 border-border/60 text-sm"
            data-ocid="vouchers.type_select"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {VOUCHER_TYPES.map((t) => (
              <SelectItem key={t.value} value={t.value}>
                {t.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={statusFilter}
          onValueChange={(v) => {
            setStatusFilter(v as VoucherStatus | "all");
            setPage(1);
          }}
        >
          <SelectTrigger
            className="w-[140px] h-9 bg-background/60 border-border/60 text-sm"
            data-ocid="vouchers.status_select"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {VOUCHER_STATUSES.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Input
          type="date"
          value={fromDate}
          onChange={(e) => {
            setFromDate(e.target.value);
            setPage(1);
          }}
          className="w-[140px] h-9 bg-background/60 border-border/60 text-sm"
          data-ocid="vouchers.from_date_input"
        />
        <Input
          type="date"
          value={toDate}
          onChange={(e) => {
            setToDate(e.target.value);
            setPage(1);
          }}
          className="w-[140px] h-9 bg-background/60 border-border/60 text-sm"
          data-ocid="vouchers.to_date_input"
        />
      </div>

      {/* Voucher list */}
      {isLoading ? (
        <div className="space-y-3" data-ocid="vouchers.loading_state">
          {["s1", "s2", "s3", "s4", "s5"].map((sk) => (
            <Skeleton key={sk} className="h-20 w-full rounded-2xl" />
          ))}
        </div>
      ) : paginated.length === 0 ? (
        <div
          className="glass rounded-2xl p-16 text-center flex flex-col items-center gap-4"
          data-ocid="vouchers.empty_state"
        >
          <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
            <Receipt className="w-8 h-8 text-primary/50" />
          </div>
          <div>
            <p className="font-display font-semibold text-lg text-foreground">
              No vouchers found
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              {search || typeFilter !== "all" || statusFilter !== "all"
                ? "Try adjusting your filters"
                : "Create your first voucher to get started"}
            </p>
          </div>
          <Button
            onClick={() => navigate({ to: "/vouchers/new" })}
            data-ocid="vouchers.empty_new_button"
            variant="outline"
            size="sm"
          >
            <Plus className="w-4 h-4 mr-1" /> New Voucher
          </Button>
        </div>
      ) : (
        <div className="space-y-2.5" data-ocid="vouchers.list">
          {paginated.map((voucher, i) => (
            <div
              key={voucher.id}
              data-ocid={`vouchers.item.${(page - 1) * PAGE_SIZE + i + 1}`}
              className={`relative bg-card rounded-2xl border-l-4 ${TYPE_BORDER[voucher.voucherType]} border border-border hover:border-primary/30 transition-all duration-200 hover:shadow-md hover:shadow-primary/5 cursor-pointer group`}
              onClick={() => navigate({ to: `/vouchers/${voucher.id}` })}
              onKeyDown={(e) =>
                e.key === "Enter" && navigate({ to: `/vouchers/${voucher.id}` })
              }
            >
              <div className="flex items-center gap-4 px-5 py-4">
                {/* Voucher number + type */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-display font-bold text-sm text-foreground truncate">
                      {voucher.voucherNumber}
                    </span>
                    <Badge
                      variant="outline"
                      className="text-[10px] px-1.5 py-0 h-4 border-border/60 text-muted-foreground"
                    >
                      {getVoucherTypeLabel(voucher.voucherType)}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {voucher.partyName}
                    {voucher.invoiceNumber && (
                      <span className="ml-2 text-muted-foreground/60">
                        #{voucher.invoiceNumber}
                      </span>
                    )}
                  </p>
                </div>

                {/* Date */}
                <div className="hidden sm:block text-center">
                  <p className="text-xs text-muted-foreground">
                    {formatDate(voucher.date)}
                  </p>
                </div>

                {/* Amount */}
                <div className="text-right min-w-[110px]">
                  <p className="font-display font-bold text-sm text-foreground">
                    {formatCurrency(voucher.amount)}
                  </p>
                  {voucher.gst && (
                    <p className="text-[10px] text-muted-foreground">
                      +GST {formatCurrency(voucher.gst.totalGst)}
                    </p>
                  )}
                </div>

                {/* Status */}
                <div className="hidden md:block">
                  <Badge
                    className={`text-[11px] px-2 py-0.5 border-0 font-medium ${getVoucherStatusColor(voucher.status)}`}
                  >
                    {voucher.status}
                  </Badge>
                </div>

                {/* Actions */}
                <div
                  className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => e.stopPropagation()}
                >
                  <Button
                    variant="ghost"
                    size="icon"
                    className="w-8 h-8 text-muted-foreground hover:text-foreground"
                    data-ocid={`vouchers.view_button.${(page - 1) * PAGE_SIZE + i + 1}`}
                    onClick={() => navigate({ to: `/vouchers/${voucher.id}` })}
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="w-8 h-8 text-muted-foreground hover:text-primary"
                    data-ocid={`vouchers.copy_button.${(page - 1) * PAGE_SIZE + i + 1}`}
                    onClick={() =>
                      navigate({
                        to: "/vouchers/new",
                        search: {
                          copyFrom: voucher.id,
                          partyName: voucher.partyName,
                          voucherType: String(voucher.voucherType),
                        },
                      })
                    }
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="w-8 h-8 text-muted-foreground hover:text-destructive"
                    data-ocid={`vouchers.delete_button.${(page - 1) * PAGE_SIZE + i + 1}`}
                    onClick={() => setDeleteId(voucher.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-6">
          <p className="text-xs text-muted-foreground">
            Showing {(page - 1) * PAGE_SIZE + 1}–
            {Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
              data-ocid="vouchers.pagination_prev"
            >
              Previous
            </Button>
            <span className="text-xs text-muted-foreground px-2">
              {page} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page === totalPages}
              onClick={() => setPage((p) => p + 1)}
              data-ocid="vouchers.pagination_next"
            >
              Next
            </Button>
          </div>
        </div>
      )}
      {/* Delete confirmation dialog */}
      <AlertDialog
        open={deleteId !== null}
        onOpenChange={(open) => !open && setDeleteId(null)}
      >
        <AlertDialogContent
          data-ocid="vouchers.delete_dialog"
          className="glass border-border/50 rounded-2xl"
        >
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display font-bold text-foreground">
              Delete Voucher?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground">
              This action cannot be undone. The voucher and all attached
              documents will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              data-ocid="vouchers.delete_cancel_button"
              className="rounded-xl"
              onClick={() => setDeleteId(null)}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              data-ocid="vouchers.delete_confirm_button"
              className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={async () => {
                if (!deleteId) return;
                try {
                  await deleteVoucher.mutateAsync(deleteId);
                  toast.success("Voucher deleted successfully");
                } catch {
                  toast.error("Failed to delete voucher");
                } finally {
                  setDeleteId(null);
                }
              }}
            >
              {deleteVoucher.isPending ? "Deleting..." : "Delete Voucher"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
