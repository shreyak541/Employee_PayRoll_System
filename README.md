# 🔗 PayrollChain — Blockchain Employee Payroll System

A decentralized employee payroll system built with **Solidity**, **Web3.js**, and **MetaMask**. The contract owner can add employees, fund the contract with ETH, and pay salaries — all recorded on-chain with event logging.

---

## 📁 Folder Structure

```
APD Antig/
├── contracts/
│   └── Payroll.sol            # Smart contract (write & compile in Remix IDE)
├── frontend/
│   ├── index.html             # Main UI
│   ├── css/
│   │   └── style.css          # Styling
│   └── js/
│       └── app.js             # Web3 integration + all logic
├── README.md                  # This file
└── deployment-guide.md        # Detailed deployment walkthrough
```

---

## 🛠 Prerequisites

| Tool        | Purpose                          | Link                                    |
|-------------|----------------------------------|-----------------------------------------|
| **MetaMask**    | Browser wallet + deploy contracts | [metamask.io](https://metamask.io)      |
| **Ganache**     | Local Ethereum blockchain        | [trufflesuite.com](https://trufflesuite.com/ganache/) |
| **Remix IDE**   | Write & compile Solidity code    | [remix.ethereum.org](https://remix.ethereum.org) |
| **Live Server** | Serve the frontend locally       | VS Code extension or `npx serve`        |

> **Workflow:** Remix (write & compile only) → Ganache (local blockchain) → MetaMask (deploy & interact)

---

## 🚀 Quick Start

### 1. Start Ganache
- Open Ganache → **Quickstart (Ethereum)**
- Note the **RPC URL** (`http://127.0.0.1:7545`) and **Chain ID** (`1337`)

### 2. Configure MetaMask
1. MetaMask → Settings → Networks → **Add a Network Manually**
2. Fill in: Network Name = `Ganache Local`, RPC = `http://127.0.0.1:7545`, Chain ID = `1337`, Symbol = `ETH`
3. **Import a Ganache account**: Copy private key from Ganache → MetaMask → Import Account

### 3. Write & Compile in Remix (Compile Only)
1. Open [Remix IDE](https://remix.ethereum.org), create `Payroll.sol`, paste the contract code
2. Compile with Solidity `0.8.19+`
3. **Do NOT deploy from Remix** — MetaMask handles deployment

### 4. Deploy via MetaMask
1. In Remix → Deploy tab → Environment = **Injected Provider (MetaMask)**
2. MetaMask pops up → approve → select your Ganache account
3. Click **Deploy** → confirm in MetaMask
4. Copy the deployed contract address

### 5. Configure & Run Frontend
1. In `frontend/js/app.js`, replace `PASTE_YOUR_CONTRACT_ADDRESS_HERE` with your address
2. Right-click `index.html` → **Open with Live Server** (or `npx -y serve .`)

### 6. Use the App
1. **Connect Wallet** → approve in MetaMask
2. **Fund the contract** with ETH
3. **Add employees** using Ganache account addresses
4. **Pay salaries** — ETH transfers on-chain

---

## 📋 Smart Contract Features

| Feature | Description |
|---------|-------------|
| `addEmployee()` | Register employee with wallet address + salary |
| `paySalary()` | Transfer salary ETH from contract to employee |
| `removeEmployee()` | Deactivate an employee |
| `fundContract()` | Deposit ETH into the contract |
| `onlyOwner` modifier | Restricts admin functions to deployer |
| Events | `EmployeeAdded`, `SalaryPaid`, `ContractFunded`, `EmployeeRemoved` |

---

## 🔧 Troubleshooting

| Issue | Solution |
|-------|----------|
| MetaMask not connecting | Switch to Ganache Local network, refresh page |
| "Only the contract owner" | Use the same account that deployed |
| "Insufficient contract balance" | Fund the contract first |
| Nonce error / TX stuck | MetaMask → Settings → Advanced → Clear Activity Tab Data |

---

## 📖 Full Deployment Guide

See [deployment-guide.md](deployment-guide.md) for detailed step-by-step instructions.
