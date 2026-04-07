/**
 * ═══════════════════════════════════════════════════════════════
 *  PayrollChain — Web3 Integration (app.js)
 *  Connects MetaMask → Payroll smart contract, handles all
 *  interactions: add employee, pay salary, fund contract,
 *  load employee list, and display live transaction logs.
 * ═══════════════════════════════════════════════════════════════
 */

// ─────────────────────────────────────────────────────────────
//  🔧  CONTRACT CONFIGURATION
//  After compiling Payroll.sol in Remix and deploying via
//  MetaMask, paste the deployed contract address below.
// ─────────────────────────────────────────────────────────────

const CONTRACT_ADDRESS = "0xAb2228210ce72067E405A0c8498DBf10a3DF0173";

const CONTRACT_ABI = [
    {
        "inputs": [],
        "stateMutability": "nonpayable",
        "type": "constructor"
    },
    {
        "anonymous": false,
        "inputs": [
            { "indexed": true, "name": "funder", "type": "address" },
            { "indexed": false, "name": "amount", "type": "uint256" },
            { "indexed": false, "name": "timestamp", "type": "uint256" }
        ],
        "name": "ContractFunded",
        "type": "event"
    },
    {
        "anonymous": false,
        "inputs": [
            { "indexed": true, "name": "employeeAddress", "type": "address" },
            { "indexed": false, "name": "salary", "type": "uint256" },
            { "indexed": false, "name": "timestamp", "type": "uint256" }
        ],
        "name": "EmployeeAdded",
        "type": "event"
    },
    {
        "anonymous": false,
        "inputs": [
            { "indexed": true, "name": "employeeAddress", "type": "address" },
            { "indexed": false, "name": "timestamp", "type": "uint256" }
        ],
        "name": "EmployeeRemoved",
        "type": "event"
    },
    {
        "anonymous": false,
        "inputs": [
            { "indexed": true, "name": "employeeAddress", "type": "address" },
            { "indexed": false, "name": "amount", "type": "uint256" },
            { "indexed": false, "name": "timestamp", "type": "uint256" }
        ],
        "name": "SalaryPaid",
        "type": "event"
    },
    {
        "inputs": [
            { "name": "_employee", "type": "address" },
            { "name": "_salary", "type": "uint256" }
        ],
        "name": "addEmployee",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [{ "name": "", "type": "uint256" }],
        "name": "employeeAddresses",
        "outputs": [{ "name": "", "type": "address" }],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [{ "name": "", "type": "address" }],
        "name": "employees",
        "outputs": [
            { "name": "walletAddress", "type": "address" },
            { "name": "salary", "type": "uint256" },
            { "name": "isActive", "type": "bool" },
            { "name": "lastPaidAt", "type": "uint256" }
        ],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [],
        "name": "fundContract",
        "outputs": [],
        "stateMutability": "payable",
        "type": "function"
    },
    {
        "inputs": [],
        "name": "getContractBalance",
        "outputs": [{ "name": "", "type": "uint256" }],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [{ "name": "_employee", "type": "address" }],
        "name": "getEmployee",
        "outputs": [
            { "name": "", "type": "address" },
            { "name": "", "type": "uint256" },
            { "name": "", "type": "bool" },
            { "name": "", "type": "uint256" }
        ],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [],
        "name": "getEmployeeCount",
        "outputs": [{ "name": "", "type": "uint256" }],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [],
        "name": "owner",
        "outputs": [{ "name": "", "type": "address" }],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [{ "name": "_employee", "type": "address" }],
        "name": "paySalary",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [{ "name": "_employee", "type": "address" }],
        "name": "removeEmployee",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "stateMutability": "payable",
        "type": "receive"
    }
];

// ─────────────────────────────────────────────────────────────
//  Global State
// ─────────────────────────────────────────────────────────────
let web3;            // Web3 instance
let contract;        // Contract instance
let userAccount;     // Currently connected wallet address

