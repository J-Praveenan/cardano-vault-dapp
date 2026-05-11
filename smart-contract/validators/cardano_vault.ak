use aiken/collection/list
use cardano/transaction.{OutputReference, Transaction}

use types/types.{Datum, Redeemer}

validator cardano_vault {
  spend(
    datum: Option<Datum>,
    redeemer: Redeemer,
    _utxo: OutputReference,
    self: Transaction,
  ) {
    expect Some(d) = datum

    let must_match_message = redeemer.msg == d.unlock_msg

    let must_be_signed = list.has(self.extra_signatories, d.owner)

    and {
        must_match_message,
        must_be_signed
    }

  }

  else(_) {
    fail
  }
}