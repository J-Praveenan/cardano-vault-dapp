"use client";

import { useState } from "react";

import {
  CardanoWallet,
  useWallet,
  useLovelace,
} from "@meshsdk/react";

import {
  BlockfrostProvider,
  MeshTxBuilder,
  resolvePaymentKeyHash,
  resolveDataHash,
} from "@meshsdk/core";

import {
  script,
  scriptAddress,
  createDatum,
  createRedeemer,
} from "../lib/contract";
import toast, { Toaster } from "react-hot-toast";

export default function CardanoVaultDApp() {
  const { wallet, connected } = useWallet();
  const lovelace = useLovelace();

  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [txHash, setTxHash] = useState("");
  const [txType, setTxType] = useState("");
  const [history, setHistory] = useState<any[]>([]);
  const [darkMode, setDarkMode] = useState(true);

  const [amount, setAmount] = useState("5");
  const [unlockMessage, setUnlockMessage] =
    useState("");

  const balance = lovelace
    ? (Number(lovelace) / 1_000_000).toFixed(2)
    : "0";

   const provider = new BlockfrostProvider(
    process.env.NEXT_PUBLIC_BLOCKFROST_API_KEY!
   );

   const lockAda = async () => {
    if (!connected) {
        toast.error("Connect wallet first");
        return;
    }

    if (!amount || Number(amount) <= 0) {
        toast.error("Enter valid ADA amount");
        return;
    }

    if (!unlockMessage) {
        toast.error("Enter unlock message");
        return;
    }

    setLoading(true);
    setStatus("Building transaction...");

    try {
        const utxos = await wallet.getUtxos();
        const changeAddress = await wallet.getChangeAddress();
        const usedAddresses = await wallet.getUsedAddresses();

        const ownerPubKeyHash = resolvePaymentKeyHash(
            usedAddresses[0]
        );

        const datum = createDatum(
            ownerPubKeyHash,
            unlockMessage
        );

        const txBuilder = new MeshTxBuilder({
            fetcher: provider,
            submitter: provider,
            verbose: true,
        });

        const lovelaceAmount = (
            Number(amount) * 1_000_000
        ).toString();

        const unsignedTx = await txBuilder
        .txOut(scriptAddress, [
            {
            unit: "lovelace",
            quantity: lovelaceAmount,
            },
        ])
        .txOutDatumHashValue(datum)
        .changeAddress(changeAddress)
        .selectUtxosFrom(utxos)
        .complete();

        setStatus("Waiting for wallet signature...");

        const signedTx = await wallet.signTx(unsignedTx);

        setStatus("Submitting transaction...");

        const submittedTxHash = await wallet.submitTx(signedTx);

        setTxHash(submittedTxHash);
        setTxType("LOCK");
        setStatus("ADA locked successfully");
        setHistory((prev) => [
            {
                type: "LOCK",
                amount,
                txHash: submittedTxHash,
                date: new Date().toLocaleString(),
            },
            ...prev,
        ]);
        toast.success("ADA locked successfully");

    } catch (error) {
        console.error(error);
        setStatus("Lock transaction failed");
    } finally {
        setLoading(false);
    }
   };

   const unlockAda = async () => {
    if (!connected) {
        toast.error("Connect wallet first");
        return;
    }

    if (!unlockMessage) {
        toast.error("Enter unlock message");
        return;
    }

    setLoading(true);
    setStatus("Preparing unlock transaction...");

    try {
        const utxos = await wallet.getUtxos();
        const collateral = await wallet.getCollateral();
        const changeAddress = await wallet.getChangeAddress();
        const usedAddresses = await wallet.getUsedAddresses();

        if ( !collateral || collateral.length === 0) {
         toast.error("Collateral not found in wallet");
         return;
        }

        const ownerPubKeyHash = resolvePaymentKeyHash( usedAddresses[0]);

        const datum = createDatum(
            ownerPubKeyHash,
            unlockMessage
        );

        const datumHash = resolveDataHash(datum);

        const scriptUtxos = await provider.fetchAddressUTxOs(
            scriptAddress,
            "lovelace"
        );

        const lockedUtxo = scriptUtxos.find(
            (utxo) =>
            utxo.output.dataHash === datumHash
        );

        if (!lockedUtxo) {
            toast.error("Matching locked UTxO not found");
            return;
        }

        const redeemer = createRedeemer(unlockMessage);

        const txBuilder = new MeshTxBuilder({
            fetcher: provider,
            submitter: provider,
            verbose: true,
        });

        const unsignedTx = await txBuilder
            .spendingPlutusScriptV3()
            .txIn(
            lockedUtxo.input.txHash,
            lockedUtxo.input.outputIndex
            )
            .txInDatumValue(datum)
            .txInRedeemerValue(redeemer)
            .txInScript(script.code)
            .requiredSignerHash(
            ownerPubKeyHash
            )
            .txInCollateral(
            collateral[0].input.txHash,
            collateral[0].input.outputIndex,
            collateral[0].output.amount,
            collateral[0].output.address
            )
            .changeAddress(changeAddress)
            .selectUtxosFrom(utxos)
            .complete();

        setStatus("Waiting for wallet signature...");
        
        const signedTx = await wallet.signTx(
            unsignedTx,
            true
        );

        setStatus("Submitting transaction...");

        const submittedTxHash =
        await wallet.submitTx(signedTx);

        setTxHash(submittedTxHash);

        setStatus( "ADA unlocked successfully");
        setTxType("UNLOCK");
        setHistory((prev) => [
            {
                type: "UNLOCK",
                amount,
                txHash: submittedTxHash,
                date: new Date().toLocaleString(),
            },
            ...prev,
        ]);
        toast.success("ADA unlocked successfully");

    } catch (error) {
        console.error(error);

        setStatus("Unlock transaction failed");
    } finally {
        setLoading(false);
    }
    };

  return (
    <main
        className={`min-h-screen px-6 py-10 transition-all duration-300 ${
            darkMode
            ? "bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 text-white"
            : "bg-gradient-to-br from-slate-100 via-white to-slate-200 text-slate-900"
        }`}
    >
        <Toaster position="top-right" />
        <div className="mx-auto max-w-6xl">
        <div className="mb-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-blue-400">
                Cardano Preprod Testnet
            </p>

            <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
                Cardano Vault DApp
            </h1>

            <p className={ `mt-4 max-w-2xl ${darkMode? "text-slate-300" : "text-slate-500"} ` }>
                Lock and unlock ADA using an Aiken smart contract, datum,
                redeemer validation, and Mesh SDK.
            </p>
            </div>

            <div className="rounded-2xl bg-white/10 text-black p-4 backdrop-blur-md">
                <CardanoWallet />
            </div>
            <button
                onClick={() => setDarkMode(!darkMode)}
                className="rounded-xl border border-white/10 bg-white/10 px-4 py-2"
            >
                {darkMode ? "Light Mode" : "Dark Mode"}
            </button>
        </div>

        {connected ? (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <div className={`rounded-2xl border p-6 shadow-xl backdrop-blur-md ${
                darkMode
                    ? "border-white/10 bg-white/10 text-white"
                    : "border-slate-200 bg-white text-slate-900"
                }`}>
                <h2 className={ `text-sm font-semibold uppercase tracking-wide ${darkMode? "text-slate-300" : "text-blue-400"} ` }>
                Wallet Balance
                </h2>

                <p className="mt-4 text-4xl font-bold">
                {balance}
                <span className={ `ml-2 text-lg ${darkMode? "text-slate-300" : "text-slate-400"} ` }>ADA</span>
                </p>

                <p className={ `mt-3 text-sm ${darkMode? "text-slate-400" : "text-slate-500"} ` }>
                Connected wallet balance on Cardano Preprod.
                </p>
            </div>

            <div className={`rounded-2xl border p-6 shadow-xl backdrop-blur-md lg:col-span-2 ${
                darkMode
                    ? "border-white/10 bg-white/10 text-white"
                    : "border-slate-200 bg-white text-slate-900"
                }`}>
                <h2 className="text-xl font-bold">Vault Settings</h2>

                <p className={`mt-1 text-sm ${darkMode ? "text-slate-400" : "text-slate-500"} `}>
                Enter the amount to lock and set the unlock validation message.
                </p>

                <div className="mt-6 grid gap-5 grid-cols-1 md:grid-cols-2">
                <div>
                    <label className={ `b-2 block text-sm font-medium ${darkMode? "text-slate-300" : "text-blue-400"} ` }>
                    ADA Amount
                    </label>

                    <input
                    type="number"
                    min="1"
                    step="0.1"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className={`w-full rounded-xl border px-4 py-3 outline-none transition ${
                        darkMode
                            ? "border-white/10 bg-slate-950/60 text-white"
                            : "border-slate-300 bg-slate-100 text-black"
                        }`}
                    placeholder="5"
                    />
                </div>

                <div>
                    <label className={`mb-2 block text-sm font-medium ${darkMode? "text-slate-300" : "text-blue-400"}`}>
                    Unlock Message
                    </label>

                    <input
                    type="text"
                    value={unlockMessage}
                    onChange={(e) => setUnlockMessage(e.target.value)}
                    className={`w-full rounded-xl border px-4 py-3 outline-none transition ${
                        darkMode
                            ? "border-white/10 bg-slate-950/60 text-white"
                            : "border-slate-300 bg-slate-100 text-black"
                        }`}
                    placeholder="Enter unlock message"
                    />
                </div>
                </div>

                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                    <button 
                        onClick={lockAda}
                        disabled={loading} 
                        className="rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white shadow-lg transition hover:bg-blue-500">

                        {loading ? "Processing..." : "Lock ADA"}
                        
                    </button>

                    <button
                        onClick={unlockAda}
                        disabled={loading} 
                        className="rounded-xl bg-emerald-600 px-6 py-3 font-semibold text-white shadow-lg transition hover:bg-emerald-500">

                        {loading ? "Processing..." : "Unlock ADA"}
                    </button>
                </div>

                {
                    status && (
                        <div className={`mt-6 rounded-2xl border p-5 ${
                            darkMode
                                ? "border-white/10 bg-slate-950/40"
                                : "border-slate-200 bg-slate-100"
                            }`}>

                        <div className="flex items-center justify-between">

                            <div>
                            <p className={`text-sm ${darkMode ? "text-slate-400" : "text-slate-500"} `}>
                                Transaction Status
                            </p>

                            <h3 className="mt-1 text-lg font-semibold">
                                {status}
                            </h3>
                            </div>

                            <div
                            className={`rounded-full px-4 py-2 text-sm font-semibold ${
                                txType === "LOCK"
                                ? "bg-blue-500/20 text-blue-300"
                                : "bg-emerald-500/20 text-emerald-300"
                            }`}
                            >
                            {txType}
                            </div>

                        </div>

                        {
                            txHash && (
                            <div className="mt-5">

                                <p className={`mb-2 text-sm ${darkMode ? "text-slate-400" : "text-slate-500"} `}>
                                Transaction Hash
                                </p>

                                <div className={`rounded-xl ${darkMode ? "bg-black/30" : "bg-white"} p-3 text-sm break-all`}>
                                <a
                                    href={`https://preprod.cardanoscan.io/transaction/${txHash}`}
                                    target="_blank"
                                    className="text-blue-400 hover:text-blue-400"
                                    >
                                    View Transaction on Cardanoscan
                                </a>
                                </div>

                            </div>
                            )
                        }

                        </div>
                    )
                    }
            </div>

            <div className={`rounded-2xl border p-6 shadow-xl backdrop-blur-md lg:col-span-3 ${
                darkMode
                    ? "border-white/10 bg-white/10"
                    : "border-slate-200 bg-white"
                }`}>
                <h2 className="text-xl font-bold">How It Works</h2>

                <div className="mt-5 grid gap-4 md:grid-cols-3">
                <div className={`rounded-xl p-4 ${
                    darkMode
                        ? "bg-slate-950/50"
                        : "bg-slate-100"
                    }`}>
                    <p className="font-semibold text-blue-400">1. Lock ADA</p>
                    <p className={`mt-2 text-sm ${darkMode ? "text-slate-400" : "text-slate-500"} `}>
                    ADA is sent to the script address with datum.
                    </p>
                </div>

                <div className={`rounded-xl p-4 ${
                    darkMode
                        ? "bg-slate-950/50"
                        : "bg-slate-100"
                    }`}>
                    <p className="font-semibold text-blue-400">2. Validate</p>
                    <p className={`mt-2 text-sm ${darkMode ? "text-slate-400" : "text-slate-500"} `}>
                    The redeemer message is checked by the validator.
                    </p>
                </div>

                <div className={`rounded-xl p-4 ${
                    darkMode
                        ? "bg-slate-950/50"
                        : "bg-slate-100"
                    }`}>
                    <p className="font-semibold text-blue-400">3. Unlock</p>
                    <p className={`mt-2 text-sm ${darkMode ? "text-slate-400" : "text-slate-500"} `}>
                    ADA unlocks only when the owner signs correctly.
                    </p>
                </div>
                </div>
            </div>

            <div className={`mt-6 rounded-2xl border p-6 backdrop-blur-md lg:col-span-3 ${
                    darkMode
                        ? "border-white/10 bg-white/10"
                        : "border-slate-200 bg-white"
                    }`}>
                <div className={`mt-6 overflow-hidden rounded-xl border ${
                    darkMode
                        ? "border-white/10"
                        : "border-slate-200"
                    }`}>
                    <table className="w-full table-fixed text-left text-sm">
                        <thead className={`${
                            darkMode
                                ? "bg-slate-950/60 text-slate-300"
                                : "bg-slate-100 text-slate-700"
                            }`}>
                        <tr>
                            <th className="w-1/5 px-4 py-3">Type</th>
                            <th className="w-1/5 px-4 py-3">Amount</th>
                            <th className="w-2/5 px-4 py-3">Date</th>
                            <th className="w-1/5 px-4 py-3">Explorer</th>
                        </tr>
                        </thead>

                        <tbody>
                        {history.map((item, index) => (
                            <tr key={index} className="border-t border-white/10">
                            <td className="px-4 py-4 font-semibold">
                                {item.type}
                            </td>

                            <td className="px-4 py-4">
                                {item.amount} ADA
                            </td>

                            <td className={`px-4 py-4 ${darkMode ? "text-slate-300" : "text-slate-500"} `}>
                                {item.date}
                            </td>

                            <td className="px-4 py-4">
                                <a
                                href={`https://preprod.cardanoscan.io/transaction/${item.txHash}`}
                                target="_blank"
                                className="text-blue-400 hover:text-blue-400"
                                >
                                View
                                </a>
                            </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                    </div>
                </div>
            </div>
        ) : (
            <div className="rounded-2xl border border-white/10 bg-white/10 p-8 text-center shadow-xl backdrop-blur-md">
            <h2 className="text-2xl font-bold">Connect Your Wallet</h2>
            <p className={`mt-3 ${darkMode ? "text-slate-300" : "text-slate-500"} `}>
                Connect a Cardano wallet to start locking and unlocking ADA.
            </p>
            </div>
        )}
        </div>
    </main>
    );
}