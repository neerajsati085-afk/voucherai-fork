import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface TallyConfig {
    port: bigint;
    serverUrl: string;
    isConnected: boolean;
    companyName: string;
    totalSynced: bigint;
    lastSyncAt?: Timestamp;
}
export type Timestamp = bigint;
export interface MonthlyPL {
    month: string;
    expenses: number;
    income: number;
    profit: number;
}
export interface Document {
    id: string;
    tags: Array<string>;
    mimeType: string;
    fileName: string;
    extractedData?: ExtractedInvoiceData;
    invoiceNumber?: string;
    linkedVoucherIds: Array<string>;
    gstin?: string;
    vendorName?: string;
    uploadedAt: Timestamp;
    uploadedBy: Principal;
    fileUrl: string;
}
export interface LedgerEntry {
    balance: number;
    date: Timestamp;
    description: string;
    credit: number;
    account: string;
    voucherId: string;
    debit: number;
}
export interface DashboardStats {
    pendingPayments: number;
    monthlyPL: Array<MonthlyPL>;
    outstandingInvoices: number;
    totalExpenses: number;
    totalSales: number;
    totalPurchases: number;
    gstReceivable: number;
    gstPayable: number;
}
export interface HSNSummary {
    value: number;
    cgst: number;
    igst: number;
    sgst: number;
    unit: string;
    description: string;
    hsnCode: string;
    quantity: number;
}
export interface AppUser {
    principal: Principal;
    name: string;
    role: UserRole;
    isActive: boolean;
    email?: string;
    addedAt: Timestamp;
    lastLogin?: Timestamp;
}
export interface GSTBreakdown {
    igstRate: number;
    igstAmount: number;
    sgstRate: number;
    totalGst: number;
    cgstAmount: number;
    sgstAmount: number;
    cgstRate: number;
}
export interface Voucher {
    id: string;
    gst?: GSTBreakdown;
    attachmentIds: Array<string>;
    status: VoucherStatus;
    ledgerAccount: string;
    date: Timestamp;
    createdAt: Timestamp;
    createdBy: Principal;
    hsnCode?: string;
    voucherType: VoucherType;
    updatedAt: Timestamp;
    invoiceNumber?: string;
    voucherNumber: string;
    narration: string;
    partyName: string;
    amount: number;
    partyGstin?: string;
}
export interface GSTReport {
    period: string;
    totalCgst: number;
    totalIgst: number;
    totalSgst: number;
    totalTax: number;
    totalTaxableValue: number;
    inputTaxCredit: number;
    totalOutwardSupply: number;
    netTaxPayable: number;
}
export interface CreateVoucherRequest {
    gst?: GSTBreakdown;
    attachmentIds: Array<string>;
    ledgerAccount: string;
    date: Timestamp;
    hsnCode?: string;
    voucherType: VoucherType;
    invoiceNumber?: string;
    narration: string;
    partyName: string;
    amount: number;
    partyGstin?: string;
}
export interface AIAlert {
    id: string;
    alertType: AlertType;
    createdAt: Timestamp;
    isRead: boolean;
    message: string;
    severity: AlertSeverity;
    voucherId?: string;
}
export interface CashFlowPoint {
    balance: number;
    date: Timestamp;
    amount: number;
}
export interface GSTMismatch {
    id: string;
    detectedAt: Timestamp;
    description: string;
    severity: GSTMismatchSeverity;
    voucherId: string;
}
export interface ExtractedInvoiceData {
    taxableAmount?: number;
    cgst?: number;
    igst?: number;
    sgst?: number;
    hsnCode?: string;
    invoiceDate?: string;
    invoiceNumber?: string;
    gstin?: string;
    totalAmount?: number;
    partyName?: string;
    confidence: number;
}
export enum AlertSeverity {
    Info = "Info",
    Critical = "Critical",
    Warning = "Warning"
}
export enum AlertType {
    MissingVoucher = "MissingVoucher",
    Duplicate = "Duplicate",
    GSTMismatch = "GSTMismatch",
    UnusualTransaction = "UnusualTransaction",
    FraudDetected = "FraudDetected"
}
export enum GSTMismatchSeverity {
    Low = "Low",
    High = "High",
    Medium = "Medium"
}
export enum UserRole {
    Auditor = "Auditor",
    DataEntry = "DataEntry",
    BranchManager = "BranchManager",
    Admin = "Admin",
    Accountant = "Accountant"
}
export enum VoucherStatus {
    Posted = "Posted",
    Draft = "Draft",
    Cancelled = "Cancelled"
}
export enum VoucherType {
    Sales = "Sales",
    CreditNote = "CreditNote",
    Journal = "Journal",
    DebitNote = "DebitNote",
    Payment = "Payment",
    Purchase = "Purchase",
    Receipt = "Receipt",
    Contra = "Contra"
}
export interface backendInterface {
    addUser(principal: Principal, role: UserRole, name: string, email: string | null): Promise<AppUser>;
    copyVoucher(id: string): Promise<{
        __kind__: "ok";
        ok: Voucher;
    } | {
        __kind__: "err";
        err: string;
    }>;
    createVoucher(req: CreateVoucherRequest): Promise<{
        __kind__: "ok";
        ok: Voucher;
    } | {
        __kind__: "err";
        err: string;
    }>;
    deleteVoucher(id: string): Promise<{
        __kind__: "ok";
        ok: boolean;
    } | {
        __kind__: "err";
        err: string;
    }>;
    getAIAlerts(): Promise<Array<AIAlert>>;
    getCashFlow(days: bigint): Promise<Array<CashFlowPoint>>;
    getDashboardStats(): Promise<DashboardStats>;
    getDocuments(search: string | null, fromDate: bigint | null, toDate: bigint | null): Promise<Array<Document>>;
    getGSTMismatches(): Promise<Array<GSTMismatch>>;
    getGSTReport(period: string): Promise<GSTReport>;
    getHSNSummary(period: string): Promise<Array<HSNSummary>>;
    getLedgerReport(account: string, fromDate: bigint, toDate: bigint): Promise<Array<LedgerEntry>>;
    getTallyConfig(): Promise<TallyConfig | null>;
    getTrialBalance(fromDate: bigint, toDate: bigint): Promise<Array<[string, number, number]>>;
    getUsers(): Promise<Array<AppUser>>;
    getVoucher(id: string): Promise<Voucher | null>;
    getVouchers(voucherType: VoucherType | null, status: VoucherStatus | null, fromDate: bigint | null, toDate: bigint | null): Promise<Array<Voucher>>;
    importTallyVouchers(xmlData: string): Promise<{
        __kind__: "ok";
        ok: bigint;
    } | {
        __kind__: "err";
        err: string;
    }>;
    linkDocumentToVoucher(docId: string, voucherId: string): Promise<boolean>;
    markAlertRead(id: string): Promise<boolean>;
    saveTallyConfig(config: TallyConfig): Promise<boolean>;
    tagDocument(docId: string, tags: Array<string>): Promise<boolean>;
    updateUserRole(principal: Principal, role: UserRole): Promise<boolean>;
    updateVoucher(id: string, req: CreateVoucherRequest): Promise<{
        __kind__: "ok";
        ok: Voucher;
    } | {
        __kind__: "err";
        err: string;
    }>;
    uploadDocument(fileName: string, mimeType: string, fileUrl: string): Promise<Document>;
}
