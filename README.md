# Hereditas: Decentralized Inheritance Protocol

Hereditas is a non-custodial "Dead-Man's Switch" for digital assets. It ensures your crypto wealth is securely passed to your designated heir without relying on centralized intermediaries, lawyers, or permissioned access.

## Features

- **Heartbeat Mechanism**: Users must periodically "ping" the contract to prove they are alive.
- **Automated Expiry**: If the heartbeat stops, the contract enters a claimable state.
- **Veto Security**: A 48-hour grace period allows the owner to cancel any unauthorized claim attempts.
- **Non-Custodial**: You retain full control of your assets until the very moment of transfer.
- **World-Class UI**: A professional, responsive dashboard built with React, Tailwind CSS, and Framer Motion.

## Project Structure

- `contracts/`: Solidity smart contracts (Hardhat).
- `frontend/`: React + Vite frontend application.
- `test/`: Time-travel testing scripts.

## Getting Started

### Prerequisites

- Node.js (v18+)
- Hardhat
- Metamask (or any Web3 wallet)

### Installation

1.  **Clone the repository**:
    ```bash
    git clone https://github.com/Holuwaphemmy01/Hereditas.git
    cd Hereditas
    ```

2.  **Install Dependencies**:
    ```bash
    npm install
    cd frontend
    npm install
    ```

3.  **Compile Contracts**:
    ```bash
    cd ..
    npx hardhat compile
    ```

4.  **Run Tests**:
    ```bash
    npx hardhat test
    ```

5.  **Deploy Local Node**:
    ```bash
    npx hardhat node
    ```

6.  **Deploy Contract**:
    In a new terminal:
    ```bash
    npx hardhat run scripts/deploy.js --network localhost
    ```

7.  **Start Frontend**:
    ```bash
    cd frontend
    npm run dev
    ```

## Security Model

### Veto Power
The 48-hour Veto Window protects against "early" claims or accidental expiry. Even if the main timer runs out, the user has a final chance to stop the transfer once they see the claim initiated.

### Access Control
- `ping()`: Only the owner can call.
- `startClaim()` / `claim()`: Only the designated heir can call.

## License

MIT
