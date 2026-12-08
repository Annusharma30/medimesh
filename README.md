# MediMesh – Medicine Supply Intelligence Network

> **Don't wait for the stockout. Predict it. Redistribute it.**

MediMesh treats public healthcare facilities across a district (modeled on **Patna District, Bihar** — 1 Central Medical Store, 1 District Hospital, 2 Sub-divisional Hospitals, 3 CHCs, and 4 PHCs across 12 essential medicines) as a living **supply mesh**. Instead of waiting for manual indents after shelves run dry, MediMesh runs live **Stockout Clocks**, predicts **FEFO expiry wastage**, and proposes **constraint-verified, one-click Transfer Proposals** for human-in-the-loop officer approval.

> **Responsible-AI & Simulation Notice:** All facility stocks, batch numbers, and 12-month daily consumption records are **100% synthetic** (deterministic Mulberry32 PRNG). No real patient data or physical dispatch operations are used. All recommendations are decision support only—an authorised human officer approves every transfer.

---

## Architecture

```mermaid
flowchart LR
    Seed["Deterministic Seed Generator (Patna 11 Nodes / Judge A-B-C)"] --> Forecast["Forecast Engine (Holt-Winters + P10/P90)"]
    Forecast --> Expiry["FEFO Expiry Engine (Unused Units & INR Risk)"]
    Forecast --> Optimizer["Redistribution Optimizer (Safety, Expiry, Cold-Chain)"]
    Expiry --> Optimizer
    Optimizer --> Procurement["Procurement Planner (ROP, EOQ, Order-By)"]
    Optimizer --> HIL["Human-in-the-Loop Approval + Audit Trail"]
    Forecast --> Explain["AI Decision Intelligence & Ask MediMesh (/api/explain)"]
    Optimizer --> Explain
```

---

## Core Modules

1. **Predictive Stockout Intelligence (`lib/forecast`)**
   - Multiplicative Holt-Winters smoothing with 7-day weekly clinic seasonality + recent 7-day momentum adjustment and `P10–P90` uncertainty bands.
   - Computes days-of-cover, projected stockout date, and risk tiers: `Critical (<5d)`, `High (<10d)`, `Watch (<20d)`, `Safe`.
2. **Medicine Expiry Intelligence (`lib/expiry`)**
   - Batch-level **FEFO (First-Expired, First-Out)** sequential depletion against forecasted daily demand.
   - Predicts `expectedToExpireUnused`, ₹ wastage at risk, expiry heat-calendar horizons, and batch actions (`Use First`, `Transfer Out`, `Prioritise Dispensing`, `Donate`, `Return to Supplier`).
3. **Smart Resource Redistribution (`lib/optimizer`)**
   - Scores candidate donor batches → needy receivers by urgency relief, expiry-wastage relief, road distance/ETA, and donor safety cushion.
   - Enforces 5 hard constraints: **donor safety stock protection**, **received batch expiry outlasting receiver days of need**, **2–8°C cold-chain vehicle assignment**, **vehicle capacity**, and **max district distance (110 km)**.
   - Interactive Leaflet mesh map with animated transfer routes + editable quantities + role-gated approval workflow (`Proposed → Approved/Rejected → Dispatched → Received`) + audit trail.
4. **Intelligent Procurement Planning (`lib/procurement`)**
   - Computes uncovered shortfalls after redistribution and in-transit deliveries, Reorder Point (`lead-time demand + safety stock + 1.65σ lead-time variability buffer`), EOQ suggestion, and earliest order-by date with CSV & printable PDF export.
5. **AI Decision Intelligence (`lib/explain` & `/api/explain`)**
   - Plain-language **"Why?"** driver breakdown with feature-contribution bars on every alert.
   - **"Ask MediMesh"** assistant grounded in live computed mesh rows (works 100% offline with deterministic Q&A; optionally uses `GEMINI_API_KEY` from `.env` if provided).
6. **What-If Lab, Time Machine & Command Palette**
   - Live sliders for demand surge %, supplier delay days, facility outage, block outbreak, and a **0–30 day Time Machine** comparing *With vs. Without* MediMesh transfers, plus **Mesh Health Score (0–100)** and `Ctrl+K` Command Palette.

---

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Optional environment variable (app runs 100% offline without it):
```bash
cp .env.example .env.local
# Add GEMINI_API_KEY=... if you want Gemini-phrased grounded responses on /api/explain
```

Run unit tests and production build:
```bash
npm test
npm run build
```

---

## Judge Demo Scenario

Click the pinned **"Judge Demo Scenario"** button in the top bar (or on the landing page) to load the exact brief scenario:
- **Facility A**: Medicine X = `5`, Medicine Y = `80`, Medicine Z = `20`
- **Facility B**: Medicine X = `100`, Medicine Y = `10`, Medicine Z = `15`
- **Facility C**: Medicine X = `20`, Medicine Y = `15`, Medicine Z = `120`

Facility A runs out of Medicine X in ~4 days; Facility B holds surplus Medicine X with an expiring batch; MediMesh immediately proposes a constraint-verified `B → A` transfer ready for editing and officer approval. See [`DEMO.md`](./DEMO.md) for the 2-minute walkthrough script.

---

## Screenshots

### Command Center — Patna District Supply Mesh & KPIs (`/dashboard`)
![MediMesh Command Center](./screenshots/command-center.jpg)

### Smart Resource Redistribution Hub (`/redistribution`)
![Smart Resource Redistribution Hub](./screenshots/redistribution-hub.jpg)

### Transfer Proposal Card with Live Constraint Checks
![Transfer Proposal Approval Card](./screenshots/transfer-proposal-card.png)

### What-If Stress Lab & Time Machine (`/simulator`)
![What-If Stress Lab & Time Machine](./screenshots/what-if-simulator.jpg)

---

## Limitations & Future Scope

- **Current Limitations**: Uses simulated Patna District consumption series, straight-line road tortuosity (`1.25×` Haversine), and client-side session state for approvals.
- **Future Scope**:
  - Direct integration with **e-Aushadhi / state HMIS** inventory APIs and pharmacy POS feeds.
  - Live **IoT 2–8°C cold-chain telemetry** (vaccine/insulin fridge & van loggers) feeding automatic spoilage alerts.
  - **Federated learning across districts** to share seasonal morbidity & outbreak patterns without exposing facility-level sensitive records.
