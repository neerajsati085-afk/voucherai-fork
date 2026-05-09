import CommonTypes "common";

module {
  // ── Voucher ──────────────────────────────────────────────────────────────────

  public type VoucherType = {
    #Sales;
    #Purchase;
    #DebitNote;
    #CreditNote;
    #Journal;
    #Contra;
    #Payment;
    #Receipt;
  };

  public type VoucherStatus = {
    #Draft;
    #Posted;
    #Cancelled;
  };

  public type GSTBreakdown = {
    cgstRate : Float;
    sgstRate : Float;
    igstRate : Float;
    cgstAmount : Float;
    sgstAmount : Float;
    igstAmount : Float;
    totalGst : Float;
  };

  public type Voucher = {
    id : Text;
    voucherNumber : Text;
    voucherType : VoucherType;
    status : VoucherStatus;
    date : CommonTypes.Timestamp;
    partyName : Text;
    partyGstin : ?Text;
    amount : Float;
    gst : ?GSTBreakdown;
    narration : Text;
    ledgerAccount : Text;
    attachmentIds : [Text];
    createdBy : Principal;
    createdAt : CommonTypes.Timestamp;
    updatedAt : CommonTypes.Timestamp;
    hsnCode : ?Text;
    invoiceNumber : ?Text;
  };

  public type CreateVoucherRequest = {
    voucherType : VoucherType;
    date : CommonTypes.Timestamp;
    partyName : Text;
    partyGstin : ?Text;
    amount : Float;
    gst : ?GSTBreakdown;
    narration : Text;
    ledgerAccount : Text;
    attachmentIds : [Text];
    hsnCode : ?Text;
    invoiceNumber : ?Text;
  };

  // ── Document / OCR ───────────────────────────────────────────────────────────

  public type ExtractedInvoiceData = {
    gstin : ?Text;
    invoiceNumber : ?Text;
    invoiceDate : ?Text;
    partyName : ?Text;
    hsnCode : ?Text;
    taxableAmount : ?Float;
    cgst : ?Float;
    sgst : ?Float;
    igst : ?Float;
    totalAmount : ?Float;
    confidence : Float;
  };

  public type Document = {
    id : Text;
    fileName : Text;
    fileUrl : Text;
    mimeType : Text;
    uploadedAt : CommonTypes.Timestamp;
    uploadedBy : Principal;
    tags : [Text];
    linkedVoucherIds : [Text];
    vendorName : ?Text;
    invoiceNumber : ?Text;
    gstin : ?Text;
    extractedData : ?ExtractedInvoiceData;
  };

  // ── Users ────────────────────────────────────────────────────────────────────

  public type UserRole = {
    #Admin;
    #Accountant;
    #DataEntry;
    #Auditor;
    #BranchManager;
  };

  public type AppUser = {
    principal : Principal;
    role : UserRole;
    name : Text;
    email : ?Text;
    isActive : Bool;
    addedAt : CommonTypes.Timestamp;
    lastLogin : ?CommonTypes.Timestamp;
  };

  // ── Ledger ───────────────────────────────────────────────────────────────────

  public type LedgerEntry = {
    account : Text;
    date : CommonTypes.Timestamp;
    description : Text;
    debit : Float;
    credit : Float;
    voucherId : Text;
    balance : Float;
  };

  // ── GST ──────────────────────────────────────────────────────────────────────

  public type GSTReport = {
    period : Text;
    totalOutwardSupply : Float;
    totalTaxableValue : Float;
    totalCgst : Float;
    totalSgst : Float;
    totalIgst : Float;
    totalTax : Float;
    inputTaxCredit : Float;
    netTaxPayable : Float;
  };

  public type HSNSummary = {
    hsnCode : Text;
    description : Text;
    quantity : Float;
    unit : Text;
    value : Float;
    cgst : Float;
    sgst : Float;
    igst : Float;
  };

  public type GSTMismatchSeverity = { #Low; #Medium; #High };

  public type GSTMismatch = {
    id : Text;
    voucherId : Text;
    description : Text;
    severity : GSTMismatchSeverity;
    detectedAt : CommonTypes.Timestamp;
  };

  // ── AI Alerts ────────────────────────────────────────────────────────────────

  public type AlertType = {
    #Duplicate;
    #GSTMismatch;
    #FraudDetected;
    #MissingVoucher;
    #UnusualTransaction;
  };

  public type AlertSeverity = { #Info; #Warning; #Critical };

  public type AIAlert = {
    id : Text;
    message : Text;
    alertType : AlertType;
    voucherId : ?Text;
    severity : AlertSeverity;
    createdAt : CommonTypes.Timestamp;
    isRead : Bool;
  };

  // ── Tally ────────────────────────────────────────────────────────────────────

  public type TallyConfig = {
    serverUrl : Text;
    port : Nat;
    companyName : Text;
    isConnected : Bool;
    lastSyncAt : ?CommonTypes.Timestamp;
    totalSynced : Nat;
  };

  // ── Dashboard ────────────────────────────────────────────────────────────────

  public type MonthlyPL = {
    month : Text;
    income : Float;
    expenses : Float;
    profit : Float;
  };

  public type DashboardStats = {
    totalSales : Float;
    totalPurchases : Float;
    totalExpenses : Float;
    gstPayable : Float;
    gstReceivable : Float;
    pendingPayments : Float;
    outstandingInvoices : Float;
    monthlyPL : [MonthlyPL];
  };

  public type CashFlowPoint = {
    date : CommonTypes.Timestamp;
    amount : Float;
    balance : Float;
  };
};
