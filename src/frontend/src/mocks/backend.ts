import type { backendInterface, AppUser, Voucher, Document, AIAlert, GSTMismatch, CashFlowPoint, DashboardStats, GSTReport, HSNSummary, LedgerEntry, TallyConfig } from "../backend";
import { UserRole, VoucherType, VoucherStatus, AlertType, AlertSeverity, GSTMismatchSeverity } from "../backend";
import type { Principal } from "@icp-sdk/core/principal";

const now = BigInt(Date.now()) * BigInt(1_000_000);
const dayMs = BigInt(86400000) * BigInt(1_000_000);

const mockPrincipal = { toString: () => "aaaaa-aa" } as Principal;

const sampleVouchers: Voucher[] = [
  {
    id: "v1",
    voucherNumber: "SAL-001",
    voucherType: VoucherType.Sales,
    status: VoucherStatus.Posted,
    partyName: "Raj Traders Pvt Ltd",
    partyGstin: "27AAPFU0939F1ZV",
    amount: 118000,
    narration: "Sale of goods - Invoice INV-2024-001",
    ledgerAccount: "Sales Account",
    date: now - dayMs * BigInt(2),
    createdAt: now - dayMs * BigInt(2),
    updatedAt: now - dayMs * BigInt(2),
    createdBy: mockPrincipal,
    invoiceNumber: "INV-2024-001",
    attachmentIds: ["doc1"],
    gst: {
      cgstRate: 9, cgstAmount: 9000,
      sgstRate: 9, sgstAmount: 9000,
      igstRate: 0, igstAmount: 0,
      totalGst: 18000,
    },
    hsnCode: "8471",
  },
  {
    id: "v2",
    voucherNumber: "PUR-001",
    voucherType: VoucherType.Purchase,
    status: VoucherStatus.Posted,
    partyName: "Tech Supplies Co",
    partyGstin: "29AABCT1332L1ZN",
    amount: 59000,
    narration: "Purchase of office equipment",
    ledgerAccount: "Purchase Account",
    date: now - dayMs * BigInt(5),
    createdAt: now - dayMs * BigInt(5),
    updatedAt: now - dayMs * BigInt(5),
    createdBy: mockPrincipal,
    invoiceNumber: "TS-2024-045",
    attachmentIds: [],
    gst: {
      cgstRate: 9, cgstAmount: 4500,
      sgstRate: 9, sgstAmount: 4500,
      igstRate: 0, igstAmount: 0,
      totalGst: 9000,
    },
  },
  {
    id: "v3",
    voucherNumber: "PAY-001",
    voucherType: VoucherType.Payment,
    status: VoucherStatus.Draft,
    partyName: "HDFC Bank",
    amount: 25000,
    narration: "Salary payment for March 2024",
    ledgerAccount: "Bank Account",
    date: now - dayMs,
    createdAt: now - dayMs,
    updatedAt: now - dayMs,
    createdBy: mockPrincipal,
    attachmentIds: [],
  },
];

const sampleDocuments: Document[] = [
  {
    id: "doc1",
    fileName: "invoice-raj-traders-001.pdf",
    mimeType: "application/pdf",
    fileUrl: "https://example.com/doc1.pdf",
    tags: ["sales", "invoice"],
    linkedVoucherIds: ["v1"],
    gstin: "27AAPFU0939F1ZV",
    vendorName: "Raj Traders Pvt Ltd",
    invoiceNumber: "INV-2024-001",
    uploadedAt: now - dayMs * BigInt(2),
    uploadedBy: mockPrincipal,
    extractedData: {
      partyName: "Raj Traders Pvt Ltd",
      gstin: "27AAPFU0939F1ZV",
      invoiceNumber: "INV-2024-001",
      invoiceDate: "2024-03-10",
      totalAmount: 118000,
      taxableAmount: 100000,
      cgst: 9000,
      sgst: 9000,
      igst: 0,
      hsnCode: "8471",
      confidence: 0.95,
    },
  },
];

const sampleAlerts: AIAlert[] = [
  {
    id: "a1",
    alertType: AlertType.GSTMismatch,
    severity: AlertSeverity.Warning,
    message: "GST mismatch detected in voucher SAL-001 — CGST rate may be incorrect.",
    isRead: false,
    createdAt: now - dayMs,
    voucherId: "v1",
  },
  {
    id: "a2",
    alertType: AlertType.MissingVoucher,
    severity: AlertSeverity.Info,
    message: "3 transactions from HDFC Bank statement have no matching vouchers.",
    isRead: false,
    createdAt: now,
  },
];

const sampleUsers: AppUser[] = [
  {
    principal: mockPrincipal,
    name: "Arjun Sharma",
    email: "arjun@example.com",
    role: UserRole.Admin,
    isActive: true,
    addedAt: now - dayMs * BigInt(30),
    lastLogin: now - dayMs,
  },
  {
    principal: { toString: () => "bbbbb-bb" } as Principal,
    name: "Priya Mehta",
    email: "priya@example.com",
    role: UserRole.Accountant,
    isActive: true,
    addedAt: now - dayMs * BigInt(20),
    lastLogin: now,
  },
];

