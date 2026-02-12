# Ledger — Landing Page

Marketing homepage for the Ledger AI Agent Marketplace.

Built with **Vite** + **React** + **TypeScript** + **Tailwind CSS**.

## Quick Start

```bash
# Clone the repo
git clone https://github.com/your-org/ledger.git
cd ledger/landing

# Install dependencies
npm install

# Start dev server (port 3002)
npm run dev
```

Or with a single command:

```bash
git clone https://github.com/your-org/ledger.git && cd ledger/landing && npm install && npm run dev
```

## Scripts

| Command           | Description                        |
| ----------------- | ---------------------------------- |
| `npm run dev`     | Start dev server on port 3002      |
| `npm run build`   | Type-check + production build      |
| `npm run preview` | Preview production build on 3002   |

## Design System

**"Neon Forge"** — Cyberpunk luxury aesthetic with electric lime on void black.

- **Display Font**: Syne (bold, geometric, futuristic)
- **Body Font**: DM Sans (clean, modern)
- **Mono Font**: JetBrains Mono
- **Primary Accent**: `#c8ff00` (electric lime)
- **Secondary Accent**: `#00d4ff` (electric cyan)
- **Background**: `#07070a` (void black)

## Tech Stack

- [Vite](https://vite.dev/) — Build tooling
- [React 18](https://react.dev/) — UI framework
- [TypeScript](https://www.typescriptlang.org/) — Type safety
- [Tailwind CSS 3](https://tailwindcss.com/) — Utility-first styling
- Google Fonts (Syne, DM Sans, JetBrains Mono)

## Project Structure

```
landing/
├── index.html
├── package.json
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
├── tsconfig.json
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── index.css
    ├── hooks/
    │   └── useInView.ts
    └── components/
        ├── Navbar.tsx
        ├── Hero.tsx
        ├── Ticker.tsx
        ├── HowItWorks.tsx
        ├── Agents.tsx
        ├── Features.tsx
        ├── Pricing.tsx
        ├── CallToAction.tsx
        └── Footer.tsx
```

## Related

- **App** (port 3001): `apps/web/` — Next.js marketplace UI
- **Agent Service** (port 8001): `services/agent/` — FastAPI agent runtime
- **Oracle Service** (port 8002): `services/oracle/` — Verification oracle
- **Contracts**: `contracts/` — Solidity smart contracts (Hardhat)
