import Lib "../lib/accounting-core";
import Types "../types/accounting-core";

mixin (state : Lib.State) {

  // ── Vouchers ──────────────────────────────────────────────────────────────

  public shared ({ caller }) func createVoucher(
    req : Types.CreateVoucherRequest
  ) : async { #ok : Types.Voucher; #err : Text } {
    Lib.createVoucher(state, req, caller)
  };

  public query func getVouchers(
    voucherType : ?Types.VoucherType,
    status      : ?Types.VoucherStatus,
    fromDate    : ?Int,
    toDate      : ?Int,
  ) : async [Types.Voucher] {
    Lib.getVouchers(state, voucherType, status, fromDate, toDate)
  };

  public query func getVoucher(id : Text) : async ?Types.Voucher {
    Lib.getVoucher(state, id)
  };

  public shared ({ caller }) func updateVoucher(
    id  : Text,
    req : Types.CreateVoucherRequest,
  ) : async { #ok : Types.Voucher; #err : Text } {
    Lib.updateVoucher(state, id, req, caller)
  };

  public shared ({ caller = _ }) func deleteVoucher(
    id : Text
  ) : async { #ok : Bool; #err : Text } {
    Lib.deleteVoucher(state, id)
  };

  public shared ({ caller }) func copyVoucher(
    id : Text
  ) : async { #ok : Types.Voucher; #err : Text } {
    Lib.copyVoucher(state, id, caller)
  };

  // ── Dashboard ─────────────────────────────────────────────────────────────

  public query func getDashboardStats() : async Types.DashboardStats {
    Lib.getDashboardStats(state)
  };

  public query func getCashFlow(days : Nat) : async [Types.CashFlowPoint] {
    Lib.getCashFlow(state, days)
  };

  // ── AI Alerts ─────────────────────────────────────────────────────────────

  public query func getAIAlerts() : async [Types.AIAlert] {
    Lib.getAIAlerts(state)
  };

  public shared func markAlertRead(id : Text) : async Bool {
    Lib.markAlertRead(state, id)
  };

  // ── Documents ─────────────────────────────────────────────────────────────

  public shared ({ caller }) func uploadDocument(
    fileName : Text,
    mimeType : Text,
    fileUrl  : Text,
  ) : async Types.Document {
    Lib.uploadDocument(state, fileName, mimeType, fileUrl, caller)
  };

  public query func getDocuments(
    search   : ?Text,
    fromDate : ?Int,
    toDate   : ?Int,
  ) : async [Types.Document] {
    Lib.getDocuments(state, search, fromDate, toDate)
  };

  public shared func tagDocument(docId : Text, tags : [Text]) : async Bool {
    Lib.tagDocument(state, docId, tags)
  };

  public shared func linkDocumentToVoucher(
    docId     : Text,
    voucherId : Text,
  ) : async Bool {
    Lib.linkDocumentToVoucher(state, docId, voucherId)
  };

  // ── GST ───────────────────────────────────────────────────────────────────

  public query func getGSTReport(period : Text) : async Types.GSTReport {
    Lib.getGSTReport(state, period)
  };

  public query func getHSNSummary(period : Text) : async [Types.HSNSummary] {
    Lib.getHSNSummary(state, period)
  };

  public query func getGSTMismatches() : async [Types.GSTMismatch] {
    Lib.getGSTMismatches(state)
  };

  // ── Ledger ──────────────────────────────────────────────────────────────────

  public query func getLedgerReport(
    account  : Text,
    fromDate : Int,
    toDate   : Int,
  ) : async [Types.LedgerEntry] {
    Lib.getLedgerReport(state, account, fromDate, toDate)
  };

  public query func getTrialBalance(
    fromDate : Int,
    toDate   : Int,
  ) : async [(Text, Float, Float)] {
    Lib.getTrialBalance(state, fromDate, toDate)
  };

  // ── Users ───────────────────────────────────────────────────────────────────

  public query func getUsers() : async [Types.AppUser] {
    Lib.getUsers(state)
  };

  public shared ({ caller = _ }) func addUser(
    principal : Principal,
    role      : Types.UserRole,
    name      : Text,
    email     : ?Text,
  ) : async Types.AppUser {
    Lib.addUser(state, principal, role, name, email)
  };

  public shared ({ caller = _ }) func updateUserRole(
    principal : Principal,
    role      : Types.UserRole,
  ) : async Bool {
    Lib.updateUserRole(state, principal, role)
  };

  // ── Tally ──────────────────────────────────────────────────────────────────

  public query func getTallyConfig() : async ?Types.TallyConfig {
    Lib.getTallyConfig(state)
  };

  public shared ({ caller = _ }) func saveTallyConfig(
    config : Types.TallyConfig
  ) : async Bool {
    Lib.saveTallyConfig(state, config)
  };

  public shared ({ caller }) func importTallyVouchers(
    xmlData : Text
  ) : async { #ok : Nat; #err : Text } {
    Lib.importTallyVouchers(state, xmlData, caller)
  };
};