// ─────────────────────────────────────────────────────────────
//  DOM References
// ─────────────────────────────────────────────────────────────
const connectBtn        = document.getElementById("connectWalletBtn");
const walletInfoEl      = document.getElementById("walletInfo");
const walletAddressEl   = document.getElementById("walletAddress");
const walletBalanceEl   = document.getElementById("walletBalance");
const networkBadge      = document.getElementById("networkBadge");
const networkNameEl     = document.getElementById("networkName");

const contractBalanceEl = document.getElementById("contractBalance");
const employeeCountEl   = document.getElementById("employeeCount");
const ownerAddressEl    = document.getElementById("ownerAddress");

const addForm           = document.getElementById("addEmployeeForm");
const fundForm          = document.getElementById("fundContractForm");
const payForm           = document.getElementById("paySalaryForm");
const refreshBtn        = document.getElementById("refreshEmployeesBtn");
const clearLogBtn       = document.getElementById("clearLogBtn");

const tableBody         = document.getElementById("employeeTableBody");
const emptyState        = document.getElementById("emptyState");
const txLog             = document.getElementById("txLog");
const txLogEmpty        = document.getElementById("txLogEmpty");

const statusBanner      = document.getElementById("statusBanner");
const statusIcon        = document.getElementById("statusIcon");
const statusText        = document.getElementById("statusText");
const statusClose       = document.getElementById("statusClose");

// ─────────────────────────────────────────────────────────────
//  Utility Helpers
// ─────────────────────────────────────────────────────────────

/** Shorten an address: 0x1234…abcd */
function shortAddr(addr) {
    if (!addr) return "—";
    return addr.slice(0, 6) + "…" + addr.slice(-4);
}

/** Format wei to ETH (string) */
function weiToEth(wei) {
    return parseFloat(web3.utils.fromWei(wei.toString(), "ether")).toFixed(4);
}

/** Format a UNIX timestamp to a readable date string */
function formatTimestamp(ts) {
    if (!ts || ts === "0") return "Never";
    const d = new Date(Number(ts) * 1000);
    return d.toLocaleString();
}

/** Current time as HH:MM:SS */
function nowTime() {
    return new Date().toLocaleTimeString();
}

// ─────────────────────────────────────────────────────────────
//  Status Banner
// ─────────────────────────────────────────────────────────────

function showStatus(type, icon, message) {
    statusBanner.className = `status-banner status-banner--${type}`;
    statusIcon.textContent = icon;
    statusText.textContent = message;
    statusBanner.classList.remove("hidden");
}

function hideStatus() {
    statusBanner.classList.add("hidden");
}

statusClose.addEventListener("click", hideStatus);

// ─────────────────────────────────────────────────────────────
//  Transaction Log
// ─────────────────────────────────────────────────────────────

/**
 * Append a new entry to the transaction log panel.
 * @param {'add'|'salary'|'fund'|'remove'|'info'} type
 * @param {string} title
 * @param {string} detail
 */
function addTxLog(type, title, detail) {
    txLogEmpty.classList.add("hidden");

    const icons = { add: "👤", salary: "💸", fund: "💰", remove: "🗑️", info: "ℹ️" };
    const classes = { add: "", salary: "tx-entry--salary", fund: "tx-entry--fund", remove: "tx-entry--remove", info: "" };

    const entry = document.createElement("div");
    entry.className = `tx-entry ${classes[type] || ""}`;
    entry.innerHTML = `
        <div class="tx-entry__icon">${icons[type] || "📝"}</div>
        <div class="tx-entry__body">
            <div class="tx-entry__title">${title}</div>
            <div class="tx-entry__detail">${detail}</div>
        </div>
        <div class="tx-entry__time">${nowTime()}</div>
    `;

    // Prepend so newest is at top
    txLog.insertBefore(entry, txLog.firstChild.nextSibling);
}

clearLogBtn.addEventListener("click", () => {
    txLog.querySelectorAll(".tx-entry").forEach(el => el.remove());
    txLogEmpty.classList.remove("hidden");
});

// ─────────────────────────────────────────────────────────────
//  Button Loading State
// ─────────────────────────────────────────────────────────────

