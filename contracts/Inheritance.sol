// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

contract Inheritance is ReentrancyGuard {
    using SafeERC20 for IERC20;

    enum VaultStatus { Active, Claiming, Claimed }

    struct Vault {
        address owner;
        address heir;
        uint256 lastHeartbeat;
        uint256 heartbeatTimeout;
        uint256 claimStartTime;
        VaultStatus status;
    }

    // Mapping from owner address to their Vault
    mapping(address => Vault) public vaults;

    // Mapping from owner -> token address -> amount (address(0) for ETH)
    mapping(address => mapping(address => uint256)) public balances;

    // List of tokens deposited by each owner to facilitate claiming all
    mapping(address => address[]) public ownerTokens;

    uint256 public constant VETO_WINDOW = 48 hours;

    event VaultCreated(address indexed owner, address indexed heir, uint256 heartbeatTimeout);
    event Heartbeat(address indexed owner, uint256 timestamp);
    event Deposit(address indexed owner, address indexed token, uint256 amount);
    event ClaimStarted(address indexed owner, address indexed heir, uint256 startTime);
    event Claimed(address indexed owner, address indexed heir, address token, uint256 amount);
    event ClaimCancelled(address indexed owner, address indexed heir);
    event SettingsUpdated(address indexed owner, address indexed newHeir, uint256 newTimeout);

    modifier onlyOwner() {
        require(vaults[msg.sender].owner == msg.sender, "Not vault owner");
        _;
    }

    modifier onlyHeir(address owner) {
        require(vaults[owner].heir == msg.sender, "Not vault heir");
        _;
    }

    function createVault(address _heir, uint256 _heartbeatTimeout) external {
        require(vaults[msg.sender].owner == address(0), "Vault already exists");
        require(_heir != address(0), "Invalid heir");
        require(_heartbeatTimeout > VETO_WINDOW, "Timeout too short");

        vaults[msg.sender] = Vault({
            owner: msg.sender,
            heir: _heir,
            lastHeartbeat: block.timestamp,
            heartbeatTimeout: _heartbeatTimeout,
            claimStartTime: 0,
            status: VaultStatus.Active
        });

        emit VaultCreated(msg.sender, _heir, _heartbeatTimeout);
    }

    function ping() external onlyOwner {
        Vault storage v = vaults[msg.sender];
        v.lastHeartbeat = block.timestamp;
        
        if (v.status == VaultStatus.Claiming) {
            v.status = VaultStatus.Active;
            v.claimStartTime = 0;
            emit ClaimCancelled(msg.sender, v.heir);
        }
        
        emit Heartbeat(msg.sender, block.timestamp);
    }

    function depositETH() external payable onlyOwner {
        require(msg.value > 0, "Zero deposit");
        balances[msg.sender][address(0)] += msg.value;
        _addToken(msg.sender, address(0));
        emit Deposit(msg.sender, address(0), msg.value);
    }

    function depositToken(address token, uint256 amount) external onlyOwner {
        require(amount > 0, "Zero deposit");
        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);
        balances[msg.sender][token] += amount;
        _addToken(msg.sender, token);
        emit Deposit(msg.sender, token, amount);
    }

    function _addToken(address owner, address token) internal {
        address[] storage tokens = ownerTokens[owner];
        for (uint i = 0; i < tokens.length; i++) {
            if (tokens[i] == token) return;
        }
        tokens.push(token);
    }

    function startClaim(address owner) external onlyHeir(owner) {
        Vault storage v = vaults[owner];
        require(v.status == VaultStatus.Active, "Vault not active");
        require(block.timestamp > v.lastHeartbeat + v.heartbeatTimeout, "Heartbeat not expired");

        v.status = VaultStatus.Claiming;
        v.claimStartTime = block.timestamp;
        
        emit ClaimStarted(owner, msg.sender, block.timestamp);
    }

    function claim(address owner) external onlyHeir(owner) nonReentrant {
        Vault storage v = vaults[owner];
        require(v.status == VaultStatus.Claiming, "Claim not started");
        require(block.timestamp > v.claimStartTime + VETO_WINDOW, "Veto window active");

        v.status = VaultStatus.Claimed;
        
        address[] memory tokens = ownerTokens[owner];
        for (uint i = 0; i < tokens.length; i++) {
            address token = tokens[i];
            uint256 amount = balances[owner][token];
            if (amount > 0) {
                balances[owner][token] = 0;
                if (token == address(0)) {
                    (bool sent, ) = payable(msg.sender).call{value: amount}("");
                    require(sent, "ETH transfer failed");
                } else {
                    IERC20(token).safeTransfer(msg.sender, amount);
                }
                emit Claimed(owner, msg.sender, token, amount);
            }
        }
    }
    
    function updateSettings(address _heir, uint256 _heartbeatTimeout) external onlyOwner {
        Vault storage v = vaults[msg.sender];
        require(v.status != VaultStatus.Claimed, "Vault claimed");
        require(_heir != address(0), "Invalid heir");
        require(_heartbeatTimeout > VETO_WINDOW, "Timeout too short");

        v.heir = _heir;
        v.heartbeatTimeout = _heartbeatTimeout;
        v.lastHeartbeat = block.timestamp; 
        
        if (v.status == VaultStatus.Claiming) {
            v.status = VaultStatus.Active;
            v.claimStartTime = 0;
            emit ClaimCancelled(msg.sender, v.heir);
        }
        
        emit SettingsUpdated(msg.sender, _heir, _heartbeatTimeout);
    }

    // Allow contract to receive ETH
    receive() external payable {}
}
