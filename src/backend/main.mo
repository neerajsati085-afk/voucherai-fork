import Map "mo:core/Map";
import AccountingMixin "mixins/accounting-core-api";
import Lib "lib/accounting-core";
import Types "types/accounting-core";

actor {
  let _state : Lib.State = {
    vouchers    = Map.empty<Text, Types.Voucher>();
    documents   = Map.empty<Text, Types.Document>();
    users       = Map.empty<Text, Types.AppUser>();
    alerts      = Map.empty<Text, Types.AIAlert>();
    tallyConfig = { var value : ?Types.TallyConfig = null };
    counters    = {
      var salCount   = 0;
      var purCount   = 0;
      var dnCount    = 0;
      var cnCount    = 0;
      var jrnCount   = 0;
      var conCount   = 0;
      var payCount   = 0;
      var recCount   = 0;
      var docCount   = 0;
      var alertCount = 0;
      var seeded     = false;
    };
  };
  include AccountingMixin(_state);
};