function setLoading(btn, loading) {
    const text   = btn.querySelector(".btn__text");
    const loader = btn.querySelector(".btn__loader");
    if (loading) {
        btn.disabled = true;
        if (text) text.classList.add("hidden");
        if (loader) loader.classList.remove("hidden");
    } else {
        btn.disabled = false;
        if (text) text.classList.remove("hidden");
        if (loader) loader.classList.add("hidden");
    }
}

// ─────────────────────────────────────────────────────────────
//  🔌  WALLET CONNECTION
// ─────────────────────────────────────────────────────────────

async function connectWallet() {
    // 1. Check MetaMask is installed
    if (typeof window.ethereum === "undefined") {
        showStatus("error", "❌", "MetaMask is not installed. Please install it from metamask.io");
        return;
    }

    try {
        showStatus("pending", "⏳", "Requesting wallet connection…");

        // 2. Request account access
        const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
        userAccount = accounts[0];

        // 3. Create Web3 instance
        web3 = new Web3(window.ethereum);

        // 4. Create contract instance
        contract = new web3.eth.Contract(CONTRACT_ABI, CONTRACT_ADDRESS);

        // 5. Update UI
        connectBtn.classList.add("hidden");
        walletInfoEl.classList.remove("hidden");
        walletAddressEl.textContent = shortAddr(userAccount);

        // Show balance
        const balance = await web3.eth.getBalance(userAccount);
        walletBalanceEl.textContent = weiToEth(balance) + " ETH";

        // Show network
        const chainId = await web3.eth.getChainId();
        const netNames = { 1: "Mainnet", 5: "Goerli", 11155111: "Sepolia", 1337: "Ganache", 5777: "Ganache" };
        networkNameEl.textContent = netNames[chainId] || `Chain ${chainId}`;
        networkBadge.classList.remove("hidden");

        showStatus("success", "✅", `Connected: ${shortAddr(userAccount)}`);
        addTxLog("info", "Wallet Connected", `Address: ${userAccount}`);

        // 6. Load dashboard data
        await refreshDashboard();
        await loadEmployees();

        // 7. Subscribe to contract events
        subscribeEvents();

    } catch (err) {
        handleError("Wallet connection failed", err);
    }
}

// Listen for account / chain changes from MetaMask
if (window.ethereum) {
    window.ethereum.on("accountsChanged", (accounts) => {
        if (accounts.length === 0) {
            location.reload();
        } else {
            userAccount = accounts[0];
            walletAddressEl.textContent = shortAddr(userAccount);
            addTxLog("info", "Account Changed", userAccount);
            refreshDashboard();
            loadEmployees();
        }
    });

    window.ethereum.on("chainChanged", () => {
        location.reload();
    });
}

connectBtn.addEventListener("click", connectWallet);

// ─────────────────────────────────────────────────────────────
//  📊  DASHBOARD DATA
// ─────────────────────────────────────────────────────────────

async function refreshDashboard() {
    if (!contract) return;

    try {
        const [balance, count, owner] = await Promise.all([
            contract.methods.getContractBalance().call(),
            contract.methods.getEmployeeCount().call(),
            contract.methods.owner().call()
        ]);

        contractBalanceEl.textContent = weiToEth(balance) + " ETH";
        employeeCountEl.textContent   = count.toString();
        ownerAddressEl.textContent    = shortAddr(owner);

        const walBal = await web3.eth.getBalance(userAccount);
        walletBalanceEl.textContent = weiToEth(walBal) + " ETH";

    } catch (err) {
        console.error("Dashboard refresh error:", err);
    }
}

// ─────────────────────────────────────────────────────────────
//  👥  LOAD EMPLOYEES
// ─────────────────────────────────────────────────────────────

