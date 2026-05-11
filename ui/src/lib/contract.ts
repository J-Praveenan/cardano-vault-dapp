import {
  resolvePlutusScriptAddress,
  resolveDataHash,
  stringToHex,
  mConStr0,
} from "@meshsdk/core";

import type { PlutusScript } from "@meshsdk/core";

import cbor from "cbor";
import plutusBlueprint from "../data/plutus.json";

export const scriptCbor = cbor
  .encode(Buffer.from(plutusBlueprint.validators[0].compiledCode, "hex"))
  .toString("hex");

export const script: PlutusScript = {
  code: scriptCbor,
  version: "V3",
};

export const scriptAddress = resolvePlutusScriptAddress(script, 0);

export function createDatum(
  ownerPubKeyHash: string,
  unlockMessage: string
) {
  return mConStr0([
    ownerPubKeyHash,
    stringToHex(unlockMessage),
  ]);
}

export function createRedeemer(message: string) {
  return mConStr0([
    stringToHex(message),
  ]);
}

export function getDatumHash(
  ownerPubKeyHash: string,
  unlockMessage: string
) {
  return resolveDataHash(
    createDatum(ownerPubKeyHash, unlockMessage)
  );
}