# MediMesh – 2-Minute Judge Demo Script

## 0:00 – 0:20 | Landing & Core Idea
- **On screen:** Landing page (`/`).
- **Say:** *"Public health clinics rarely run out of medicines because the district lacks stock—they run out because one PHC has 4 days left while a neighbouring SDH has 45 days sitting near expiry. MediMesh turns Patna District's 11 facilities into a living supply mesh."*
- **Click:** **"Load Judge Demo Scenario (A/B/C)"**.

## 0:20 – 0:55 | Judge Demo Scenario & Stockout Clock
- **On screen:** Command Center (`/dashboard`) with the pinned Judge Demo banner (`A=5/80/20, B=100/10/15, C=20/15/120`).
- **Say:** *"Here is the exact 3-facility, 3-medicine imbalance. Look at Facility A's Stockout Clock for Medicine X—it hits zero in ~4 days 4 hours. Meanwhile Facility B holds 100 units, with an older batch at risk of expiring unused."*
- **Click:** Click **"Why?"** on Facility A's Medicine X Stockout Clock.
- **Say:** *"Every alert includes plain-language Explainability with feature-contribution drivers—no black-box numbers."*

## 0:55 – 1:30 | Smart Redistribution & Human-in-the-Loop Safety
- **Click:** Click the animated **`B → A` route** on the map (or **"Review All Proposals"** → `/redistribution`).
- **Say:** *"MediMesh proposes moving units from Facility B's expiring batch to Facility A, boosting A's cover while preventing wastage. Notice all 5 hard constraints are checked live—donor safety stock, expiry outlasting need, cold-chain van, capacity, and distance."*
- **Action:** Edit the transfer quantity upward (e.g., to `45`) to show **Expiry Outlasts Need / Donor Safety Stock** turning red and blocking approval; restore to `18`, switch Role to **Pharmacist** (approval disabled), then switch back to **District Health Officer** and click **"Approve Transfer"**.

## 1:30 – 2:00 | What-If Stress Lab, Time Machine & Procurement
- **Click:** Navigate to **What-If & Time Machine** (`/simulator`).
- **Action:** Drag **Demand Surge** to `+30%` and scrub **Time Machine** to **Day +12**, toggling **"Apply MediMesh Transfer Recommendations"** on/off to show the Mesh Health Score and avoided stockouts updating live.
- **Click:** Open **"Ask MediMesh"** in the top bar and click *"What should I move from B to A?"* to show the grounded Q&A citing exact source rows, then briefly note **Procurement Planner** (`/procurement`) and **Audit & Reports** (`/audit`) for CSV/PDF export.
