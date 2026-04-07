// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title Payroll
 * @notice A blockchain-based employee payroll system.
 *         The contract owner can add employees, fund the contract,
 *         and pay salaries in ETH — all recorded on-chain.
 * @dev Designed for learning and prototyping. Deploy via Remix IDE
 *      with MetaMask (Injected Provider) or a local Ganache network.
 */
contract Payroll {

    // ─── State Variables ────────────────────────────────────────────

    /// @notice The deployer / admin of the contract
    address public owner;

    /// @notice Struct holding each employee's data
    struct Employee {
        address walletAddress;   // Employee's Ethereum address
        uint256 salary;          // Salary in wei (1 ETH = 1e18 wei)
        bool isActive;           // Whether the employee is currently active
        uint256 lastPaidAt;      // Timestamp of the last salary payment
    }

    /// @notice Lookup an employee by their wallet address
    mapping(address => Employee) public employees;

    /// @notice Array of all employee addresses (for enumeration)
    address[] public employeeAddresses;

    // ─── Events ─────────────────────────────────────────────────────

    /// @notice Emitted when a new employee is added
    event EmployeeAdded(
        address indexed employeeAddress,
        uint256 salary,
        uint256 timestamp
    );

    /// @notice Emitted when an employee is removed (deactivated)
    event EmployeeRemoved(
        address indexed employeeAddress,
        uint256 timestamp
    );

    /// @notice Emitted when a salary is paid out
    event SalaryPaid(
        address indexed employeeAddress,
        uint256 amount,
        uint256 timestamp
    );

    /// @notice Emitted when the contract receives ETH
    event ContractFunded(
        address indexed funder,
        uint256 amount,
        uint256 timestamp
    );

    // ─── Modifiers ──────────────────────────────────────────────────

    /// @notice Restricts a function to the contract owner only
    modifier onlyOwner() {
        require(msg.sender == owner, "Only the contract owner can call this function");
        _;
    }

    // ─── Constructor ────────────────────────────────────────────────

    /// @notice Sets the deployer as the contract owner
    constructor() {
        owner = msg.sender;
    }

    // ─── Core Functions ─────────────────────────────────────────────

    /**
     * @notice Add a new employee to the payroll
     * @param _employee  Wallet address of the employee
     * @param _salary    Monthly salary in wei
     */
    function addEmployee(address _employee, uint256 _salary) external onlyOwner {
        // Validate inputs
        require(_employee != address(0), "Invalid employee address");
        require(_salary > 0, "Salary must be greater than zero");
        require(!employees[_employee].isActive, "Employee already exists and is active");

        // Store employee data
        employees[_employee] = Employee({
            walletAddress: _employee,
            salary: _salary,
            isActive: true,
            lastPaidAt: 0
        });

        // Track address for enumeration
        employeeAddresses.push(_employee);

        emit EmployeeAdded(_employee, _salary, block.timestamp);
    }

    /**
     * @notice Pay salary to a specific employee
     * @param _employee  Wallet address of the employee to pay
     */
    function paySalary(address _employee) external onlyOwner {
        // Validate
        require(employees[_employee].isActive, "Employee is not active");
        require(
            address(this).balance >= employees[_employee].salary,
            "Insufficient contract balance to pay salary"
        );

        uint256 amount = employees[_employee].salary;

        // Update state BEFORE transfer (checks-effects-interactions pattern)
        employees[_employee].lastPaidAt = block.timestamp;

        // Transfer ETH to the employee
        (bool success, ) = _employee.call{value: amount}("");
        require(success, "ETH transfer failed");

        emit SalaryPaid(_employee, amount, block.timestamp);
    }

    /**
     * @notice Remove (deactivate) an employee from the payroll
     * @param _employee  Wallet address of the employee to remove
     */
    function removeEmployee(address _employee) external onlyOwner {
        require(employees[_employee].isActive, "Employee is not active or does not exist");

        employees[_employee].isActive = false;

        emit EmployeeRemoved(_employee, block.timestamp);
    }

    /**
     * @notice Fund the contract with ETH so salaries can be paid
     * @dev    Anyone can call this, but typically the owner funds it.
     */
    function fundContract() external payable {
        require(msg.value > 0, "Must send ETH to fund the contract");

        emit ContractFunded(msg.sender, msg.value, block.timestamp);
    }

    // ─── View / Helper Functions ────────────────────────────────────

    /**
     * @notice Get details of a specific employee
     * @param _employee  Wallet address to look up
     * @return walletAddress, salary, isActive, lastPaidAt
     */
    function getEmployee(address _employee)
        external
        view
        returns (address, uint256, bool, uint256)
    {
        Employee memory emp = employees[_employee];
        return (emp.walletAddress, emp.salary, emp.isActive, emp.lastPaidAt);
    }

    /// @notice Returns the total number of employees ever added
    function getEmployeeCount() external view returns (uint256) {
        return employeeAddresses.length;
    }

    /// @notice Returns the current ETH balance held by this contract
    function getContractBalance() external view returns (uint256) {
        return address(this).balance;
    }

    /// @notice Allows the contract to receive plain ETH transfers
    receive() external payable {
        emit ContractFunded(msg.sender, msg.value, block.timestamp);
    }
}
