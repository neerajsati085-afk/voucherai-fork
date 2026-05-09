import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useDocuments,
  useLinkDocument,
  useTagDocument,
  useUploadDocument,
  useVouchers,
} from "@/hooks/useBackend";
import { cn } from "@/lib/utils";
import type { Document } from "@/types";
import { formatDate } from "@/types";
import {
  Download,
  FileImage,
  FileText,
  FolderOpen,
  Link2,
  Plus,
  Search,
  Tag,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

const SUGGESTED_TAGS = [
  "GST Compliant",
  "Pending Review",
  "Transport",
  "Vendor Payment",
  "Expense Claim",
  "Audit Ready",
];

const TAG_PALETTE = [
  "bg-blue-500/15 text-blue-400 border-blue-500/25",
  "bg-emerald-500/15 text-emerald-400 border-emerald-500/25",
  "bg-amber-500/15 text-amber-400 border-amber-500/25",
  "bg-purple-500/15 text-purple-400 border-purple-500/25",
  "bg-rose-500/15 text-rose-400 border-rose-500/25",
  "bg-cyan-500/15 text-cyan-400 border-cyan-500/25",
];

function tagColor(tag: string) {
  const idx = SUGGESTED_TAGS.indexOf(tag) % TAG_PALETTE.length;
  if (idx >= 0) return TAG_PALETTE[idx];
  return TAG_PALETTE[Math.abs(tag.charCodeAt(0) % TAG_PALETTE.length)];
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="glass rounded-xl px-4 py-3 flex flex-col gap-0.5">
      <span className="text-xs text-muted-foreground font-medium">{label}</span>
      <span className="font-display font-bold text-xl text-foreground">
        {value}
      </span>
    </div>
  );
}

function DocCardSkeleton() {
  return (
    <div className="glass rounded-2xl p-4 space-y-3">
      <Skeleton className="w-full h-32 rounded-lg" />
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-3 w-1/2" />
      <div className="flex gap-1">
        <Skeleton className="h-5 w-16 rounded-full" />
        <Skeleton className="h-5 w-20 rounded-full" />
      </div>
    </div>
  );
}

function TagChip({ tag, onRemove }: { tag: string; onRemove: () => void }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border transition-smooth",
        tagColor(tag),
      )}
    >
      {tag}
      <button
        type="button"
        onClick={onRemove}
        className="hover:opacity-70"
        aria-label={`Remove tag ${tag}`}
      >
        <X className="w-2.5 h-2.5" />
      </button>
    </span>
  );
}

