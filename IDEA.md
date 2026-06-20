# TeamPulse — Idea & Discussion Summary

## The Hackathon

**Event:** H0 — Hack the Zero Stack with Vercel v0 and AWS Databases
**Deadline:** June 29, 2026
**Required stack:** Next.js + Tailwind (Vercel) + Amazon DynamoDB / Aurora Serverless v2 / Aurora DSQL
**Track chosen:** B2B

---

## How We Got Here

### Step 1 — Choosing a Direction
We started by narrowing down the domain. Full-stack web expertise + productivity focus pointed clearly toward B2B. We evaluated four ideas:

1. FocusQueue — AI-prioritized personal task inbox
2. StandupSync — async standup for remote teams
3. DeepWork Scheduler — calendar blocker for focus time
4. RetroBoard — collaborative agile retrospectives

### Step 2 — The Pivot
Instead of picking one of those, a new direction emerged: a **manager-facing real-time dashboard** showing what the whole team is working on without anyone having to manually update anything.

We explored pulling data from GitHub (commits, PRs) as the source of truth — but rejected it as too close to micromanagement.

### Step 3 — The Reframe
The key insight: this isn't a surveillance tool. It's a **team visibility tool for high-velocity environments** — hackathons, sprint crunches, startup launches. The whole team sees the big picture so nobody is blocked waiting on someone else.

This shifted the product from "manager watches engineers" to "team works together in a shared space."

### Step 4 — Feature Brainstorm
We expanded the concept into a full feature set:
- Live team board (goal cards + status)
- Blocker wall (post / claim / resolve)
- Goal-scoped chat (no global firehose)
- Session rooms with countdown timer
- Momentum score (team health signal)
- Screen sharing (cut from v1 — too complex)
- Smart nudges, GitHub integration, AI retro draft (all cut from v1)

### Step 5 — The Information Overload Problem
We addressed a critical design tension: too much visibility feels like surveillance and creates anxiety. The resolution became a set of core design principles:

- **Pull over push** — the board is visible when you look, not broadcasting constantly
- **Goal-level visibility** — what you're working on, not how
- **Opt-in vulnerability** — you post a blocker because you *want* help
- **Team score, not individual score** — momentum is collective, never personal

### Step 6 — Market Validation
Research confirmed:
- No tool owns the "real-time session-scoped war room" niche
- Existing tools (Jira, Geekbot, Monday, Miro) are either too heavy, too async, or too general
- Team collaboration software market: $29.5B in 2025, growing at 13.6% CAGR
- Remote work tools: heading to $118B by 2030

### Step 7 — Locking the Scope

**What we're building (v1):**
| Feature | Status |
|---|---|
| Auth (Clerk) | ✅ |
| Session rooms with countdown timer | ✅ |
| Live team board (goal cards + status) | ✅ |
| Blocker wall — post, claim, resolve | ✅ |
| Goal-scoped chat | ✅ |
| Momentum score | ✅ |

**Cut from v1:** screen sharing, GitHub integration, AI retro draft, smart nudges

---

## The One-Liner

> **TeamPulse is a real-time team war room that combines a live status board, a shared blocker wall, and goal-scoped chat — purpose-built for hackathons and sprint teams.**

Think of it as Jira's visibility + Slack's communication, stripped down to what actually matters when you're racing a deadline — no setup, no noise, just your team and what's blocking you from shipping.

---

## High-Level Architecture

```
Browser (Next.js + Tailwind)
        │
        │  HTTP (API Routes)        WebSocket (Pusher)
        │                                  │
        ▼                                  ▼
  Vercel Edge                      Pusher Channels
  (Next.js App Router)             (real-time events)
        │
        │  AWS SDK v3
        ▼
  Amazon DynamoDB
  (Sessions, Goals, Blockers, Messages)
```

**Data flow:** User action → API route writes to DynamoDB → API publishes to Pusher → all browsers in session update instantly.

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router) |
| Styling | Tailwind CSS + shadcn/ui |
| Auth | Clerk |
| Database | Amazon DynamoDB (us-east-1) |
| Real-time | Pusher |
| Deployment | Vercel |

---

## 10-Day Build Plan

| Days | Work |
|---|---|
| 1–2 | Spec, project setup, auth, DynamoDB tables |
| 3–4 | Team board — goal cards, live status, Pusher |
| 5–6 | Blocker wall — post, claim, resolve |
| 7 | Goal-scoped chat |
| 8 | Momentum score + session timer |
| 9 | UI polish, demo data |
| 10 | Demo video, submission deliverables |

---

## Submission Checklist (track progress here)

| # | Deliverable | Status |
|---|---|---|
| 1 | Live Vercel URL | ❌ |
| 2 | Project description | ✅ (drafted above) |
| 3 | 3-minute demo video | ❌ |
| 4 | Architecture diagram | ✅ (drafted above) |
| 5 | AWS DB screenshots | ❌ |
| 6 | Vercel Team ID | ❌ |

---

## Next Steps

1. Align team on the idea
2. Write full PRD / spec
3. Scaffold the project
