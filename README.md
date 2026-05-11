# Cardano Vault DApp

A smart contract based Cardano DApp for locking and unlocking ADA using Aiken smart contracts, Mesh SDK, and Next.js.

## Features

- Lock ADA into a Plutus V3 smart contract
- Unlock ADA using redeemer validation
- Wallet connection with Lace wallet
- Transaction status and Cardanoscan explorer links
- Modern responsive UI with dark/light mode
- Toast notifications for transaction feedback
- Built on Cardano Preprod Testnet

---

## Tech Stack

### Frontend
- Next.js
- TypeScript
- Tailwind CSS
- Mesh SDK

### Smart Contract
- Aiken
- Plutus V3

### Blockchain Services
- Blockfrost API
- Cardano Preprod Testnet

---


## Smart Contract Logic

The validator checks:

- The transaction must be signed by the owner
- The redeemer message must match the expected unlock message

Example:

```aiken
must_say_hello && must_be_signed
```

---

## Installation

Clone the repository:

```bash
git clone https://github.com/J-Praveenan/cardano-vault-dapp.git
cd cardano-vault-dapp
```

Install dependencies:

```bash
npm install
```

---

## Environment Variables

Create a `.env.local` file:

```env
NEXT_PUBLIC_BLOCKFROST_API_KEY=YOUR_BLOCKFROST_API_KEY
```

---

## Run Frontend

```bash
cd ui
npm run dev
```

Frontend runs on:

```bash
http://localhost:3000
```

---

## Compile Aiken Contract

```bash
cd smart-contract
aiken check
aiken build
```

Generated blueprint:

```bash
plutus.json
```

---

## Wallet Setup

Use a Cardano wallet such as:

- Lace Wallet
- Eternl
- Nami

Connect to:

```bash
Cardano Preprod Testnet
```

---

## How It Works

### Lock ADA

1. User enters ADA amount
2. User enters unlock message
3. ADA is sent to smart contract address
4. Datum hash is stored

### Unlock ADA

1. User provides unlock message
2. Redeemer is validated
3. Validator checks:
   - Correct message
   - Correct owner signature
4. ADA is unlocked back to wallet

---


## Transaction Explorer

Transactions can be viewed on:

```bash
https://preprod.cardanoscan.io/
```

---


## Author

Praveenan



