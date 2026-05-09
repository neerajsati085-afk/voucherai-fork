import { createActor } from "@/backend";
import type {
  CreateVoucherRequest,
  TallyConfig,
  UserRole,
  VoucherStatus,
  VoucherType,
} from "@/types";
import { useActor } from "@caffeineai/core-infrastructure";
import type { Principal } from "@icp-sdk/core/principal";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

function useActorQuery() {
  return useActor(createActor);
}

export function useVouchers(filters?: {
  voucherType?: VoucherType | null;
  status?: VoucherStatus | null;
  fromDate?: bigint | null;
  toDate?: bigint | null;
}) {
  const { actor, isFetching } = useActorQuery();
  return useQuery({
    queryKey: ["vouchers", filters],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getVouchers(
        filters?.voucherType ?? null,
        filters?.status ?? null,
        filters?.fromDate ?? null,
        filters?.toDate ?? null,
      );
    },
    enabled: !!actor && !isFetching,
  });
}

export function useVoucher(id: string) {
  const { actor, isFetching } = useActorQuery();
  return useQuery({
    queryKey: ["voucher", id],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getVoucher(id);
    },
    enabled: !!actor && !isFetching && !!id,
  });
}

export function useDashboardStats() {
  const { actor, isFetching } = useActorQuery();
  return useQuery({
    queryKey: ["dashboardStats"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getDashboardStats();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useCashFlow(days = 30n) {
  const { actor, isFetching } = useActorQuery();
  return useQuery({
    queryKey: ["cashFlow", days.toString()],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getCashFlow(days);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useDocuments(
  search?: string | null,
  fromDate?: bigint | null,
  toDate?: bigint | null,
) {
  const { actor, isFetching } = useActorQuery();
  return useQuery({
    queryKey: ["documents", search, fromDate?.toString(), toDate?.toString()],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getDocuments(
        search ?? null,
        fromDate ?? null,
        toDate ?? null,
      );
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGSTReport(period: string) {
  const { actor, isFetching } = useActorQuery();
  return useQuery({
    queryKey: ["gstReport", period],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getGSTReport(period);
    },
    enabled: !!actor && !isFetching && !!period,
  });
}

export function useGSTMismatches() {
  const { actor, isFetching } = useActorQuery();
  return useQuery({
    queryKey: ["gstMismatches"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getGSTMismatches();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useHSNSummary(period: string) {
  const { actor, isFetching } = useActorQuery();
  return useQuery({
    queryKey: ["hsnSummary", period],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getHSNSummary(period);
    },
    enabled: !!actor && !isFetching && !!period,
  });
}

export function useAIAlerts() {
  const { actor, isFetching } = useActorQuery();
  return useQuery({
    queryKey: ["aiAlerts"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAIAlerts();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useUsers() {
  const { actor, isFetching } = useActorQuery();
  return useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getUsers();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useTallyConfig() {
  const { actor, isFetching } = useActorQuery();
  return useQuery({
    queryKey: ["tallyConfig"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getTallyConfig();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useTrialBalance(fromDate: bigint, toDate: bigint) {
  const { actor, isFetching } = useActorQuery();
  return useQuery({
    queryKey: ["trialBalance", fromDate.toString(), toDate.toString()],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getTrialBalance(fromDate, toDate);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useLedgerReport(
  account: string,
  fromDate: bigint,
  toDate: bigint,
) {
  const { actor, isFetching } = useActorQuery();
  return useQuery({
    queryKey: ["ledgerReport", account, fromDate.toString(), toDate.toString()],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getLedgerReport(account, fromDate, toDate);
    },
    enabled: !!actor && !isFetching && !!account,
  });
}

// ─── Mutation Hooks ───────────────────────────────────────────────────────────

export function useCreateVoucher() {
  const { actor } = useActorQuery();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (req: CreateVoucherRequest) => {
      if (!actor) throw new Error("Actor not ready");
      const result = await actor.createVoucher(req);
      if (result.__kind__ === "err") throw new Error(result.err);
      return result.ok;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vouchers"] });
      qc.invalidateQueries({ queryKey: ["dashboardStats"] });
    },
  });
}

export function useUpdateVoucher() {
  const { actor } = useActorQuery();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      req,
    }: { id: string; req: CreateVoucherRequest }) => {
      if (!actor) throw new Error("Actor not ready");
      const result = await actor.updateVoucher(id, req);
      if (result.__kind__ === "err") throw new Error(result.err);
      return result.ok;
    },
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ["vouchers"] });
      qc.invalidateQueries({ queryKey: ["voucher", id] });
    },
  });
}

export function useDeleteVoucher() {
  const { actor } = useActorQuery();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      if (!actor) throw new Error("Actor not ready");
      const result = await actor.deleteVoucher(id);
      if (result.__kind__ === "err") throw new Error(result.err);
      return result.ok;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vouchers"] });
    },
  });
}

export function useUploadDocument() {
  const { actor } = useActorQuery();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      fileName,
      mimeType,
      fileUrl,
    }: {
      fileName: string;
      mimeType: string;
      fileUrl: string;
    }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.uploadDocument(fileName, mimeType, fileUrl);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["documents"] });
    },
  });
}

export function useTagDocument() {
  const { actor } = useActorQuery();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ docId, tags }: { docId: string; tags: string[] }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.tagDocument(docId, tags);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["documents"] });
    },
  });
}

export function useLinkDocument() {
  const { actor } = useActorQuery();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      docId,
      voucherId,
    }: { docId: string; voucherId: string }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.linkDocumentToVoucher(docId, voucherId);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["documents"] });
      qc.invalidateQueries({ queryKey: ["vouchers"] });
    },
  });
}

export function useSaveUser() {
  const { actor } = useActorQuery();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      principal,
      role,
      name,
      email,
    }: {
      principal: Principal;
      role: UserRole;
      name: string;
      email: string | null;
    }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.addUser(principal, role, name, email);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"] });
    },
  });
}

export function useSaveTallyConfig() {
  const { actor } = useActorQuery();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (config: TallyConfig) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.saveTallyConfig(config);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tallyConfig"] });
    },
  });
}

export function useMarkAlertRead() {
  const { actor } = useActorQuery();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.markAlertRead(id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["aiAlerts"] });
    },
  });
}

export function useImportTallyVouchers() {
  const { actor } = useActorQuery();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (xmlData: string) => {
      if (!actor) throw new Error("Actor not ready");
      const result = await actor.importTallyVouchers(xmlData);
      if (result.__kind__ === "err") throw new Error(result.err);
      return result.ok;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vouchers"] });
    },
  });
}