function TagManager({ docId, tags }: { docId: string; tags: string[] }) {
  const tagDocument = useTagDocument();
  const [open, setOpen] = useState(false);
  const [newTag, setNewTag] = useState("");

  const handleAdd = async (tag: string) => {
    const trimmed = tag.trim();
    if (!trimmed || tags.includes(trimmed)) return;
    await tagDocument.mutateAsync({ docId, tags: [...tags, trimmed] });
    setNewTag("");
    toast.success(`Tag "${trimmed}" added`);
  };

  const handleRemove = async (tag: string) => {
    await tagDocument.mutateAsync({
      docId,
      tags: tags.filter((t) => t !== tag),
    });
    toast.success(`Tag "${tag}" removed`);
  };

  return (
    <div className="flex flex-wrap gap-1 min-h-[22px]">
      {tags.map((tag) => (
        <TagChip key={tag} tag={tag} onRemove={() => handleRemove(tag)} />
      ))}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            data-ocid="vault.add_tag_button"
            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[11px] border border-dashed border-border/60 text-muted-foreground hover:text-foreground hover:border-primary/40 transition-smooth"
          >
            <Plus className="w-2.5 h-2.5" /> Tag
          </button>
        </PopoverTrigger>
        <PopoverContent
          className="w-56 p-3 space-y-3 bg-popover border-border/60"
          data-ocid="vault.tag_popover"
          align="start"
        >
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Add tag</Label>
            <div className="flex gap-1">
              <Input
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAdd(newTag)}
                placeholder="Type tag..."
                className="h-7 text-xs flex-1"
                data-ocid="vault.tag_input"
              />
              <Button
                type="button"
                size="sm"
                className="h-7 px-2"
                onClick={() => handleAdd(newTag)}
                disabled={!newTag.trim()}
              >
                <Plus className="w-3 h-3" />
              </Button>
            </div>
          </div>
          <div className="space-y-1.5">
            <p className="text-xs text-muted-foreground">Suggestions</p>
            <div className="flex flex-wrap gap-1">
              {SUGGESTED_TAGS.filter((t) => !tags.includes(t)).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => handleAdd(t)}
                  className={cn(
                    "text-[10px] px-1.5 py-0.5 rounded-full border font-medium transition-smooth hover:opacity-80",
                    tagColor(t),
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

function LinkVoucherModal({
  docId,
  open,
  onClose,
}: { docId: string; open: boolean; onClose: () => void }) {
  const { data: vouchers = [] } = useVouchers();
  const linkDocument = useLinkDocument();
  const [search, setSearch] = useState("");
  const [linking, setLinking] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      vouchers.filter(
        (v) =>
          v.voucherNumber.toLowerCase().includes(search.toLowerCase()) ||
          v.voucherNumber.toLowerCase().includes(search.toLowerCase()) ||
          v.partyName.toLowerCase().includes(search.toLowerCase()),
      ),
    [vouchers, search],
  );

  const handleLink = async (voucherId: string) => {
    setLinking(voucherId);
    try {
      await linkDocument.mutateAsync({ docId, voucherId });
      toast.success("Document linked to voucher");
      onClose();
    } catch {
      toast.error("Failed to link document");
    } finally {
      setLinking(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent
        className="bg-popover border-border/60 max-w-md"
        data-ocid="vault.link_modal.dialog"
      >
        <DialogHeader>
          <DialogTitle className="font-display">Link to Voucher</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by voucher no. or party name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-sm bg-background/60"
              data-ocid="vault.link_modal.search_input"
            />
          </div>
          <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
            {filtered.length === 0 ? (
              <div
                className="py-8 text-center"
                data-ocid="vault.link_modal.empty_state"
              >
                <p className="text-sm text-muted-foreground">
                  No vouchers found
                </p>
              </div>
            ) : (
              filtered.slice(0, 20).map((v, i) => (
                <div
                  key={v.id}
                  data-ocid={`vault.link_modal.voucher_item.${i + 1}`}
                  className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-muted/30 border border-border/40 hover:bg-muted/50 transition-smooth"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">
                      {v.voucherNumber}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {v.partyName ?? "—"} · {v.voucherType}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    className="h-7 px-3 text-xs ml-2 flex-shrink-0"
                    onClick={() => handleLink(v.id)}
                    disabled={linking === v.id}
                    data-ocid="vault.link_modal.confirm_button"
                  >
                    {linking === v.id ? "Linking..." : "Link"}
                  </Button>
                </div>
              ))
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            className="w-full h-9 text-sm"
            onClick={onClose}
            data-ocid="vault.link_modal.cancel_button"
          >
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DocCard({ doc, index }: { doc: Document; index: number }) {
  const [showLink, setShowLink] = useState(false);
  const isPdf = doc.mimeType === "application/pdf";

  return (
    <div
      className="glass rounded-2xl p-4 space-y-3 group hover:bg-white/5 transition-smooth animate-fade-in"
      data-ocid={`vault.document_item.${index}`}
    >
      {/* Thumbnail */}
      <div className="w-full h-32 rounded-lg bg-muted/40 border border-border/40 flex items-center justify-center overflow-hidden relative">
        {isPdf ? (
          <div className="flex flex-col items-center gap-1">
            <FileText className="w-10 h-10 text-red-400" />
            <span className="text-[10px] text-muted-foreground">
              PDF Document
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1">
            <FileImage className="w-10 h-10 text-blue-400" />
            <span className="text-[10px] text-muted-foreground">Image</span>
          </div>
        )}
        {/* Hover delete */}
        <button
          type="button"
          className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-smooth hover:bg-red-500/20"
          aria-label="Delete document"
          data-ocid={`vault.delete_button.${index}`}
          onClick={() =>
            toast.error("Delete not yet implemented — coming soon")
          }
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* File info */}
      <div className="space-y-0.5 min-w-0">
        <p
          className="text-sm font-semibold text-foreground truncate"
          title={doc.fileName}
        >
          {doc.fileName}
        </p>
        <p className="text-xs text-muted-foreground">
          {formatDate(doc.uploadedAt)}
        </p>
        {doc.vendorName && (
          <p className="text-xs text-muted-foreground/70 truncate">
            {doc.vendorName}
          </p>
        )}
      </div>

      {/* Tags */}
      <TagManager docId={doc.id} tags={doc.tags} />

      {/* Actions */}
      <div className="flex items-center gap-2 pt-1">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="flex-1 h-7 text-xs gap-1.5"
          onClick={() => setShowLink(true)}
          data-ocid={`vault.link_voucher_button.${index}`}
        >
          <Link2 className="w-3 h-3" />
          {doc.linkedVoucherIds.length > 0
            ? `Linked (${doc.linkedVoucherIds.length})`
            : "Link Voucher"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
          aria-label="Download"
          data-ocid={`vault.download_button.${index}`}
          onClick={() => toast.info("Download will open document URL")}
        >
          <Download className="w-3.5 h-3.5" />
        </Button>
      </div>

      {showLink && (
        <LinkVoucherModal
          docId={doc.id}
          open={showLink}
          onClose={() => setShowLink(false)}
        />
      )}
    </div>
  );
}

type DocTypeFilter = "All" | "PDF" | "Image";

export default function VaultPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [typeFilter, setTypeFilter] = useState<DocTypeFilter>("All");

  const uploadDocument = useUploadDocument();
  const { data: documents = [], isLoading } = useDocuments(
    search || null,
    dateFrom ? BigInt(new Date(dateFrom).getTime() * 1_000_000) : null,
    dateTo ? BigInt(new Date(dateTo).getTime() * 1_000_000) : null,
  );

  const filtered = useMemo(() => {
    if (typeFilter === "All") return documents;
    if (typeFilter === "PDF")
      return documents.filter((d) => d.mimeType === "application/pdf");
    return documents.filter((d) => d.mimeType.startsWith("image/"));
  }, [documents, typeFilter]);

  const stats = useMemo(
    () => ({
      total: documents.length,
      tagged: documents.filter((d) => d.tags.length > 0).length,
      linked: documents.filter((d) => d.linkedVoucherIds.length > 0).length,
    }),
    [documents],
  );

  const handleUpload = useCallback(
    async (file: File) => {
      try {
        await uploadDocument.mutateAsync({
          fileName: file.name,
          mimeType: file.type,
          fileUrl: `data:${file.type};name=${file.name}`,
        });
        toast.success(`"${file.name}" uploaded successfully`);
      } catch {
        toast.error("Upload failed — please try again");
      }
    },
    [uploadDocument],
  );

  const DOC_TYPE_FILTERS: DocTypeFilter[] = ["All", "PDF", "Image"];

  return (
    <div className="p-6 lg:p-8 space-y-6 pb-20 lg:pb-8" data-ocid="vault.page">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 animate-slide-down">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent/15 border border-accent/25 flex items-center justify-center shadow-glow-accent">
            <FolderOpen className="w-5 h-5 text-accent" />
          </div>
          <div>
            <h1 className="font-display font-bold text-2xl text-foreground">
              Expense Vault
            </h1>
            <p className="text-sm text-muted-foreground">
              Your audit-ready document library
            </p>
          </div>
        </div>
        <Button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadDocument.isPending}
          data-ocid="vault.upload_button"
          className="gap-2 shadow-glow-primary flex-shrink-0"
        >
          <Upload className="w-4 h-4" />
          {uploadDocument.isPending ? "Uploading..." : "Upload Document"}
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          className="sr-only"
          onChange={(e) =>
            e.target.files?.[0] && handleUpload(e.target.files[0])
          }
        />
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 animate-fade-in">
        <StatCard label="Total Documents" value={stats.total} />
        <StatCard label="Total Files" value={`${stats.total} files`} />
        <StatCard label="Tagged" value={stats.tagged} />
        <StatCard label="Linked to Vouchers" value={stats.linked} />
      </div>

      {/* Filter bar */}
      <div className="flex flex-col sm:flex-row gap-3 animate-fade-in">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by vendor, invoice no., file name..."
            className="pl-9 h-10 bg-card/60 border-border/60 text-sm"
            data-ocid="vault.search_input"
          />
        </div>
        <div className="flex gap-2">
          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="h-10 w-36 text-sm bg-card/60 border-border/60"
            data-ocid="vault.date_from_input"
            title="From date"
          />
          <Input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="h-10 w-36 text-sm bg-card/60 border-border/60"
            data-ocid="vault.date_to_input"
            title="To date"
          />
        </div>
        {/* Type filter tabs */}
        <div className="flex gap-1 bg-muted/40 rounded-xl p-1">
          {DOC_TYPE_FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setTypeFilter(f)}
              data-ocid={`vault.type_filter.${f.toLowerCase()}.tab`}
              className={cn(
                "px-3 py-1.5 rounded-lg text-sm font-medium transition-smooth",
                typeFilter === f
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Documents grid */}
      {isLoading ? (
        <div
          className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4"
          data-ocid="vault.loading_state"
        >
          {Array.from({ length: 8 }).map((_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: skeleton placeholders have no stable id
            <DocCardSkeleton key={i} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center py-20 text-center glass rounded-2xl"
          data-ocid="vault.empty_state"
        >
          <div className="w-20 h-20 rounded-2xl bg-muted/40 border border-border/40 flex items-center justify-center mb-4">
            <Tag className="w-9 h-9 text-muted-foreground/40" />
          </div>
          <h3 className="font-display font-semibold text-foreground text-lg mb-1">
            No documents yet
          </h3>
          <p className="text-sm text-muted-foreground mb-5">
            Upload your first bill to start building your expense vault
          </p>
          <Button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            data-ocid="vault.empty_upload_button"
            className="gap-2 shadow-glow-primary"
          >
            <Upload className="w-4 h-4" /> Upload First Document
          </Button>
        </div>
      ) : (
        <div
          className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4"
          data-ocid="vault.documents_list"
        >
          {filtered.map((doc, i) => (
            <DocCard key={doc.id} doc={doc} index={i + 1} />
          ))}
        </div>
      )}
    </div>
  );
}