async function loadEmployees() {
    if (!contract) return;

    try {
        const count = await contract.methods.getEmployeeCount().call();
        const total = parseInt(count);
        tableBody.innerHTML = "";

        if (total === 0) {
            emptyState.classList.remove("hidden");
            return;
        }
        emptyState.classList.add("hidden");

        for (let i = 0; i < total; i++) {
            const addr = await contract.methods.employeeAddresses(i).call();
            const emp  = await contract.methods.getEmployee(addr).call();
            // emp = [walletAddress, salary, isActive, lastPaidAt]

            const row = document.createElement("tr");
            const isActive = emp[2];
            row.innerHTML = `
                <td>${i + 1}</td>
                <td><span class="addr" title="${emp[0]}">${shortAddr(emp[0])}</span></td>
                <td>${weiToEth(emp[1])} ETH</td>
                <td><span class="status-pill ${isActive ? 'status-pill--active' : 'status-pill--inactive'}">${isActive ? 'Active' : 'Inactive'}</span></td>
                <td>${formatTimestamp(emp[3])}</td>
                <td>
                    ${isActive
                        ? `<button class="btn btn--accent btn--sm pay-btn" data-addr="${emp[0]}">Pay</button>`
                        : '—'
                    }
                </td>
            `;
            tableBody.appendChild(row);
        }

        // Attach pay button listeners
        document.querySelectorAll(".pay-btn").forEach(btn => {
            btn.addEventListener("click", () => {
                document.getElementById("payAddress").value = btn.dataset.addr;
                document.getElementById("paySalaryCard").scrollIntoView({ behavior: "smooth" });
            });
        });

    } catch (err) {
        console.error("Load employees error:", err);
    }
}

// ─────────────────────────────────────────────────────────────
//  ➕  ADD EMPLOYEE
// ─────────────────────────────────────────────────────────────

addForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!contract || !userAccount) {
        showStatus("error", "❌", "Please connect your wallet first.");
        return;
    }

    const addr   = document.getElementById("empAddress").value.trim();
    const salary = document.getElementById("empSalary").value.trim();

    if (!web3.utils.isAddress(addr)) {
        showStatus("error", "❌", "Invalid Ethereum address.");
        return;
    }
    if (!salary || parseFloat(salary) <= 0) {
        showStatus("error", "❌", "Salary must be greater than 0.");
        return;
    }

    const salaryWei = web3.utils.toWei(salary, "ether");
    const addBtn = document.getElementById("addEmployeeBtn");

    try {
        setLoading(addBtn, true);
        showStatus("pending", "⏳", "Adding employee — please confirm in MetaMask…");

        await contract.methods.addEmployee(addr, salaryWei).send({ from: userAccount });

        showStatus("success", "✅", `Employee ${shortAddr(addr)} added successfully!`);
        addTxLog("add", "Employee Added", `Address: ${addr} | Salary: ${salary} ETH`);

        addForm.reset();
        await refreshDashboard();
        await loadEmployees();

    } catch (err) {
        handleError("Add Employee failed", err);
    } finally {
        setLoading(addBtn, false);
    }
});

// ─────────────────────────────────────────────────────────────
//  💰  FUND CONTRACT
// ─────────────────────────────────────────────────────────────

fundForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!contract || !userAccount) {
        showStatus("error", "❌", "Please connect your wallet first.");
        return;
    }

    const amount = document.getElementById("fundAmount").value.trim();
    if (!amount || parseFloat(amount) <= 0) {
        showStatus("error", "❌", "Amount must be greater than 0.");
        return;
    }

    const amountWei = web3.utils.toWei(amount, "ether");
    const fundBtn   = document.getElementById("fundContractBtn");

    try {
        setLoading(fundBtn, true);
        showStatus("pending", "⏳", "Funding contract — please confirm in MetaMask…");

        await contract.methods.fundContract().send({
            from: userAccount,
            value: amountWei
        });

        showStatus("success", "✅", `Contract funded with ${amount} ETH!`);
        addTxLog("fund", "Contract Funded", `Amount: ${amount} ETH`);

        fundForm.reset();
        await refreshDashboard();

    } catch (err) {
        handleError("Fund Contract failed", err);
    } finally {
        setLoading(fundBtn, false);
    }
});

// ─────────────────────────────────────────────────────────────
//  💸  PAY SALARY
// ─────────────────────────────────────────────────────────────

payForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!contract || !userAccount) {
        showStatus("error", "❌", "Please connect your wallet first.");
        return;
    }

    const addr = document.getElementById("payAddress").value.trim();
    if (!web3.utils.isAddress(addr)) {
        showStatus("error", "❌", "Invalid Ethereum address.");
        return;
    }

    const payBtn = document.getElementById("paySalaryBtn");

    try {
        setLoading(payBtn, true);
        showStatus("pending", "⏳", "Paying salary — please confirm in MetaMask…");

        await contract.methods.paySalary(addr).send({ from: userAccount });

        showStatus("success", "✅", `Salary paid to ${shortAddr(addr)}!`);
        addTxLog("salary", "Salary Paid", `Employee: ${addr}`);

        payForm.reset();
        await refreshDashboard();
        await loadEmployees();

    } catch (err) {
        handleError("Pay Salary failed", err);
    } finally {
        setLoading(payBtn, false);
    }
});

// ─────────────────────────────────────────────────────────────
//  📡  EVENT SUBSCRIPTION
// ─────────────────────────────────────────────────────────────

function subscribeEvents() {
    if (!contract) return;

    try {
        contract.events.EmployeeAdded({})
            .on("data", (event) => {
                const { employeeAddress, salary } = event.returnValues;
                addTxLog("add", "Event: Employee Added", `${employeeAddress} — ${weiToEth(salary)} ETH`);
            });

        contract.events.SalaryPaid({})
            .on("data", (event) => {
                const { employeeAddress, amount } = event.returnValues;
                addTxLog("salary", "Event: Salary Paid", `${employeeAddress} — ${weiToEth(amount)} ETH`);
            });

        contract.events.ContractFunded({})
            .on("data", (event) => {
                const { funder, amount } = event.returnValues;
                addTxLog("fund", "Event: Contract Funded", `${funder} — ${weiToEth(amount)} ETH`);
            });

        contract.events.EmployeeRemoved({})
            .on("data", (event) => {
                const { employeeAddress } = event.returnValues;
                addTxLog("remove", "Event: Employee Removed", employeeAddress);
            });
    } catch (err) {
        console.warn("Event subscription not available on this provider:", err.message);
    }
}

// ─────────────────────────────────────────────────────────────
//  🔄  REFRESH
// ─────────────────────────────────────────────────────────────

refreshBtn.addEventListener("click", async () => {
    if (!contract) {
        showStatus("error", "❌", "Please connect your wallet first.");
        return;
    }
    await refreshDashboard();
    await loadEmployees();
    showStatus("success", "✅", "Data refreshed!");
});

// ─────────────────────────────────────────────────────────────
//  ⚠️  ERROR HANDLER
// ─────────────────────────────────────────────────────────────

function handleError(context, err) {
    console.error(context, err);

    let msg = `${context}: `;

    if (err.code === 4001 || err.message?.includes("User denied")) {
        msg += "Transaction was rejected in MetaMask.";
    } else if (err.message?.includes("insufficient funds")) {
        msg += "Insufficient funds for this transaction.";
    } else if (err.message?.includes("Insufficient contract balance")) {
        msg += "Contract doesn't have enough ETH. Fund it first.";
    } else if (err.message?.includes("Only the contract owner")) {
        msg += "Only the contract owner can perform this action.";
    } else if (err.message?.includes("Employee already exists")) {
        msg += "This employee is already registered.";
    } else if (err.message?.includes("Employee is not active")) {
        msg += "This employee is not active.";
    } else if (err.message?.includes("execution reverted")) {
        const match = err.message.match(/reason string '(.+?)'/);
        msg += match ? match[1] : "Transaction reverted by the contract.";
    } else {
        msg += err.message || "An unknown error occurred.";
    }

    showStatus("error", "❌", msg);
    addTxLog("info", "⚠️ Error", msg);
}

// ─────────────────────────────────────────────────────────────
//  🚀  INIT
// ─────────────────────────────────────────────────────────────
console.log("%c🔗 PayrollChain ready — connect your wallet to begin.", "color:#6C63FF;font-weight:bold;font-size:14px;");
