# Hereditas Frontend

The official frontend for the Hereditas Protocol, built with React, Vite, and Tailwind CSS.

## Tech Stack

- **Framework**: React + Vite
- **Styling**: Tailwind CSS + Framer Motion
- **Web3**: Wagmi + RainbowKit + Viem
- **Icons**: Lucide React
- **Notifications**: Sonner

## Features

- **Wallet Connection**: Supports MetaMask, Rainbow, Coinbase Wallet, etc.
- **Real-Time Status**: View vault health, heartbeat timers, and claim status.
- **Interactive Dashboard**:
    - Create/Initialize Vaults
    - "I Am Alive" Ping Button
    - Heir Claim Interface
- **Responsive Design**: Fully optimized for mobile and desktop.

## Development

1.  **Install Dependencies**:
    ```bash
    npm install --legacy-peer-deps
    ```

2.  **Start Dev Server**:
    ```bash
    npm run dev
    ```

3.  **Build for Production**:
    ```bash
    npm run build
    ```

## Configuration

- **Contract Address**: Update `CONTRACT_ADDRESS` in `src/App.jsx` after deploying a new contract.
- **Tailwind**: Custom theme configured in `tailwind.config.js`.

## License

MIT
