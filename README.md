# Finix 🛡️
### AI-Powered Trust & Escrow Marketplace for the African Informal Economy 

> **"Finix replaces blind trust with AI-backed, payment-verified proof of reliability."**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Visit%20App-blue)](https://268d802b-7a77-473a-ad41-ec2490ef621b-00-1cdkighca2fwl.janeway.replit.dev/)
[![GitHub](https://img.shields.io/badge/GitHub-Finix-black)](https://github.com/Umarpython001/Finix)
[![Built with Squad](https://img.shields.io/badge/Payments-Squad%20API-green)]( https://squadco.com)

---

## The Problem

Across Nigerian university campuses and the broader African informal economy, thousands of daily transactions happen between students and informal vendors — phone technicians, freelance graphic designers, tailors, and tutors.

**For the Student (Consumer):** There is a massive risk of getting scammed. If a student hands their laptop to a random technician, they risk poor workmanship, stolen parts, or the vendor disappearing with their deposit. Traditional 5-star review systems are easily faked by the vendor's friends.

**For the Vendor (Job Seeker):** Highly skilled young people are underemployed because they cannot reliably prove their competence to a wider audience. They operate in a fragmented system with no formal financial history, making it impossible to get micro-loans or scale their business.

**The Core Bottleneck:** The informal economy runs on blind trust and cash. It is opaque, unverified, and lacks data.

---

## The Solution

**Finix** is an AI-powered, merit-based service marketplace and escrow system. It connects informal job seekers with clients, utilizing data and artificial intelligence to enforce trust, verify reliability, and process payments securely.

It replaces **blind trust** with **AI-backed, payment-verified trust**.

---

## How Finix Uses AI to Verify Trust

### Layer 1 — Sentiment Analysis (NLP)
When a student submits a written review, Finix runs the text through a natural language model that reads the *emotion* behind the words — not just the star rating.

If a student clicks ⭐⭐⭐⭐⭐ but writes *"he delivered but was 3 days late and didn't pick my calls"*, Finix detects the negative sentiment and overrides the 5-star rating when calculating the Trust Score. A vendor's friends can fake stars. They cannot fake language patterns across dozens of reviews.

### Layer 2 — The Finix Trust Score Formula

Every vendor gets a dynamic **Finix Trust Score** calculated from four data signals:

```
TrustScore = (R × 0.3) + (S × 0.2) + (C × 0.3) + (V × 0.2)
```

| Variable | What It Measures |
|---|---|
| **R** | Average star rating from verified clients |
| **S** | AI-generated sentiment score (0–20) from review language |
| **C** | Completion rate — finished jobs vs total jobs taken |
| **V** | Velocity — number of real Squad transactions processed |

**V and C cannot be faked.** They are derived directly from Squad's payment rails. If the job wasn't completed and paid through Finix, it didn't happen.

### Layer 3 — Anomaly Detection (Fraud Prevention)
Finix monitors transaction and review patterns in real time. If the system detects:
- Multiple 5-star reviews from the same IP address within 24 hours
- Payments and reviews clustering unnaturally fast
- A vendor receiving reviews from linked accounts

...it flags it as **"Wash Trading"** — fake reputation farming — and quarantines the vendor's profile. This is the same technique used in crypto markets to detect fake trading volume.

### Layer 4 — Squad-Backed Transaction History as a Credit Signal
Every completed job on Finix builds a vendor's verifiable financial history on Squad's payment rails. A tailor who has completed 50 jobs and received ₦500,000 in verified payouts has a **machine-readable proof of income** — something no bank has ever given them.

---

## The Smart Escrow System (Squad API)

When a student hires a vendor, they don't hand over cash. They pay into a **Finix Escrow Account** powered by Squad.

**The Transaction Lifecycle:**

```
Student pays ₦15,000 via Squad Payment Link
           ↓
    Money held in Finix Escrow
           ↓
  Vendor dashboard: "Funds Secured. Begin Work."
           ↓
    Vendor completes the job
           ↓
  Student confirms + leaves a text review
           ↓
  AI analyzes review → updates Trust Score
           ↓
  Squad API disburses ₦15,000 to vendor's bank account
```

The **"Safe-to-Fail" state** means: the vendor knows they will get paid, and the student knows the vendor cannot run away with the money.

---

## Features

- **AI-Ranked Marketplace** — vendors ranked by Trust Score, not recency or ad spend
- **Smart Escrow** — Squad-powered payment holding with automated disbursement
- **NLP Sentiment Engine** — written reviews analyzed for real sentiment, not just stars
- **Wash Trading Detection** — anomaly detection flags fake review farming
- **Dynamic Trust Score** — four-variable formula updated after every transaction
- **Vendor Onboarding** — bank account connected directly via Squad subaccount creation
- **Real-time Escrow Status** — student dashboard polls for payment confirmation live
- **Role-based Dashboards** — separate views for students and vendors

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, TanStack Query, Wouter, shadcn/ui, Tailwind CSS |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL, Drizzle ORM |
| Payments | Squad API (sandbox) |
| AI / NLP | AFINN-165 sentiment analysis, OpenRouter LLM |
| Monorepo | pnpm workspaces |
| API Contract | OpenAPI 3.1, Orval codegen |
| Hosting | Replit |

---

## Project Structure

```
/
├── artifacts/
│   ├── api-server/          # Express REST API (backend)
│   │   └── src/
│   │       ├── lib/
│   │       │   ├── squad-api.ts      # Squad payment integration
│   │       │   └── trust-engine.ts   # AI Trust Score logic
│   │       └── routes/
│   │           ├── auth.ts           # Authentication
│   │           ├── jobs.ts           # Job lifecycle + escrow
│   │           ├── payments.ts       # Squad webhook + initiation
│   │           ├── reviews.ts        # Reviews + sentiment analysis
│   │           └── vendors.ts        # Vendor profiles + subaccounts
│   └── squadtrust/          # React frontend
│       └── src/
│           ├── pages/               # All page components
│           └── components/          # Shared UI components
└── lib/
    ├── db/                  # Drizzle ORM schema + migrations
    ├── api-client-react/    # Generated TanStack Query hooks
    └── api-zod/             # Generated Zod validators
```

---

## Getting Started

### Prerequisites
- Node.js 18+
- pnpm
- PostgreSQL database
- Squad sandbox account ([squadco.com](https://squadco.com))

### Environment Variables

```env
DATABASE_URL=your_postgres_connection_string
SQUAD_SECRET_KEY=your_squad_sandbox_secret_key
SQUAD_PUBLIC_KEY=your_squad_sandbox_public_key
SESSION_SECRET=any_random_string
```

### Installation

```bash
# Clone the repository
git clone https://github.com/Umarpython001/Finix.git
cd Finix

# Install dependencies
pnpm install

# Push database schema
pnpm db:push

# Start development servers
pnpm dev
```

---

## Demo Credentials

| Role | Email | Password |
|---|---|---|
| Student | amaka@uniben.edu | password123 |
| Vendor | chidi@uniben.edu | password123 |

---

## The User Journey

**Step 1 — Discovery**
A student needs their phone fixed. They open Finix, search "Phone Repair", and see vendors ranked strictly by their AI Trust Score — not who paid for ads.

**Step 2 — Safe Payment**
The student clicks "Hire" and pays ₦15,000 via a Squad payment link. The money is held in Finix escrow. The vendor's dashboard immediately shows: *"Funds Secured. Begin Work."*

**Step 3 — Completion & Payout**
The vendor fixes the phone. The student confirms the job and leaves a written review. Finix's AI reads the review, updates the vendor's Trust Score, and Squad instantly disburses ₦15,000 to the vendor's bank account.

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register as student or vendor |
| POST | `/api/auth/login` | Login |
| GET | `/api/marketplace/featured` | Top vendors by Trust Score |
| GET | `/api/services` | All services (filterable) |
| POST | `/api/jobs` | Create a job (hire a vendor) |
| POST | `/api/payments/initiate` | Generate Squad payment link |
| POST | `/api/payments/webhook` | Squad payment confirmation webhook |
| POST | `/api/jobs/:id/complete` | Mark job complete + trigger payout |
| POST | `/api/reviews` | Submit review + trigger AI analysis |
| PUT | `/api/vendors/me` | Update vendor profile + connect bank |

---

## Built For

**Squad Hackathon** — Building intelligent financial infrastructure for Africa's informal economy.

---

## Team

Built by **Team Finix** 🚀

---

*Finix — Because trust shouldn't be blind.*