export const mockBackend: backendInterface = {
  getDashboardStats: async (): Promise<DashboardStats> => ({
    totalSales: 1076000,
    totalPurchases: 11278500,
    totalExpenses: 10192000,
    gstPayable: 182316,
    gstReceivable: 95000,
    pendingPayments: 345000,
    outstandingInvoices: 12,
    monthlyPL: [
      { month: "Jan", income: 850000, expenses: 620000, profit: 230000 },
      { month: "Feb", income: 920000, expenses: 700000, profit: 220000 },
      { month: "Mar", income: 1100000, expenses: 810000, profit: 290000 },
      { month: "Apr", income: 980000, expenses: 750000, profit: 230000 },
      { month: "May", income: 1250000, expenses: 890000, profit: 360000 },
      { month: "Jun", income: 1076000, expenses: 780000, profit: 296000 },
    ],
  }),

  getVouchers: async () => sampleVouchers,
  getVoucher: async (id) => sampleVouchers.find(v => v.id === id) ?? null,

  createVoucher: async (req) => ({
    __kind__: "ok" as const,
    ok: {
      ...req,
      id: "v_new",
      voucherNumber: "SAL-002",
      status: VoucherStatus.Draft,
      createdAt: now,
      updatedAt: now,
      createdBy: mockPrincipal,
      attachmentIds: req.attachmentIds,
    },
  }),

  updateVoucher: async (id, req) => ({
    __kind__: "ok" as const,
    ok: {
      ...req,
      id,
      voucherNumber: "SAL-001",
      status: VoucherStatus.Posted,
      createdAt: now,
      updatedAt: now,
      createdBy: mockPrincipal,
      attachmentIds: req.attachmentIds,
    },
  }),

  deleteVoucher: async () => ({ __kind__: "ok" as const, ok: true }),
  copyVoucher: async (id) => ({
    __kind__: "ok" as const,
    ok: { ...sampleVouchers[0], id: "v_copy_" + id },
  }),

  getDocuments: async () => sampleDocuments,
  uploadDocument: async (fileName, mimeType, fileUrl) => ({
    id: "doc_new",
    fileName,
    mimeType,
    fileUrl,
    tags: [],
    linkedVoucherIds: [],
    uploadedAt: now,
    uploadedBy: mockPrincipal,
  }),
  linkDocumentToVoucher: async () => true,
  tagDocument: async () => true,

  getAIAlerts: async () => sampleAlerts,
  markAlertRead: async () => true,

  getCashFlow: async (days): Promise<CashFlowPoint[]> => {
    const numDays = Number(days);
    return Array.from({ length: Math.min(numDays, 30) }, (_, i) => ({
      date: now - dayMs * BigInt(numDays - i),
      amount: Math.round((Math.random() - 0.4) * 50000),
      balance: 500000 + Math.round(Math.random() * 200000),
    }));
  },

  getGSTMismatches: async (): Promise<GSTMismatch[]> => [
    {
      id: "gm1",
      voucherId: "v1",
      description: "CGST rate 9% applied but 18% expected for HSN 8471",
      severity: GSTMismatchSeverity.Medium,
      detectedAt: now - dayMs,
    },
  ],

  getGSTReport: async (period): Promise<GSTReport> => ({
    period,
    totalTaxableValue: 1500000,
    totalOutwardSupply: 1770000,
    totalCgst: 135000,
    totalSgst: 135000,
    totalIgst: 0,
    totalTax: 270000,
    inputTaxCredit: 87600,
    netTaxPayable: 182400,
  }),

  getHSNSummary: async (): Promise<HSNSummary[]> => [
    { hsnCode: "8471", description: "Computers & peripherals", unit: "NOS", quantity: 45, value: 450000, cgst: 40500, sgst: 40500, igst: 0 },
    { hsnCode: "8528", description: "Monitors & displays", unit: "NOS", quantity: 20, value: 200000, cgst: 18000, sgst: 18000, igst: 0 },
  ],

  getLedgerReport: async (): Promise<LedgerEntry[]> => [
    { voucherId: "v1", account: "Sales Account", date: now - dayMs * BigInt(2), description: "Sale - Raj Traders", debit: 0, credit: 100000, balance: 450000 },
    { voucherId: "v2", account: "Purchase Account", date: now - dayMs * BigInt(5), description: "Purchase - Tech Supplies", debit: 50000, credit: 0, balance: 350000 },
  ],

  getTrialBalance: async (): Promise<Array<[string, number, number]>> => [
    ["Sales Account", 0, 450000],
    ["Purchase Account", 350000, 0],
    ["Bank Account", 280000, 0],
    ["GST Payable", 0, 182400],
  ],

  getUsers: async () => sampleUsers,
  addUser: async (principal, role, name, email) => ({
    principal,
    name,
    role,
    email: email ?? undefined,
    isActive: true,
    addedAt: now,
  }),
  updateUserRole: async () => true,

  getTallyConfig: async (): Promise<TallyConfig | null> => ({
    serverUrl: "http://localhost",
    port: BigInt(9000),
    companyName: "Demo Company",
    isConnected: false,
    totalSynced: BigInt(0),
  }),
  saveTallyConfig: async () => true,
  importTallyVouchers: async () => ({ __kind__: "ok" as const, ok: BigInt(5) }),
};
