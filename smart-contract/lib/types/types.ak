use aiken/crypto.{VerificationKeyHash}

pub type Datum {
  owner: VerificationKeyHash,
  unlock_msg: ByteArray,
}

pub type Redeemer {
  msg: ByteArray,
}