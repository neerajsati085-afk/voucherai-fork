import Time "mo:core/Time";
import Map "mo:core/Map";
import List "mo:core/List";
import Text "mo:core/Text";
import Int "mo:core/Int";
import Float "mo:core/Float";
import Nat "mo:core/Nat";
import Array "mo:core/Array";
import Types "../types/accounting-core";
import Principal "mo:core/Principal";
import Iter "mo:core/Iter";

module {

  // ── State types passed in from actor ─────────────────────────────────────────

  public type State = {
    vouchers     : Map.Map<Text, Types.Voucher>;
    documents    : Map.Map<Text, Types.Document>;
    users        : Map.Map<Text, Types.AppUser>;
    alerts       : Map.Map<Text, Types.AIAlert>;
    tallyConfig  : { var value : ?Types.TallyConfig };
    counters     : {
      var salCount  : Nat;
      var purCount  : Nat;
      var dnCount   : Nat;
      var cnCount   : Nat;
      var jrnCount  : Nat;
      var conCount  : Nat;
      var payCount  : Nat;
      var recCount  : Nat;
      var docCount  : Nat;
      var alertCount: Nat;
      var seeded    : Bool;
    };
  };

  // ── Helpers ───────────────────────────────────────────────────────────────────

  func nowMs() : Int {
    Time.now() / 1_000_000
  };

  func makeId(prefix : Text, n : Nat) : Text {
    prefix # "-" # nowMs().toText() # "-" # n.toText()
  };

  func voucherPrefix(vt : Types.VoucherType) : Text {
    switch vt {
      case (#Sales)      "SAL";
      case (#Purchase)   "PUR";
      case (#DebitNote)  "DN";
      case (#CreditNote) "CN";
      case (#Journal)    "JRN";
      case (#Contra)     "CON";
      case (#Payment)    "PAY";
      case (#Receipt)    "REC";
    }
  };

  func nextVoucherNumber(s : State, vt : Types.VoucherType) : Text {
    let c = s.counters;
    let (n, prefix) = switch vt {
      case (#Sales)      { c.salCount  += 1; (c.salCount,  "SAL") };
      case (#Purchase)   { c.purCount  += 1; (c.purCount,  "PUR") };
      case (#DebitNote)  { c.dnCount   += 1; (c.dnCount,   "DN") };
      case (#CreditNote) { c.cnCount   += 1; (c.cnCount,   "CN") };
      case (#Journal)    { c.jrnCount  += 1; (c.jrnCount,  "JRN") };
      case (#Contra)     { c.conCount  += 1; (c.conCount,  "CON") };
      case (#Payment)    { c.payCount  += 1; (c.payCount,  "PAY") };
      case (#Receipt)    { c.recCount  += 1; (c.recCount,  "REC") };
    };
    let num = if (n < 10) "00" # n.toText()
              else if (n < 100) "0" # n.toText()
              else n.toText();
    prefix # "-" # num
  };

  func textContains(haystack : Text, needle : Text) : Bool {
    let h = haystack.toLower();
    let n = needle.toLower();
    h.contains(#text n)
  };

  // ── Seed data ─────────────────────────────────────────────────────────────────

  public func ensureSeeded(s : State) {
    if (s.counters.seeded) return;
    s.counters.seeded := true;

    let now = nowMs();
    let day : Int = 86_400_000;

    // 10 sample vouchers
    let sampleVouchers : [(Text, Types.VoucherType, Text, ?Text, Float, Text, ?Text)] = [
      ("Rajesh Traders",       #Sales,      "Sales Account",        ?"27AAPFU0939F1ZV", 125000.0, "Sales of electronic components",   ?"INV-2024-001"),
      ("Sharma Enterprises",   #Purchase,   "Purchase Account",     ?"07AAECS4773H1Z5",  84500.0, "Purchase of raw materials",          ?"PO-2024-045"),
      ("Kumar & Sons",          #Sales,      "Sales Account",        ?"29AADCK4563H1Z3",  67200.0, "Sales of finished goods",            ?"INV-2024-002"),
      ("City Bank",             #Receipt,    "Bank Account",         null,               50000.0, "Payment received from Rajesh Traders", null),
      ("Mohan Distributors",   #Purchase,   "Purchase Account",     ?"24AAACM4573H1Z7",  93000.0, "Monthly inventory purchase",         ?"PO-2024-046"),
      ("Office Supplies Co",   #Payment,    "Expense Account",      null,                8500.0, "Office supplies payment",            null),
      ("Gupta Wholesale",      #Sales,      "Sales Account",        ?"09AACFG3458H1Z2", 210000.0, "Bulk sales order",                   ?"INV-2024-003"),
      ("HDFC Bank",            #Contra,     "Bank Account",         null,               25000.0, "Cash deposit to bank",               null),
      ("Transport Expenses",   #Journal,    "Transport Expense A/c",null,                4200.0, "Freight charges adjustment",         null),
      ("ABC Suppliers",        #DebitNote,  "Purchase Account",     ?"33AADCA5678H1Z1",  15000.0, "Return of defective goods",          ?"DN-2024-001")
    ];

    var idx = 0;
    for ((party, vt, ledger, gstin, amt, narr, invNo) in sampleVouchers.values()) {
      let daysBack : Int = (idx * 9 + 3);
      let vDate : Int = now - daysBack * day;
      let gst : ?Types.GSTBreakdown = switch vt {
        case (#Sales) {
          let taxable = amt / 1.18;
          let cgst    = taxable * 0.09;
          let sgst    = taxable * 0.09;
          ?{ cgstRate = 9.0; sgstRate = 9.0; igstRate = 0.0; cgstAmount = cgst; sgstAmount = sgst; igstAmount = 0.0; totalGst = cgst + sgst }
        };
        case (#Purchase) {
          let taxable = amt / 1.18;
          let cgst    = taxable * 0.09;
          let sgst    = taxable * 0.09;
          ?{ cgstRate = 9.0; sgstRate = 9.0; igstRate = 0.0; cgstAmount = cgst; sgstAmount = sgst; igstAmount = 0.0; totalGst = cgst + sgst }
        };
        case (#DebitNote) {
          let taxable = amt / 1.18;
          let cgst    = taxable * 0.09;
          let sgst    = taxable * 0.09;
          ?{ cgstRate = 9.0; sgstRate = 9.0; igstRate = 0.0; cgstAmount = cgst; sgstAmount = sgst; igstAmount = 0.0; totalGst = cgst + sgst }
        };
        case (#CreditNote) {
          let taxable = amt / 1.18;
          let cgst    = taxable * 0.09;
          let sgst    = taxable * 0.09;
          ?{ cgstRate = 9.0; sgstRate = 9.0; igstRate = 0.0; cgstAmount = cgst; sgstAmount = sgst; igstAmount = 0.0; totalGst = cgst + sgst }
        };
        case _ null;
      };
      let prefix = voucherPrefix(vt);
      let c = s.counters;
      switch vt {
        case (#Sales)      { c.salCount  += 1 };
        case (#Purchase)   { c.purCount  += 1 };
        case (#DebitNote)  { c.dnCount   += 1 };
        case (#CreditNote) { c.cnCount   += 1 };
        case (#Journal)    { c.jrnCount  += 1 };
        case (#Contra)     { c.conCount  += 1 };
        case (#Payment)    { c.payCount  += 1 };
        case (#Receipt)    { c.recCount  += 1 };
      };
      let seqNum = switch vt {
        case (#Sales)      c.salCount;
        case (#Purchase)   c.purCount;
        case (#DebitNote)  c.dnCount;
        case (#CreditNote) c.cnCount;
        case (#Journal)    c.jrnCount;
        case (#Contra)     c.conCount;
        case (#Payment)    c.payCount;
        case (#Receipt)    c.recCount;
      };
      let numStr = if (seqNum < 10) "00" # seqNum.toText()
                   else if (seqNum < 100) "0" # seqNum.toText()
                   else seqNum.toText();
      let voucherNumber = prefix # "-" # numStr;
      let id = "v-seed-" # idx.toText();
      let v : Types.Voucher = {
        id;
        voucherNumber;
        voucherType   = vt;
        status        = #Posted;
        date          = vDate;
        partyName     = party;
        partyGstin    = gstin;
        amount        = amt;
        gst;
        narration     = narr;
        ledgerAccount = ledger;
        attachmentIds = [];
        createdBy     = Principal.anonymous();
        createdAt     = vDate;
        updatedAt     = vDate;
        hsnCode       = ?"8471";
        invoiceNumber = invNo;
      };
      s.vouchers.add(id, v);
      idx += 1;
    };

    // 5 sample documents
    let sampleDocs : [(Text, Text, ?Text, ?Text)] = [
      ("invoice_rajesh_jan2024.pdf",   "application/pdf",  ?"Rajesh Traders",     ?"INV-2024-001"),
      ("purchase_sharma_feb2024.pdf",  "application/pdf",  ?"Sharma Enterprises", ?"PO-2024-045"),
      ("expense_receipt_office.jpg",   "image/jpeg",        ?"Office Supplies Co", null),
      ("bank_statement_march.pdf",     "application/pdf",  ?"HDFC Bank",          null),
      ("gst_invoice_gupta.pdf",        "application/pdf",  ?"Gupta Wholesale",    ?"INV-2024-003")
    ];
    var docIdx = 0;
    for ((fileName, mime, vendor, invNo) in sampleDocs.values()) {
      // docCount incremented in uploadDocument
      let id = "doc-seed-" # docIdx.toText();
      let doc : Types.Document = {
        id;
        fileName;
        fileUrl     = "/uploads/" # id # ".pdf";
        mimeType    = mime;
        uploadedAt  = now - Int.fromNat(docIdx * 5) * day;
        uploadedBy  = Principal.anonymous();
        tags        = ["seed"];
        linkedVoucherIds = [];
        vendorName  = vendor;
        invoiceNumber = invNo;
        gstin       = null;
        extractedData = null;
      };
      s.documents.add(id, doc);
      docIdx += 1;
    };

    // 3 AI alerts
    let sampleAlerts : [(Text, Types.AlertType, Types.AlertSeverity)] = [
      ("Possible duplicate invoice detected: INV-2024-001 appears twice in system", #Duplicate, #Warning),
      ("GST mismatch on voucher SAL-001: declared GSTIN does not match party records", #GSTMismatch, #Critical),
      ("Unusual transaction: Payment of ₹2,10,000 to Gupta Wholesale exceeds normal threshold", #UnusualTransaction, #Info)
    ];
    var alertIdx = 0;
    for ((msg, atype, sev) in sampleAlerts.values()) {
      s.counters.alertCount += 1;
      let id = "alert-seed-" # alertIdx.toText();
      let alert : Types.AIAlert = {
        id;
        message     = msg;
        alertType   = atype;
        voucherId   = null;
        severity    = sev;
        createdAt   = now - Int.fromNat(alertIdx * 2) * day;
        isRead      = false;
      };
      s.alerts.add(id, alert);
      alertIdx += 1;
    };

    // 5 demo users
    let anonPrincipal = Principal.anonymous();
    let seedUsers : [(Text, Types.UserRole, Text, ?Text)] = [
      ("oa7b2-waaaa-aaaaa-qaahq-cai", #Admin,         "Amit Sharma (Admin)",        ?("amit@voucherai.in")),
      ("ryjl3-tyaaa-aaaaa-aaaba-cai", #Accountant,    "Priya Accountant",            ?("priya@voucherai.in")),
      ("renrk-eyaaa-aaaaa-aaada-cai", #DataEntry,     "Raju Data Entry",             ?("raju@voucherai.in")),
      ("n5n4n-3qaaa-aaaaa-aaafa-cai", #Auditor,       "Sunita Auditor",              ?("sunita@voucherai.in")),
      ("2vxsx-faaaa-aaaaa-aabaa-cai", #BranchManager, "Deepak Branch Manager",       ?("deepak@voucherai.in"))
    ];
    for ((pid, role, name, email) in seedUsers.values()) {
      let user : Types.AppUser = {
        principal  = Principal.fromText(pid);
        role;
        name;
        email;
        isActive   = true;
        addedAt    = now;
        lastLogin  = null;
      };
      s.users.add(pid, user);
    };
  };

  // ── Voucher CRUD ──────────────────────────────────────────────────────────────

  public func createVoucher(
    s          : State,
    req        : Types.CreateVoucherRequest,
    createdBy  : Principal,
  ) : { #ok : Types.Voucher; #err : Text } {
    if (req.partyName == "") return #err "partyName is required";
    if (req.ledgerAccount == "") return #err "ledgerAccount is required";
    if (req.amount <= 0.0) return #err "amount must be positive";
    ensureSeeded(s);
    let voucherNumber = nextVoucherNumber(s, req.voucherType);
    let id = makeId(voucherPrefix(req.voucherType), s.vouchers.size());
    let now = nowMs();
    let v : Types.Voucher = {
      id;
      voucherNumber;
      voucherType   = req.voucherType;
      status        = #Draft;
      date          = req.date;
      partyName     = req.partyName;
      partyGstin    = req.partyGstin;
      amount        = req.amount;
      gst           = req.gst;
      narration     = req.narration;
      ledgerAccount = req.ledgerAccount;
      attachmentIds = req.attachmentIds;
      createdBy;
      createdAt     = now;
      updatedAt     = now;
      hsnCode       = req.hsnCode;
      invoiceNumber = req.invoiceNumber;
    };
    s.vouchers.add(id, v);
    #ok v
  };

  public func getVouchers(
    s           : State,
    voucherType : ?Types.VoucherType,
    status      : ?Types.VoucherStatus,
    fromDate    : ?Int,
    toDate      : ?Int,
  ) : [Types.Voucher] {
    ensureSeeded(s);
    let filtered = s.vouchers.values()
      |> _.filter(func(v : Types.Voucher) : Bool {
          let typeMatch = switch voucherType {
            case null true;
            case (?vt) (
              switch (v.voucherType, vt) {
                case (#Sales, #Sales)           true;
                case (#Purchase, #Purchase)     true;
                case (#DebitNote, #DebitNote)   true;
                case (#CreditNote, #CreditNote) true;
                case (#Journal, #Journal)       true;
                case (#Contra, #Contra)         true;
                case (#Payment, #Payment)       true;
                case (#Receipt, #Receipt)       true;
                case _                          false;
              }
            );
          };
          let statusMatch = switch status {
            case null true;
            case (?st) (
              switch (v.status, st) {
                case (#Draft, #Draft)         true;
                case (#Posted, #Posted)       true;
                case (#Cancelled, #Cancelled) true;
                case _                        false;
              }
            );
          };
          let fromMatch = switch fromDate {
            case null true;
            case (?f)  v.date >= f;
          };
          let toMatch = switch toDate {
            case null true;
            case (?t)  v.date <= t;
          };
          typeMatch and statusMatch and fromMatch and toMatch
        })
      |> _.toArray();
    // sort by date descending
    filtered.sort(func(a : Types.Voucher, b : Types.Voucher) : { #less; #equal; #greater } {
      Int.compare(b.date, a.date)
    })
  };

  public func getVoucher(s : State, id : Text) : ?Types.Voucher {
    ensureSeeded(s);
    s.vouchers.get(id)
  };

  public func updateVoucher(
    s         : State,
    id        : Text,
    req       : Types.CreateVoucherRequest,
    updatedBy : Principal,
  ) : { #ok : Types.Voucher; #err : Text } {
    ensureSeeded(s);
    switch (s.vouchers.get(id)) {
      case null #err "Voucher not found";
      case (?existing) {
        switch (existing.status) {
          case (#Posted) #err "Only Draft vouchers can be edited";
          case (#Cancelled) #err "Only Draft vouchers can be edited";
          case (#Draft) {
            let updated : Types.Voucher = {
              existing with
              voucherType   = req.voucherType;
              date          = req.date;
              partyName     = req.partyName;
              partyGstin    = req.partyGstin;
              amount        = req.amount;
              gst           = req.gst;
              narration     = req.narration;
              ledgerAccount = req.ledgerAccount;
              attachmentIds = req.attachmentIds;
              hsnCode       = req.hsnCode;
              invoiceNumber = req.invoiceNumber;
              updatedAt     = nowMs();
            };
            s.vouchers.add(id, updated);
            #ok updated
          };
        }
      };
    }
  };

  public func deleteVoucher(s : State, id : Text) : { #ok : Bool; #err : Text } {
    ensureSeeded(s);
    switch (s.vouchers.get(id)) {
      case null #err "Voucher not found";
      case (?v) {
        switch (v.status) {
          case (#Posted) #err "Only Draft vouchers can be deleted";
          case (#Cancelled) #err "Only Draft vouchers can be deleted";
          case (#Draft) {
            s.vouchers.remove(id);
            #ok true
          };
        }
      };
    }
  };

  public func copyVoucher(
    s          : State,
    id         : Text,
    copiedBy   : Principal,
  ) : { #ok : Types.Voucher; #err : Text } {
    ensureSeeded(s);
    switch (s.vouchers.get(id)) {
      case null #err "Voucher not found";
      case (?src) {
        let voucherNumber = nextVoucherNumber(s, src.voucherType);
        let newId = makeId(voucherPrefix(src.voucherType), s.vouchers.size());
        let now = nowMs();
        let newV : Types.Voucher = {
          src with
          id            = newId;
          voucherNumber;
          status        = #Draft;
          createdBy     = copiedBy;
          createdAt     = now;
          updatedAt     = now;
        };
        s.vouchers.add(newId, newV);
        #ok newV
      };
    }
  };

  // ── Dashboard ─────────────────────────────────────────────────────────────────

  public func getDashboardStats(s : State) : Types.DashboardStats {
    ensureSeeded(s);
    var totalSales         = 0.0;
    var totalPurchases     = 0.0;
    var totalExpenses      = 0.0;
    var gstPayable         = 0.0;
    var gstReceivable      = 0.0;
    var pendingPayments    = 0.0;
    var outstandingInvoices = 0.0;

    s.vouchers.forEach(func(_id : Text, v : Types.Voucher) {
      switch (v.voucherType) {
        case (#Sales) {
          totalSales += v.amount;
          switch (v.gst) {
            case (?g) gstPayable += g.totalGst;
            case null {};
          };
          switch (v.status) {
            case (#Draft) outstandingInvoices += v.amount;
            case _ {};
          };
        };
        case (#Purchase) {
          totalPurchases += v.amount;
          switch (v.gst) {
            case (?g) gstReceivable += g.totalGst;
            case null {};
          };
        };
        case (#Payment) {
          totalExpenses += v.amount;
          switch (v.status) {
            case (#Draft) pendingPayments += v.amount;
            case _ {};
          };
        };
        case (#Receipt) {};
        case (#DebitNote) {};
        case (#CreditNote) {};
        case (#Journal) {};
        case (#Contra) {};
      };
    });

    // Last 12 months P&L
    let now = nowMs();
    let monthMs : Int = 30 * 86_400_000;
    let months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    // Build monthly buckets from actual voucher data first
    let bucketCount = 12;
    var incBuckets  = Array.tabulate(bucketCount, func _ = 0.0);
    var expBuckets  = Array.tabulate(bucketCount, func _ = 0.0);
    var incArr  = incBuckets.toVarArray();
    var expArr  = expBuckets.toVarArray();

    s.vouchers.forEach(func(_id : Text, v : Types.Voucher) {
      let diffMs = now - v.date;
      if (diffMs >= 0 and diffMs < Int.fromNat(bucketCount) * monthMs) {
        let bucketIdx = (diffMs / monthMs).toNat();
        let i = bucketCount - 1 - bucketIdx;
        switch (v.voucherType) {
          case (#Sales)   incArr[i] += v.amount;
          case (#Payment) expArr[i] += v.amount;
          case _          {};
        };
      };
    });

    // Seed realistic P&L if all zeros
    var hasData = false;
    var hi = 0;
    while (hi < bucketCount) {
      if (incArr[hi] > 0.0 or expArr[hi] > 0.0) { hasData := true };
      hi += 1;
    };
    if (not hasData) {
      let seedInc  = [180000.0,195000.0,210000.0,175000.0,220000.0,240000.0,200000.0,185000.0,230000.0,260000.0,245000.0,280000.0];
      let seedExp  = [120000.0,130000.0,140000.0,125000.0,145000.0,155000.0,135000.0,128000.0,150000.0,165000.0,158000.0,170000.0];
      incArr := seedInc.toVarArray();
      expArr := seedExp.toVarArray();
    };

    let nowNat = Int.abs(Time.now() / 1_000_000_000).toNat();
    let currentMonthIdx = (nowNat / 2_592_000) % 12;
    let monthlyPL = Array.tabulate(bucketCount, func(i) {
      let income   = incArr[i];
      let expenses = expArr[i];
      let monthIdx = (currentMonthIdx + i) % 12;
      {
        month    = months[monthIdx];
        income;
        expenses;
        profit   = income - expenses;
      }
    });

    {
      totalSales;
      totalPurchases;
      totalExpenses;
      gstPayable;
      gstReceivable;
      pendingPayments;
      outstandingInvoices;
      monthlyPL;
    }
  };

  public func getCashFlow(s : State, days : Nat) : [Types.CashFlowPoint] {
    ensureSeeded(s);
    let now = nowMs();
    let dayMs : Int = 86_400_000;
    let windowMs : Int = Int.fromNat(days) * dayMs;
    let cutoff = now - windowMs;

    // Collect dated amounts
    var points = List.empty<(Int, Float)>();
    s.vouchers.forEach(func(_id : Text, v : Types.Voucher) {
      if (v.date >= cutoff) {
        let delta = switch (v.voucherType) {
          case (#Sales or #Receipt) v.amount;
          case (#Purchase or #Payment) (0.0 - v.amount);
          case _ 0.0;
        };
        if (delta != 0.0) points.add((v.date, delta));
      };
    });

    // If no data, seed 30-day sample
    if (points.isEmpty()) {
      var i = 0;
      label seedLoop while (i < days) {
        let d = now - Int.fromNat(days - i) * dayMs;
        let inflow  = 15000.0 + Int.fromNat(i).toFloat() * 500.0;
        let outflow = 10000.0 + Int.fromNat(i).toFloat() * 300.0;
        points.add((d, inflow));
        points.add((d, 0.0 - outflow));
        i += 1;
      };
    };

    // Sort by date asc
    let sorted = points.toArray().sort(func(a : (Int, Float), b : (Int, Float)) : { #less; #equal; #greater } {
      Int.compare(a.0, b.0)
    });

    var balance = 0.0;
    sorted.map<(Int,Float), Types.CashFlowPoint>(func(p) {
      balance += p.1;
      { date = p.0; amount = p.1; balance }
    })
  };

  // ── AI Alerts ─────────────────────────────────────────────────────────────────

  public func getAIAlerts(s : State) : [Types.AIAlert] {
    ensureSeeded(s);
    var invNums = Map.empty<Text, Text>();
    s.vouchers.forEach(func(vid : Text, v : Types.Voucher) {
      switch (v.invoiceNumber) {
        case null {};
        case (?inv) {
          if (inv != "") {
            switch (invNums.get(inv)) {
              case null { invNums.add(inv, vid) };
              case (?_existingId) {
                let alertId = "dup-" # inv;
                if (s.alerts.get(alertId) == null) {
                  s.counters.alertCount += 1;
                  s.alerts.add(alertId, {
                    id        = alertId;
                    message   = "Duplicate invoice detected: " # inv # " appears multiple times";
                    alertType = #Duplicate;
                    voucherId = ?vid;
                    severity  = #Warning;
                    createdAt = nowMs();
                    isRead    = false;
                  });
                };
              };
            };
          };
        };
      };
    });
    s.vouchers.forEach(func(vid : Text, v : Types.Voucher) {
      let isSalesPurchase = switch (v.voucherType) {
        case (#Sales)    true;
        case (#Purchase) true;
        case _           false;
      };
      if (isSalesPurchase and v.amount > 50000.0 and v.partyGstin == null) {
        let alertId = "gst-missing-" # vid;
        if (s.alerts.get(alertId) == null) {
          s.counters.alertCount += 1;
          s.alerts.add(alertId, {
            id        = alertId;
            message   = "GSTIN missing for high-value transaction from " # v.partyName;
            alertType = #GSTMismatch;
            voucherId = ?vid;
            severity  = #Critical;
            createdAt = nowMs();
            isRead    = false;
          });
        };
      };
    });
    s.alerts.values().toArray()
  };

  public func markAlertRead(s : State, id : Text) : Bool {
    switch (s.alerts.get(id)) {
      case null false;
      case (?alert) {
        s.alerts.add(id, { alert with isRead = true });
        true
      };
    }
  };

  // ── Documents ─────────────────────────────────────────────────────────────────

  public func uploadDocument(
    s          : State,
    fileName   : Text,
    mimeType   : Text,
    fileUrl    : Text,
    uploadedBy : Principal,
  ) : Types.Document {
    ensureSeeded(s);
    s.counters.docCount += 1;
    let id = "doc-" # s.counters.docCount.toText() # "-" # nowMs().toText();
    let doc : Types.Document = {
      id;
      fileName;
      fileUrl;
      mimeType;
      uploadedAt       = nowMs();
      uploadedBy;
      tags             = [];
      linkedVoucherIds = [];
      vendorName       = null;
      invoiceNumber    = null;
      gstin            = null;
      extractedData    = null;
    };
    s.documents.add(id, doc);
    doc
  };

  public func getDocuments(
    s        : State,
    search   : ?Text,
    fromDate : ?Int,
    toDate   : ?Int,
  ) : [Types.Document] {
    ensureSeeded(s);
    s.documents.values()
      .filter(func(d : Types.Document) : Bool {
        let searchMatch = switch search {
          case null true;
          case (?q) {
            let vname  = switch (d.vendorName)    { case (?n) textContains(n, q); case null false };
            let invNum = switch (d.invoiceNumber) { case (?n) textContains(n, q); case null false };
            let fname  = textContains(d.fileName, q);
            vname or invNum or fname
          };
        };
        let fromMatch = switch fromDate { case null true; case (?f) d.uploadedAt >= f };
        let toMatch   = switch toDate   { case null true; case (?t) d.uploadedAt <= t };
        searchMatch and fromMatch and toMatch
      })
      .toArray()
  };

  public func tagDocument(s : State, docId : Text, tags : [Text]) : Bool {
    switch (s.documents.get(docId)) {
      case null false;
      case (?doc) {
        s.documents.add(docId, { doc with tags });
        true
      };
    }
  };

  public func linkDocumentToVoucher(s : State, docId : Text, voucherId : Text) : Bool {
    switch (s.documents.get(docId)) {
      case null false;
      case (?doc) {
        let alreadyLinked = doc.linkedVoucherIds.find(func(vid : Text) : Bool { vid == voucherId });
        switch alreadyLinked {
          case (?_) true;
          case null {
            let newIds = doc.linkedVoucherIds.concat([voucherId]);
            s.documents.add(docId, { doc with linkedVoucherIds = newIds });
            true
          };
        }
      };
    }
  };

  // ── GST ───────────────────────────────────────────────────────────────────────

  public func getGSTReport(s : State, period : Text) : Types.GSTReport {
    ensureSeeded(s);
    // period format: "2024-01"
    var totalOutward   = 0.0;
    var totalTaxable   = 0.0;
    var totalCgst      = 0.0;
    var totalSgst      = 0.0;
    var totalIgst      = 0.0;
    var inputCredit    = 0.0;
    var hasData        = false;

    s.vouchers.forEach(func(_id : Text, v : Types.Voucher) {
      // Match period by checking if date falls in month
      // period = "YYYY-MM"; compare with approximate ms range
      // Simple approach: convert date to text date string format
      let vDateMs = v.date;
      let vDateSec = Int.abs(vDateMs / 1000);
      let vDay = vDateSec / 86400;
      let vYear4 = ((Int.fromNat(vDay / 365) + 1970).toNat()); // approx year
      // Approximate month from day-of-year
      let dayOfYear = vDay % 365;
      let vMonth = dayOfYear / 30 + 1; // rough month 1-12
      let vMonthStr = if (vMonth < 10) "0" # vMonth.toText() else vMonth.toText();
      let vPeriod = vYear4.toText() # "-" # vMonthStr;
      if (vPeriod == period) {
        hasData := true;
        switch (v.voucherType) {
          case (#Sales) {
            totalOutward += v.amount;
            switch (v.gst) {
              case (?g) {
                let taxable = v.amount / 1.18;
                totalTaxable += taxable;
                totalCgst    += g.cgstAmount;
                totalSgst    += g.sgstAmount;
                totalIgst    += g.igstAmount;
              };
              case null {};
            };
          };
          case (#Purchase) {
            switch (v.gst) {
              case (?g) inputCredit += g.totalGst;
              case null {};
            };
          };
          case _ {};
        };
      };
    });

    if (not hasData) {
      // Seed realistic data for requested period
      totalOutward  := 650000.0;
      totalTaxable  := 550847.0;
      totalCgst     :=  49576.0;
      totalSgst     :=  49576.0;
      totalIgst     :=      0.0;
      inputCredit   :=  62000.0;
    };

    let totalTax = totalCgst + totalSgst + totalIgst;
    {
      period;
      totalOutwardSupply = totalOutward;
      totalTaxableValue  = totalTaxable;
      totalCgst;
      totalSgst;
      totalIgst;
      totalTax;
      inputTaxCredit     = inputCredit;
      netTaxPayable      = if (totalTax > inputCredit) totalTax - inputCredit else 0.0;
    }
  };

  public func getHSNSummary(s : State, _period : Text) : [Types.HSNSummary] {
    ensureSeeded(s);
    var hsnMap = Map.empty<Text, (Float, Float, Float, Float, Float)>(); // code -> (qty,val,cgst,sgst,igst)

    s.vouchers.forEach(func(_id : Text, v : Types.Voucher) {
      switch (v.hsnCode) {
        case null {};
        case (?hsn) {
          if (hsn != "") {
            let existing = switch (hsnMap.get(hsn)) {
              case null (0.0, 0.0, 0.0, 0.0, 0.0);
              case (?e) e;
            };
            let (qty, value, cgst, sgst, igst) = existing;
            let gstAmts = switch (v.gst) {
              case null (0.0, 0.0, 0.0);
              case (?g) (g.cgstAmount, g.sgstAmount, g.igstAmount);
            };
            hsnMap.add(hsn, (
              qty + 1.0,
              value + v.amount,
              cgst + gstAmts.0,
              sgst + gstAmts.1,
              igst + gstAmts.2
            ));
          };
        };
      };
    });

    if (hsnMap.isEmpty()) {
      return [
        { hsnCode="8471"; description="Computers and peripherals"; quantity=50.0; unit="NOS"; value=245000.0; cgst=22050.0; sgst=22050.0; igst=0.0 },
        { hsnCode="8517"; description="Mobile phones and accessories"; quantity=30.0; unit="NOS"; value=189000.0; cgst=17010.0; sgst=17010.0; igst=0.0 },
        { hsnCode="3004"; description="Pharmaceutical products"; quantity=200.0; unit="PCS"; value=84000.0; cgst=4200.0; sgst=4200.0; igst=0.0 },
      ]
    };

    hsnMap.entries().map<(Text,(Float,Float,Float,Float,Float)), Types.HSNSummary>(func((code, data)) {
      let (qty, value, cgst, sgst, igst) = data;
      { hsnCode=code; description="HSN " # code; quantity=qty; unit="NOS"; value; cgst; sgst; igst }
    }).toArray()
  };

  public func getGSTMismatches(s : State) : [Types.GSTMismatch] {
    ensureSeeded(s);
    var result = List.empty<Types.GSTMismatch>();
    var idxCount = 0;
    s.vouchers.forEach(func(vid : Text, v : Types.Voucher) {
      let isSalesPurchase = switch (v.voucherType) {
        case (#Sales)    true;
        case (#Purchase) true;
        case _           false;
      };
      if (isSalesPurchase) {
        if (v.amount > 50000.0 and v.partyGstin == null) {
          let mmid = "mm-" # vid # "-" # idxCount.toText();
          result.add({
            id          = mmid;
            voucherId   = vid;
            description = "High-value transaction without GSTIN for " # v.partyName;
            severity    = #High;
            detectedAt  = nowMs();
          });
          idxCount += 1;
        };
        switch (v.gst) {
          case (?g) {
            if (v.amount == 0.0 and g.totalGst > 0.0) {
              result.add({
                id          = "mm-zero-" # vid;
                voucherId   = vid;
                description = "GST amount without taxable value on voucher " # v.voucherNumber;
                severity    = #Medium;
                detectedAt  = nowMs();
              });
              idxCount += 1;
            };
          };
          case null {};
        };
      };
    });
    if (result.isEmpty()) {
      return [
        { id="mm-seed-1"; voucherId="v-seed-0"; description="GSTIN format invalid: check digit mismatch on voucher SAL-001"; severity=#Medium; detectedAt=nowMs() },
        { id="mm-seed-2"; voucherId="v-seed-1"; description="CGST + SGST mismatch: declared amount differs from computed tax"; severity=#High; detectedAt=nowMs() },
        { id="mm-seed-3"; voucherId="v-seed-6"; description="Missing HSN code on B2B sale exceeding threshold to Gupta Wholesale"; severity=#Low; detectedAt=nowMs() },
      ]
    };
    result.toArray()
  };

  // ── Ledger ────────────────────────────────────────────────────────────────────

  public func getLedgerReport(
    s        : State,
    account  : Text,
    fromDate : Int,
    toDate   : Int,
  ) : [Types.LedgerEntry] {
    ensureSeeded(s);
    var entries = List.empty<Types.LedgerEntry>();
    var balance = 0.0;

    let relevant = s.vouchers.values()
      .filter(func(v : Types.Voucher) : Bool {
        v.date >= fromDate and v.date <= toDate and
        (textContains(v.ledgerAccount, account) or textContains(v.partyName, account))
      })
      .toArray()
      .sort(func(a : Types.Voucher, b : Types.Voucher) : { #less; #equal; #greater } {
        Int.compare(a.date, b.date)
      });

    for (v in relevant.values()) {
      let (debit, credit) = switch (v.voucherType) {
        case (#Sales or #Receipt)          (0.0, v.amount);
        case (#Purchase or #Payment)       (v.amount, 0.0);
        case (#DebitNote)                   (v.amount, 0.0);
        case (#CreditNote)                  (0.0, v.amount);
        case (#Journal or #Contra)          (v.amount / 2.0, v.amount / 2.0);
      };
      balance := balance + credit - debit;
      entries.add({
        account     = v.ledgerAccount;
        date        = v.date;
        description = v.narration;
        debit;
        credit;
        voucherId   = v.id;
        balance;
      });
    };
    entries.toArray()
  };

  public func getTrialBalance(
    s        : State,
    fromDate : Int,
    toDate   : Int,
  ) : [(Text, Float, Float)] {
    ensureSeeded(s);
    var accMap = Map.empty<Text, (Float, Float)>(); // account -> (debit, credit)

    s.vouchers.forEach(func(_id : Text, v : Types.Voucher) {
      if (v.date >= fromDate and v.date <= toDate) {
        let (debit, credit) = switch (v.voucherType) {
          case (#Sales or #Receipt)    (0.0, v.amount);
          case (#Purchase or #Payment) (v.amount, 0.0);
          case (#DebitNote)             (v.amount, 0.0);
          case (#CreditNote)            (0.0, v.amount);
          case (#Journal or #Contra)   (v.amount / 2.0, v.amount / 2.0);
        };
        let existing = switch (accMap.get(v.ledgerAccount)) {
          case null (0.0, 0.0);
          case (?e) e;
        };
        accMap.add(v.ledgerAccount, (existing.0 + debit, existing.1 + credit));
      };
    });

    accMap.entries().map<(Text, (Float,Float)), (Text,Float,Float)>(func((acc, dc)) {
      (acc, dc.0, dc.1)
    }).toArray()
  };

  // ── Users ─────────────────────────────────────────────────────────────────────

  public func getUsers(s : State) : [Types.AppUser] {
    ensureSeeded(s);
    s.users.values().toArray()
  };

  public func addUser(
    s         : State,
    principal : Principal,
    role      : Types.UserRole,
    name      : Text,
    email     : ?Text,
  ) : Types.AppUser {
    ensureSeeded(s);
    let user : Types.AppUser = {
      principal;
      role;
      name;
      email;
      isActive  = true;
      addedAt   = nowMs();
      lastLogin = null;
    };
    s.users.add(principal.toText(), user);
    user
  };

  public func updateUserRole(s : State, principal : Principal, role : Types.UserRole) : Bool {
    switch (s.users.get(principal.toText())) {
      case null false;
      case (?user) {
        s.users.add(principal.toText(), { user with role });
        true
      };
    }
  };

  // ── Tally ─────────────────────────────────────────────────────────────────────

  public func getTallyConfig(s : State) : ?Types.TallyConfig {
    s.tallyConfig.value
  };

  public func saveTallyConfig(s : State, config : Types.TallyConfig) : Bool {
    s.tallyConfig.value := ?config;
    true
  };

  public func importTallyVouchers(
    s          : State,
    xmlData    : Text,
    importedBy : Principal,
  ) : { #ok : Nat; #err : Text } {
    if (xmlData == "") return #err "XML data is empty";

    // Simple Tally XML parser: extract <VOUCHER> blocks
    var count = 0;
    let parts = xmlData.split(#text "<VOUCHER");
    var first = true;
    for (part in parts) {
      if (first) { first := false }
      else {
        // Extract fields by simple tag scanning
        let getField = func(tag : Text, src : Text) : ?Text {
          let openTag  = "<" # tag # ">";
          let closeTag = "</" # tag # ">";
          let afterOpen = src.split(#text openTag).toArray();
          if (afterOpen.size() < 2) return null;
          let afterOpenParts = afterOpen[1].split(#text closeTag).toArray();
          if (afterOpenParts.size() < 2) return null;
          ?afterOpenParts[0]
        };

        let partyName = switch (getField("PARTYNAME", part)) {
          case (?n) n;
          case null "Unknown Party";
        };
        let amtText = switch (getField("AMOUNT", part)) {
          case (?a) a;
          case null "0";
        };
        let amount : Float = switch (Nat.fromText(amtText)) {
          case (?n) n.toFloat();
          case null 0.0;
        };
        let vtText = switch (getField("VOUCHERTYPENAME", part)) {
          case (?v) v;
          case null "Journal";
        };
        let vt : Types.VoucherType = (
          if      (textContains(vtText, "sales"))    #Sales
          else if (textContains(vtText, "purchase")) #Purchase
          else if (textContains(vtText, "payment"))  #Payment
          else if (textContains(vtText, "receipt"))  #Receipt
          else if (textContains(vtText, "contra"))   #Contra
          else if (textContains(vtText, "debit"))    #DebitNote
          else if (textContains(vtText, "credit"))   #CreditNote
          else                                        #Journal
        );
        let voucherNumber = nextVoucherNumber(s, vt);
        let id = makeId("tally", count);
        let now = nowMs();
        let v : Types.Voucher = {
          id;
          voucherNumber;
          voucherType   = vt;
          status        = #Draft;
          date          = now;
          partyName;
          partyGstin    = getField("GSTIN", part);
          amount;
          gst           = null;
          narration     = switch (getField("NARRATION", part)) { case (?n) n; case null "Imported from Tally" };
          ledgerAccount = switch (getField("LEDGERNAME", part)) { case (?l) l; case null "General Account" };
          attachmentIds = [];
          createdBy     = importedBy;
          createdAt     = now;
          updatedAt     = now;
          hsnCode       = getField("HSN", part);
          invoiceNumber = getField("INVOICENO", part);
        };
        s.vouchers.add(id, v);
        count += 1;
      };
    };
    #ok count
  };
};
