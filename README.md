# My Roblox Simulator

A private, local gaming simulator modeled after the Roblox desktop interface—featuring live public Roblox experiences, authentic public player profiles, a simulated Robux wallet & transfer ledger, friends management, dark/light mode, and a live public Roblox player search & simulator-only gifting system.

> **Disclaimer:** This is a private simulator project and is **not** affiliated with, endorsed by, or connected to Roblox Corporation. All Robux balances, transfers, and gifts are **100% simulated** inside your browser's local storage and never connect to real Roblox accounts or payments. Public profile and experience lookups use only public read-only Roblox APIs and never ask for passwords, cookies, or private credentials.

## Features

- **Roblox-Style Homescreen & Live Experiences:** Top navigation bar with `ROBLOX` wordmark and centered pill search, compact icon rail sidebar, `For you` / `Charts` / `Plus` sub-tabs, active friends carousel, live `Recommended For You`, `Top Playing Now`, `Top Trending`, and `Up & Coming` Roblox experiences with real 16:9 thumbnails, player counts, ratings, and experience detail galleries.
- **Real Public Roblox Profiles:** Sync any public Roblox username onto your Profile page (or inspect any player from Live Search) with 3D full-body avatar renders, circular headshots, verified badges, Friends/Followers/Following counts, Currently Wearing equipped items, Creations, and Communities.
- **Simulated Robux Wallet:** Balance tracking, daily simulated bonus, peer transfer form with confirmation modal, and filterable transaction history.
- **Live Roblox Player Search & Simulator Gifting:** Dynamic search of real public Roblox usernames/IDs via `/api/roblox/*`, profile preview with real Roblox avatars, confirmation step, and local gift history.
- **User Profile, Friends & Settings:** Avatar style & color customizer, friends list with quick experience/send actions, notification center, Light/Dark mode, and local session logout/login.

## Running Locally

### Prerequisites
- **Node.js 20+** (recommended Node 22+)
- **npm**

### Setup & Start

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server (runs both the React + Vite frontend and the Express public Roblox API proxy on port 3000):
   ```bash
   npm run dev
   ```

3. Open your browser to:
   ```
   http://localhost:3000
   ```

### Production Build

```bash
npm run build
npm start
```
