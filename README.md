# 🏍️ HyperMoto 3D Showroom

[![React](https://img.shields.io/badge/React-19.2-61dafb.svg)](https://react.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-0.185-black.svg)](https://threejs.org/)
[![R3F](https://img.shields.io/badge/@react--three/fiber-9.7-00f3ff.svg)](https://docs.pmnd.rs/react-three-fiber)
[![Express](https://img.shields.io/badge/Express-5.2-000000.svg)](https://expressjs.com/)
[![SQLite](https://img.shields.io/badge/SQLite-better--sqlite3-003b57.svg)](https://github.com/WiseLibs/better-sqlite3)

> A fullstack, interactive 3D motorcycle platform built with **React, Three.js (React Three Fiber), Web Audio API, Express, and SQLite**. Featuring PBR rendering, dynamic bloom post-processing, fullstack JWT user accounts, a personal 3D garage collection, test ride booking with financing calculators, and a manager control dashboard.

---

## 🌟 Key Features

### Phase 1 — 3D & Core Quality
- **Procedural PBR 3D Motorcycle Stage**: High-poly superbike model with braided hydraulic brake lines, gold chain links, titanium exhaust discoloration, and dynamic drop shadows.
- **Post-Processing Shaders (`@react-three/postprocessing`)**: Bloom glow reflections on headlights, neon accents, and film vignetting.
- **3D Hotspots & Camera View Presets**: Interactive 3D component hotspots (*Engine, Brembo Brakes, Cockpit, Exhaust*) with camera transitions.
- **Real-Time 3D Customizer**: Paint colors, finishes (*Metallic Gloss, Stealth Matte, Exposed Carbon*), forged alloy wheels, and carbon aero package.
- **Web Audio API Engine Sound Rev Simulator**: Synthesized dual-oscillator motorcycle rev engine sound with tachometer and RPM slider (1,000–14,000 RPM).

### Phase 2 — Full-Stack Quality
- **Express + SQLite Database Engine**: Native `better-sqlite3` storage with schema fallback JSON store.
- **JWT User Authentication (`users` Table)**: Secure rider registration & login with SHA-256 password salt hashing and JWT tokens stored in `localStorage`.
- **Personal 3D Garage Collection (`saved_garage` Table)**: Save custom 3D builds to user accounts and reload them into the 3D stage with **1-Click**.
- **Test Ride Booking & Financing Estimator**: Form validation, location picker, date handling, and integrated 6.9% APR financing calculator.
- **Manager Control Dashboard (`AdminBookingsModal.jsx`)**: Server-verified admin role access, real-time KPI metrics, booking status updates, delete actions, and CSV report export.

### Phase 3 — Professional Quality
- **SEO & Structured Data**: JSON-LD Schema.org `Motorcycle` product schemas and OpenGraph social sharing meta tags.
- **Automated API Test Suite**: Built-in test script (`npm run test`) verifying all backend endpoints.
- **Security & Validation**: Input sanitization, CORS protection, security headers, and JWT role-based access control.
- **Production Deployment Configs**: Pre-configured `vercel.json` and `render.yaml` deployment blueprints.

---

## 🚀 Quick Start & Installation

### Prerequisites
- **Node.js**: `v18.0.0` or higher
- **npm**: `v9.0.0` or higher

### 1. Clone & Install Dependencies
```bash
# Clone the repository
git clone https://github.com/your-username/hypermoto-3d-showroom.git
cd hypermoto-3d-showroom

# Install dependencies
npm install
```

### 2. Run the Fullstack Application
```bash
# Run both Vite Frontend (5173) and Express API Server (5001) concurrently
npm run dev:all
```
Open **[http://localhost:5173](http://localhost:5173)** in your browser!

---

## 🔌 API Documentation

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| `GET` | `/api/health` | Backend status & database engine check | No |
| `GET` | `/api/bikes` | Fetch flagship superbike catalog | No |
| `POST` | `/api/auth/register` | Register new rider account | No |
| `POST` | `/api/auth/login` | Authenticate user & receive JWT token | No |
| `GET` | `/api/auth/me` | Fetch logged-in user profile | Yes (Bearer) |
| `GET` | `/api/garage` | Fetch user's saved 3D garage builds | Yes (Bearer) |
| `POST` | `/api/garage` | Save custom 3D build to user garage | Yes (Bearer) |
| `POST` | `/api/bookings` | Create new test ride booking | No |
| `GET` | `/api/bookings` | Fetch all test ride bookings | No |
| `PUT` | `/api/bookings/:id` | Update booking status (`Confirmed`, `Completed`, `Cancelled`) | Admin |
| `DELETE` | `/api/bookings/:id` | Delete booking record | Admin |
| `GET` | `/api/admin/metrics` | Fetch dashboard KPI summary statistics | Admin |

---

## 🧪 Running Automated Tests

Run the automated backend integration test suite:
```bash
npm run test
```

---

## 📦 Deployment Configuration

- **Vercel Frontend**: Deployment configuration file provided in [`vercel.json`](file:///c:/Users/jagat/Downloads/files/Trial/vercel.json).
- **Render Backend**: Blueprint file provided in [`render.yaml`](file:///c:/Users/jagat/Downloads/files/Trial/render.yaml).

```bash
# Build production bundle
npm run build
```

---

## 📄 License
Licensed under the [MIT License](LICENSE).

## Security & Environment Setup

Copy `.env.example` to `.env` and configure:
- `JWT_SECRET` (required, minimum 32 characters)
- `FRONTEND_ORIGIN` (default `http://localhost:5173`)
- `ADMIN_EMAIL` and `ADMIN_PASSWORD` (optional, seeds initial admin at startup, or run `npm run create-admin`)

Authentication uses `httpOnly`, `SameSite=Lax` cookies (`1h` expiry) with `scrypt` password hashing and server-side `requireAdmin` role checks.
