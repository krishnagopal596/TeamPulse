# Design Document: TeamPulse

## Overview

TeamPulse is a real-time team war room web app purpose-built for hackathons and sprint teams. It combines a live status board, a shared blocker wall, and goal-scoped chat into a single, low-friction session experience. The product is designed around the principle that high-velocity teams need shared situational awareness — not surveillance — so every feature is opt-in, goal-level, and team-scored.

The technical approach is a Next.js 15 App Router frontend deployed on Vercel, with Amazon DynamoDB (us-east-1) as the persistent store and Pusher Channels for sub-second real-time event delivery. Authentication is handled by Clerk. All writes follow a single data-flow contract: API route → DynamoDB → Pusher publish → all clients update instantly.

The v1 scope covers six features: Clerk auth, session rooms with countdown timers, a live team board (goal cards + status), a blocker wall (post/claim/resolve), goal-scoped chat, and a momentum score.

---

## Architecture

```mermaid
graph TD
    subgraph Browser["Browser (Next.js 15 + Tailwind + shadcn/ui)"]
        UI[React UI Components]
        PusherClient[Pusher JS Client]
        ClerkFrontend[Clerk Frontend SDK]
    end

    subgraph Vercel["Vercel Edge (Next.js App Router)"]
        AppRouter[App Router Pages & Layouts]
        APIRoutes[API Routes /api/**]
        ClerkMiddleware[Clerk Auth Middleware]
        PusherServer[Pusher Server SDK]
    end

    subgraph AWS["Amazon Web Services (us-east-1)"]
        DynamoDB[(DynamoDB\nSessions · Goals · Blockers · Messages)]
    end

    subgraph Pusher["Pusher Channels"]
        Channel[session-{sessionId} channel]
    end

    UI -->|HTTP fetch| APIRoutes
    ClerkFrontend -->|JWT in header| ClerkMiddleware
    ClerkMiddleware --> APIRoutes
    APIRoutes -->|AWS SDK v3| DynamoDB
    APIRoutes -->|trigger event| PusherServer
    PusherServer --> Channel
    Channel -->|WebSocket push| PusherClient
    PusherClient --> UI
    AppRouter --> UI
```

---

## Sequence Diagrams

### Session Join Flow

```mermaid
sequenceDiagram
    participant B as Browser
    participant API as Next.js API Route
    participant DB as DynamoDB
    participant P as Pusher

    B->>API: POST /api/sessions/{id}/join (Clerk JWT)
    API->>API: verifyClerkToken()
    API->>DB: GetItem(Sessions, PK=SESSION#{id})
    DB-->>API: session record
    API->>DB: PutItem(SessionMembers, userId + sessionId)
    API->>P: trigger("member-joined", {userId, displayName})
    P-->>B: WebSocket push to all members
    API-->>B: 200 { session, goals, blockers }
```

### Goal Status Update Flow

```mermaid
sequenceDiagram
    participant B as Browser
    participant API as Next.js API Route
    participant DB as DynamoDB
    participant P as Pusher

    B->>API: PATCH /api/goals/{id} { status: "in_progress" }
    API->>API: verifyClerkToken()
    API->>DB: UpdateItem(Goals, PK=SESSION#{sId}#GOAL#{id})
    DB-->>API: updatedAt, version
    API->>P: trigger("goal-updated", { goalId, status, updatedBy })
    P-->>B: WebSocket push → optimistic UI confirms
    API-->>B: 200 { goal }
```

### Blocker Lifecycle Flow

```mermaid
sequenceDiagram
    participant B as Browser
    participant API as Next.js API Route
    participant DB as DynamoDB
    participant P as Pusher

    B->>API: POST /api/blockers { goalId, description }
    API->>DB: PutItem(Blockers, status="open")
    API->>P: trigger("blocker-posted", blocker)
    P-->>B: push to all members

    B->>API: PATCH /api/blockers/{id} { action: "claim" }
    API->>DB: UpdateItem status="claimed", claimedBy=userId
    API->>P: trigger("blocker-claimed", { blockerId, claimedBy })
    P-->>B: push to all members

    B->>API: PATCH /api/blockers/{id} { action: "resolve" }
    API->>DB: UpdateItem status="resolved", resolvedAt=timestamp
    API->>P: trigger("blocker-resolved", { blockerId })
    P-->>B: push to all members
```

### Chat Message Flow

```mermaid
sequenceDiagram
    participant B as Browser
    participant API as Next.js API Route
    participant DB as DynamoDB
    participant P as Pusher

    B->>API: POST /api/goals/{goalId}/messages { text }
    API->>DB: PutItem(Messages, PK=SESSION#{sId}#GOAL#{gId}, SK=MSG#{timestamp}#{uuid})
    API->>P: trigger("message-sent", { goalId, message })
    P-->>B: push to all members subscribed to goal chat
    API-->>B: 201 { message }
```


---

## Components and Interfaces

### Component 1: SessionRoom

**Purpose**: The top-level container for a TeamPulse session. Manages session state, Pusher subscription, and renders the board, blocker wall, chat, and timer.

**Interface**:
```typescript
interface SessionRoomProps {
  sessionId: string
  currentUser: ClerkUser
}

interface SessionState {
  session: Session
  goals: Goal[]
  blockers: Blocker[]
  members: SessionMember[]
  momentumScore: number
}
```

**Responsibilities**:
- Subscribe to `session-{sessionId}` Pusher channel on mount, unsubscribe on unmount
- Dispatch incoming Pusher events to local state reducers
- Pass down session context via React Context
- Render countdown timer synchronized with `session.endsAt`

---

### Component 2: TeamBoard

**Purpose**: Displays all goal cards for the session in a grid. Each card shows goal title, owner, status badge, and blocker count.

**Interface**:
```typescript
interface TeamBoardProps {
  goals: Goal[]
  onStatusChange: (goalId: string, status: GoalStatus) => Promise<void>
}

type GoalStatus = "not_started" | "in_progress" | "blocked" | "done"
```

**Responsibilities**:
- Render a `GoalCard` for each goal
- Optimistically update status on user interaction before API response
- Visually highlight goals with active blockers

---

### Component 3: BlockerWall

**Purpose**: A shared wall where team members post, claim, and resolve blockers. Organized by goal.

**Interface**:
```typescript
interface BlockerWallProps {
  blockers: Blocker[]
  goals: Goal[]
  currentUserId: string
  onPost: (input: CreateBlockerInput) => Promise<void>
  onClaim: (blockerId: string) => Promise<void>
  onResolve: (blockerId: string) => Promise<void>
}

interface CreateBlockerInput {
  goalId: string
  description: string
}
```

**Responsibilities**:
- Group blockers by status (open → claimed → resolved)
- Allow any member to claim an open blocker
- Allow the claimer to mark it resolved
- Show claimer's display name and time elapsed

---

### Component 4: GoalChat

**Purpose**: A scoped chat panel per goal. Opens as a slide-over or inline panel when a goal card is expanded.

**Interface**:
```typescript
interface GoalChatProps {
  goalId: string
  sessionId: string
  messages: Message[]
  currentUser: ClerkUser
  onSend: (text: string) => Promise<void>
}
```

**Responsibilities**:
- Render message history with sender name, avatar, and timestamp
- Auto-scroll to latest message on new arrival
- Submit message on Enter key or button click
- Keep message input optimistically cleared before API confirms

---

### Component 5: MomentumScore

**Purpose**: Displays the team's collective momentum score — a composite health signal, never broken down by individual.

**Interface**:
```typescript
interface MomentumScoreProps {
  score: number          // 0–100
  trend: "up" | "down" | "stable"
  breakdown: MomentumBreakdown
}

interface MomentumBreakdown {
  goalsInProgress: number
  goalsDone: number
  openBlockers: number
  resolvedBlockers: number
  totalGoals: number
}
```

**Responsibilities**:
- Compute and display a 0–100 score badge
- Show trend indicator (arrow up/down/flat)
- Recompute whenever goals or blockers change

---

### Component 6: SessionTimer

**Purpose**: Countdown clock tied to `session.endsAt`. Visible to all members simultaneously.

**Interface**:
```typescript
interface SessionTimerProps {
  endsAt: string   // ISO 8601 timestamp
  onExpire: () => void
}
```

**Responsibilities**:
- Count down in real time using `setInterval` on the client
- Trigger a visual warning state at <10 minutes remaining
- Call `onExpire` when timer reaches zero


---

## Data Models

### DynamoDB Table Design

TeamPulse uses a **single-table design** with composite keys to co-locate related data and minimize read latency.

**Table name**: `teampulse`  
**Partition key**: `PK` (String)  
**Sort key**: `SK` (String)  
**GSI-1**: `GSI1PK` / `GSI1SK` — for user-centric queries  
**GSI-2**: `GSI2PK` / `GSI2SK` — for status-based queries

#### Access Patterns → Key Design

| Access Pattern | PK | SK |
|---|---|---|
| Get session by ID | `SESSION#{sessionId}` | `#METADATA` |
| List goals in session | `SESSION#{sessionId}` | `GOAL#` (begins_with) |
| Get goal by ID | `SESSION#{sessionId}` | `GOAL#{goalId}` |
| List blockers in session | `SESSION#{sessionId}` | `BLOCKER#` (begins_with) |
| Get blocker by ID | `SESSION#{sessionId}` | `BLOCKER#{blockerId}` |
| List messages for goal | `SESSION#{sessionId}#GOAL#{goalId}` | `MSG#` (begins_with) |
| List sessions by user | GSI1: `USER#{userId}` | `SESSION#` (begins_with) |
| List open blockers | GSI2: `SESSION#{sessionId}#OPEN` | `BLOCKER#` (begins_with) |

---

### Model 1: Session

```typescript
interface Session {
  PK: `SESSION#${string}`          // partition key
  SK: "#METADATA"                  // sort key
  sessionId: string                // UUID
  name: string                     // e.g. "Sprint 42 War Room"
  createdBy: string                // Clerk userId
  endsAt: string                   // ISO 8601
  createdAt: string                // ISO 8601
  status: "active" | "ended"
  // GSI-1 fields
  GSI1PK: `USER#${string}`
  GSI1SK: `SESSION#${string}`
}
```

**Validation Rules**:
- `name` is required, 1–80 characters
- `endsAt` must be a future timestamp at creation time
- `status` defaults to `"active"`

---

### Model 2: Goal

```typescript
interface Goal {
  PK: `SESSION#${string}`
  SK: `GOAL#${string}`
  goalId: string                   // UUID
  sessionId: string
  title: string                    // 1–120 characters
  description?: string
  ownerId: string                  // Clerk userId
  ownerName: string
  status: GoalStatus               // "not_started" | "in_progress" | "blocked" | "done"
  createdAt: string
  updatedAt: string
}

type GoalStatus = "not_started" | "in_progress" | "blocked" | "done"
```

**Validation Rules**:
- `title` is required, 1–120 characters
- `status` defaults to `"not_started"`
- `ownerId` must be a valid Clerk userId present in the session

---

### Model 3: Blocker

```typescript
interface Blocker {
  PK: `SESSION#${string}`
  SK: `BLOCKER#${string}`
  blockerId: string                // UUID
  sessionId: string
  goalId: string
  postedBy: string                 // Clerk userId
  postedByName: string
  description: string              // 1–500 characters
  status: BlockerStatus
  claimedBy?: string               // Clerk userId
  claimedByName?: string
  claimedAt?: string
  resolvedAt?: string
  createdAt: string
  // GSI-2 for status queries
  GSI2PK: `SESSION#${string}#${BlockerStatus}`
  GSI2SK: `BLOCKER#${string}`
}

type BlockerStatus = "open" | "claimed" | "resolved"
```

**Validation Rules**:
- `description` is required, 1–500 characters
- `claimedBy` is required when status is `"claimed"` or `"resolved"`
- `resolvedAt` is required when status is `"resolved"`
- Status transitions are strictly: `open → claimed → resolved` (no skipping, no going back)

---

### Model 4: Message

```typescript
interface Message {
  PK: `SESSION#${string}#GOAL#${string}`
  SK: `MSG#${string}#${string}`   // MSG#{ISO timestamp}#{uuid} for sort order
  messageId: string               // UUID
  sessionId: string
  goalId: string
  senderId: string                // Clerk userId
  senderName: string
  senderAvatar?: string
  text: string                    // 1–1000 characters
  createdAt: string               // ISO 8601
}
```

**Validation Rules**:
- `text` is required, 1–1000 characters, trimmed
- Messages are append-only — no edit or delete in v1

---

### Model 5: SessionMember

```typescript
interface SessionMember {
  PK: `SESSION#${string}`
  SK: `MEMBER#${string}`          // MEMBER#{userId}
  sessionId: string
  userId: string                  // Clerk userId
  displayName: string
  avatarUrl?: string
  joinedAt: string
  // GSI-1
  GSI1PK: `USER#${string}`
  GSI1SK: `SESSION#${string}`
}
```


---

## Algorithmic Pseudocode

### Main Processing Algorithm: Pusher Event Reducer

```pascal
ALGORITHM applyPusherEvent(state, event)
INPUT: state of type SessionState, event of type PusherEvent
OUTPUT: newState of type SessionState

BEGIN
  ASSERT state IS NOT NULL
  ASSERT event.type IS IN validEventTypes
  
  CASE event.type OF
    "goal-updated":
      goal ← findById(state.goals, event.data.goalId)
      IF goal IS NULL THEN
        RETURN state  // stale event, ignore
      END IF
      updatedGoal ← merge(goal, event.data)
      newGoals ← replaceById(state.goals, updatedGoal)
      RETURN state WITH { goals: newGoals, momentumScore: computeMomentum(newGoals, state.blockers) }
      
    "blocker-posted":
      RETURN state WITH { blockers: append(state.blockers, event.data.blocker) }
      
    "blocker-claimed" | "blocker-resolved":
      blocker ← findById(state.blockers, event.data.blockerId)
      IF blocker IS NULL THEN
        RETURN state
      END IF
      updatedBlocker ← merge(blocker, event.data)
      newBlockers ← replaceById(state.blockers, updatedBlocker)
      RETURN state WITH {
        blockers: newBlockers,
        momentumScore: computeMomentum(state.goals, newBlockers)
      }
      
    "member-joined":
      IF memberExists(state.members, event.data.userId) THEN
        RETURN state
      END IF
      RETURN state WITH { members: append(state.members, event.data) }
      
    "message-sent":
      // Delivered via separate per-goal subscription, handled in GoalChat
      RETURN state
      
    DEFAULT:
      RETURN state  // unknown event type — safe no-op
  END CASE
END
```

**Preconditions:**
- `state` is a valid, fully initialized `SessionState`
- `event.type` is a known string constant

**Postconditions:**
- Returns a new state object (immutable update)
- `momentumScore` is recomputed whenever goals or blockers change
- Unknown event types produce no state change

---

### Algorithm: computeMomentum

```pascal
ALGORITHM computeMomentum(goals, blockers)
INPUT: goals of type Goal[], blockers of type Blocker[]
OUTPUT: score of type integer (0–100)

BEGIN
  IF goals IS EMPTY THEN
    RETURN 0
  END IF

  totalGoals      ← LENGTH(goals)
  goalsDone       ← COUNT(g IN goals WHERE g.status = "done")
  goalsInProgress ← COUNT(g IN goals WHERE g.status = "in_progress")
  openBlockers    ← COUNT(b IN blockers WHERE b.status = "open")
  resolvedBlockers ← COUNT(b IN blockers WHERE b.status = "resolved")
  totalBlockers   ← LENGTH(blockers)

  // Progress component (0–60 points)
  progressScore ← ((goalsDone * 2 + goalsInProgress) / (totalGoals * 2)) * 60

  // Blocker resolution component (0–40 points)
  IF totalBlockers = 0 THEN
    blockerScore ← 40
  ELSE
    blockerScore ← (resolvedBlockers / totalBlockers) * 40
    // Penalty: each open blocker subtracts up to 5 points
    penalty ← MIN(openBlockers * 5, blockerScore)
    blockerScore ← blockerScore - penalty
  END IF

  rawScore ← FLOOR(progressScore + blockerScore)
  RETURN CLAMP(rawScore, 0, 100)
END
```

**Preconditions:**
- `goals` is a valid array (may be empty)
- `blockers` is a valid array (may be empty)

**Postconditions:**
- Return value is an integer in [0, 100]
- Score is 0 when `goals` is empty
- Score is 40 when no goals are done/in-progress and no blockers exist yet
- Score approaches 100 as goals complete and blockers resolve

**Loop Invariants:**
- `goalsDone + goalsInProgress ≤ totalGoals` at all times
- `resolvedBlockers ≤ totalBlockers` at all times

---

### Algorithm: validateBlockerTransition

```pascal
ALGORITHM validateBlockerTransition(current, action, requestingUserId)
INPUT: current of type Blocker, action of type "claim" | "resolve", requestingUserId of type string
OUTPUT: ValidationResult of type { valid: boolean, reason?: string }

BEGIN
  ASSERT current IS NOT NULL
  ASSERT action IN ["claim", "resolve"]
  ASSERT requestingUserId IS NOT EMPTY

  IF action = "claim" THEN
    IF current.status ≠ "open" THEN
      RETURN { valid: false, reason: "Only open blockers can be claimed" }
    END IF
    IF current.postedBy = requestingUserId THEN
      RETURN { valid: false, reason: "Cannot claim your own blocker" }
    END IF
    RETURN { valid: true }
  END IF

  IF action = "resolve" THEN
    IF current.status ≠ "claimed" THEN
      RETURN { valid: false, reason: "Only claimed blockers can be resolved" }
    END IF
    IF current.claimedBy ≠ requestingUserId THEN
      RETURN { valid: false, reason: "Only the claimer can resolve a blocker" }
    END IF
    RETURN { valid: true }
  END IF
END
```

**Preconditions:**
- `current.status` is one of `"open" | "claimed" | "resolved"`
- `requestingUserId` is a valid Clerk userId present in the session

**Postconditions:**
- Returns `{ valid: true }` only for allowed transitions
- Returns a descriptive `reason` for every invalid transition


---

## Key Functions with Formal Specifications

### Function 1: `joinSession()`

```typescript
async function joinSession(
  sessionId: string,
  user: ClerkUser
): Promise<{ session: Session; goals: Goal[]; blockers: Blocker[]; members: SessionMember[] }>
```

**Preconditions:**
- `sessionId` is a non-empty string matching an existing `SESSION#` record
- `user` is a valid Clerk user with `userId` and `primaryEmailAddress`
- `session.status === "active"` (not expired)
- `session.endsAt` is in the future

**Postconditions:**
- A `SessionMember` record exists in DynamoDB for `(sessionId, user.userId)` — idempotent on re-join
- A `"member-joined"` Pusher event is triggered on the `session-{sessionId}` channel
- Returns the full session snapshot: session metadata, all goals, all non-resolved blockers, and all members
- If session is not found, throws `NotFoundError`
- If session has ended, throws `SessionExpiredError`

**Side Effects:** DynamoDB write, Pusher publish

---

### Function 2: `updateGoalStatus()`

```typescript
async function updateGoalStatus(
  sessionId: string,
  goalId: string,
  status: GoalStatus,
  requestingUserId: string
): Promise<Goal>
```

**Preconditions:**
- `goalId` belongs to `sessionId`
- `requestingUserId` is a member of `sessionId`
- `status` is one of `"not_started" | "in_progress" | "blocked" | "done"`
- Session is still active (`endsAt` in the future)

**Postconditions:**
- DynamoDB `Goal` item has `status = status` and `updatedAt = now()`
- A `"goal-updated"` Pusher event fires with `{ goalId, status, updatedBy: requestingUserId }`
- Returns the updated `Goal` object
- No other fields on the goal are modified

**Side Effects:** DynamoDB conditional update (`UpdateItem`), Pusher publish

---

### Function 3: `postBlocker()`

```typescript
async function postBlocker(
  input: CreateBlockerInput,
  requestingUserId: string
): Promise<Blocker>
```

**Preconditions:**
- `input.goalId` belongs to an active session
- `input.description` is 1–500 characters after trimming
- `requestingUserId` is a member of the session

**Postconditions:**
- A new `Blocker` item exists in DynamoDB with `status = "open"`
- A `"blocker-posted"` Pusher event fires on the session channel
- Returns the newly created `Blocker`
- Goal `status` is NOT automatically changed to `"blocked"` — that is a separate user action

**Side Effects:** DynamoDB `PutItem`, Pusher publish

---

### Function 4: `transitionBlocker()`

```typescript
async function transitionBlocker(
  blockerId: string,
  action: "claim" | "resolve",
  requestingUserId: string
): Promise<Blocker>
```

**Preconditions:**
- `blockerId` identifies an existing `Blocker`
- `requestingUserId` is a member of the session
- `validateBlockerTransition(current, action, requestingUserId).valid === true`

**Postconditions:**
- If `action === "claim"`: `blocker.status = "claimed"`, `claimedBy = requestingUserId`, `claimedAt = now()`
- If `action === "resolve"`: `blocker.status = "resolved"`, `resolvedAt = now()`
- DynamoDB update uses a conditional expression to prevent race conditions: `attribute_exists(PK) AND #status = :expectedStatus`
- A Pusher event fires: `"blocker-claimed"` or `"blocker-resolved"`
- Returns the updated `Blocker`

**Side Effects:** DynamoDB conditional `UpdateItem`, Pusher publish

---

### Function 5: `sendMessage()`

```typescript
async function sendMessage(
  sessionId: string,
  goalId: string,
  text: string,
  sender: ClerkUser
): Promise<Message>
```

**Preconditions:**
- `goalId` belongs to an active session with `sessionId`
- `text` is 1–1000 characters after trimming
- `sender.userId` is a member of `sessionId`

**Postconditions:**
- A new `Message` item exists in DynamoDB with SK `MSG#{ISO}#{uuid}` ensuring time-ordered retrieval
- A `"message-sent"` Pusher event fires on the `session-{sessionId}` channel with `goalId` scoped payload
- Returns the newly created `Message`
- Messages are strictly append-only: no edit or delete operations in v1

**Side Effects:** DynamoDB `PutItem`, Pusher publish

---

### Function 6: `usePusherSession()` (React hook)

```typescript
function usePusherSession(
  sessionId: string,
  initialState: SessionState
): [SessionState, (event: PusherEvent) => void]
```

**Preconditions:**
- `sessionId` is a non-empty string
- `initialState` is a fully populated `SessionState` from SSR/initial fetch
- Pusher JS client is initialized with app key and cluster config

**Postconditions:**
- Subscribes to `session-{sessionId}` Pusher channel on mount
- Unsubscribes and cleans up on unmount
- All incoming events are dispatched through `applyPusherEvent` reducer
- State updates are immutable and trigger React re-render
- Returns current state and a manual dispatch function for optimistic updates

**Loop Invariants:** Event listener registration count equals 1 per event type (no duplicate bindings on re-render)


---

## Example Usage

### Creating and Joining a Session

```typescript
// app/sessions/new/page.tsx — Server Component
export default async function NewSessionPage() {
  const { userId } = auth()
  if (!userId) redirect("/sign-in")
  return <CreateSessionForm />
}

// CreateSessionForm submits to POST /api/sessions
const response = await fetch("/api/sessions", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    name: "Sprint 42 War Room",
    durationMinutes: 120,
  }),
})
const { session } = await response.json()
router.push(`/sessions/${session.sessionId}`)
```

### Real-Time Session Room (client component)

```typescript
// app/sessions/[id]/SessionRoom.tsx
"use client"

export default function SessionRoom({ sessionId, initialState }: SessionRoomProps) {
  const [state, dispatch] = usePusherSession(sessionId, initialState)

  const handleStatusChange = async (goalId: string, status: GoalStatus) => {
    // Optimistic update
    dispatch({ type: "goal-updated", data: { goalId, status } })

    await fetch(`/api/goals/${goalId}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    })
    // Pusher will confirm the real update to all clients including this one
  }

  return (
    <div className="flex flex-col h-screen">
      <SessionTimer endsAt={state.session.endsAt} onExpire={() => router.push("/sessions")} />
      <MomentumScore score={state.momentumScore} trend="up" breakdown={state.breakdown} />
      <TeamBoard goals={state.goals} onStatusChange={handleStatusChange} />
      <BlockerWall
        blockers={state.blockers}
        goals={state.goals}
        currentUserId={currentUser.userId}
        onPost={postBlocker}
        onClaim={claimBlocker}
        onResolve={resolveBlocker}
      />
    </div>
  )
}
```

### DynamoDB Write — postBlocker API Route

```typescript
// app/api/blockers/route.ts
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb"
import { pusherServer } from "@/lib/pusher-server"
import { auth } from "@clerk/nextjs/server"

export async function POST(req: Request) {
  const { userId } = auth()
  if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 })

  const { goalId, sessionId, description } = await req.json()

  const blockerId = crypto.randomUUID()
  const now = new Date().toISOString()

  const blocker: Blocker = {
    PK: `SESSION#${sessionId}`,
    SK: `BLOCKER#${blockerId}`,
    blockerId,
    sessionId,
    goalId,
    postedBy: userId,
    postedByName: await getUserName(userId),
    description: description.trim(),
    status: "open",
    createdAt: now,
    GSI2PK: `SESSION#${sessionId}#open`,
    GSI2SK: `BLOCKER#${blockerId}`,
  }

  await docClient.send(new PutCommand({ TableName: "teampulse", Item: blocker }))

  await pusherServer.trigger(`session-${sessionId}`, "blocker-posted", { blocker })

  return Response.json({ blocker }, { status: 201 })
}
```

### usePusherSession Hook

```typescript
// lib/hooks/usePusherSession.ts
import { useEffect, useReducer } from "react"
import Pusher from "pusher-js"

function sessionReducer(state: SessionState, event: PusherEvent): SessionState {
  return applyPusherEvent(state, event)
}

export function usePusherSession(
  sessionId: string,
  initialState: SessionState
): [SessionState, (event: PusherEvent) => void] {
  const [state, dispatch] = useReducer(sessionReducer, initialState)

  useEffect(() => {
    const pusher = new Pusher(process.env.NEXT_PUBLIC_PUSHER_APP_KEY!, {
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
    })

    const channel = pusher.subscribe(`session-${sessionId}`)

    const events = ["goal-updated", "blocker-posted", "blocker-claimed", "blocker-resolved", "member-joined"]
    events.forEach((eventType) => {
      channel.bind(eventType, (data: unknown) => {
        dispatch({ type: eventType, data } as PusherEvent)
      })
    })

    return () => {
      events.forEach((e) => channel.unbind(e))
      pusher.unsubscribe(`session-${sessionId}`)
      pusher.disconnect()
    }
  }, [sessionId])

  return [state, dispatch]
}
```


---

## Correctness Properties

These properties express universal invariants that must hold at all times across the system.

1. **Session membership is idempotent**: For all sessions S and users U, calling `joinSession(S, U)` multiple times produces exactly one `SessionMember` record. `∀ S, U: |SessionMembers(S, U)| = 1`

2. **Blocker status is monotonically forward-only**: For all blockers B, the status transitions only in the direction `open → claimed → resolved`. `∀ B: status(B) ∈ {open, claimed, resolved}` and no transition reverses.

3. **Blocker claimer constraint**: For all blockers B in state `claimed` or `resolved`, `B.claimedBy ≠ B.postedBy`. No user can claim their own blocker.

4. **Momentum score is bounded**: For all sessions S with goals G and blockers BL, `0 ≤ computeMomentum(G, BL) ≤ 100`.

5. **Goal status consistency**: For all goals G with `G.status = "blocked"`, there exists at least one blocker B where `B.goalId = G.goalId` and `B.status ≠ "resolved"`. (The status `"blocked"` is meaningful only when an active blocker exists.)

6. **Message ordering**: For all goals G in session S, messages retrieved by `SK` prefix `MSG#` are in ascending chronological order. `∀ m1, m2 ∈ Messages(G): SK(m1) < SK(m2) ⟹ m1.createdAt < m2.createdAt`

7. **Session expiry is enforced**: No new goals, blockers, or messages can be written to a session where `session.endsAt < now()`. `∀ S where S.status = "ended": writes to S are rejected.`

8. **Pusher event consistency**: For all state mutations M applied to DynamoDB, a corresponding Pusher event E is published. A DynamoDB write without a Pusher publish is a partial failure and must be retried.

9. **Optimistic update idempotency**: Applying the same `PusherEvent` to state twice produces the same result as applying it once. `∀ state, event: applyPusherEvent(applyPusherEvent(state, event), event) = applyPusherEvent(state, event)`

10. **Momentum is team-level only**: The momentum score is computed exclusively from goal and blocker aggregates — never from per-user activity. No individual user can be identified as high or low performing from the score.

---

## Error Handling

### Error Scenario 1: Stale Pusher Event

**Condition**: A `goal-updated` event arrives referencing a `goalId` not present in local state (e.g., tab was backgrounded and missed a goal-creation event).  
**Response**: `applyPusherEvent` returns state unchanged (safe no-op).  
**Recovery**: On next user interaction or page focus, a full session snapshot is re-fetched from `GET /api/sessions/{id}`.

---

### Error Scenario 2: DynamoDB Conditional Update Conflict (Race Condition)

**Condition**: Two users simultaneously try to `claim` the same blocker. DynamoDB conditional expression `#status = "open"` fails for the second request.  
**Response**: API returns `409 Conflict` with message `"Blocker already claimed"`.  
**Recovery**: The losing client's optimistic state is rolled back. A Pusher `"blocker-claimed"` event from the winning client corrects all clients' state.

---

### Error Scenario 3: Pusher Publish Failure

**Condition**: DynamoDB write succeeds but Pusher `trigger()` throws (network error, rate limit).  
**Response**: API logs the error and returns `207 Multi-Status` with `{ databaseUpdated: true, realtimeDelivered: false }`.  
**Recovery**: On next state poll or user action, clients re-fetch the full session snapshot, which includes the committed DynamoDB state.

---

### Error Scenario 4: Session Expired Write Attempt

**Condition**: A user submits a blocker or message after `session.endsAt` has passed.  
**Response**: API route checks `session.endsAt` before any write. Returns `403 Forbidden` with `{ error: "Session has ended" }`.  
**Recovery**: Frontend `SessionTimer` `onExpire` callback navigates the user to the sessions list. The expired session is displayed in read-only mode.

---

### Error Scenario 5: Clerk Token Expiry

**Condition**: User's Clerk JWT expires mid-session.  
**Response**: API routes return `401 Unauthorized`. Clerk middleware automatically refreshes the token in the background on the frontend.  
**Recovery**: Clerk's `<ClerkProvider>` handles silent token refresh. Failed API calls are retried transparently by the frontend after token refresh.

---

## Testing Strategy

### Unit Testing Approach

Unit tests cover pure functions and reducers with no side effects. Priority targets:

- `applyPusherEvent` — all event type branches, unknown events, duplicate events
- `computeMomentum` — boundary values (0 goals, all done, all blocked, mixed)
- `validateBlockerTransition` — all valid and invalid transition combinations

Framework: **Vitest** (matches Next.js 15 ecosystem, fast ESM support)

---

### Property-Based Testing Approach

**Property Test Library**: `fast-check`

Key properties to generate:
- Momentum score is always in [0, 100] for any random combination of goal statuses and blocker statuses
- `applyPusherEvent` is idempotent for duplicate events
- Blocker status transitions are strictly forward-only across any random sequence of valid actions
- Message SK ordering is preserved for any random set of messages with distinct timestamps

```typescript
// Example property test
import fc from "fast-check"
import { computeMomentum } from "@/lib/momentum"

test("momentum is always 0–100", () => {
  fc.assert(
    fc.property(
      fc.array(fc.constantFrom("not_started", "in_progress", "blocked", "done")),
      fc.array(fc.constantFrom("open", "claimed", "resolved")),
      (goalStatuses, blockerStatuses) => {
        const goals = goalStatuses.map((s, i) => ({ goalId: `g${i}`, status: s }))
        const blockers = blockerStatuses.map((s, i) => ({ blockerId: `b${i}`, status: s }))
        const score = computeMomentum(goals as Goal[], blockers as Blocker[])
        return score >= 0 && score <= 100
      }
    )
  )
})
```

---

### Integration Testing Approach

Integration tests validate the full API route → DynamoDB → Pusher pipeline using a local DynamoDB instance (DynamoDB Local via Docker) and a mocked Pusher server.

Key flows to cover:
- Full session lifecycle: create → join → add goal → update status → post blocker → claim → resolve
- Race condition on blocker claim (concurrent requests)
- Session expiry enforcement
- Pusher event payload shape validation

---

## Performance Considerations

- **DynamoDB read latency**: Single-table design with co-located session data means the initial session load (`GetItem` + `Query`) completes in 1–2 DynamoDB round trips. Target: <50ms p99 in us-east-1.
- **Pusher delivery**: Pusher Channels delivers WebSocket messages in <100ms globally. No polling is used — all real-time updates are push-only.
- **Optimistic UI**: All user actions update local state immediately before the API round trip. The Pusher confirmation event is treated as a reconciliation signal, not the initial update trigger.
- **Message pagination**: Chat history is retrieved with a `Query` using `SK begins_with "MSG#"` with a `Limit` of 50 messages and `ScanIndexForward: false` (newest first). Older messages are loaded on scroll via `LastEvaluatedKey`.
- **Momentum score**: Computed client-side from in-memory state on every goal/blocker change. No separate API call needed.
- **Session list for a user**: GSI-1 (`USER#{userId}`) allows listing a user's sessions without a table scan.

---

## Security Considerations

- **Authentication**: All API routes call `auth()` from `@clerk/nextjs/server`. A missing or invalid JWT returns `401` before any DynamoDB access.
- **Authorization**: Session membership is checked on every write. A user who is not in `SessionMembers` for a given `sessionId` cannot write goals, blockers, or messages to that session.
- **Input validation**: All user-supplied strings (goal titles, blocker descriptions, messages) are trimmed and length-validated before DynamoDB writes. No raw user input is interpolated into DynamoDB key expressions.
- **DynamoDB conditional writes**: Blocker transitions use conditional expressions (`#status = :expected`) to prevent race conditions without requiring application-level locking.
- **Pusher channel authorization**: Private Pusher channels (`private-session-*`) require server-side authorization via `/api/pusher/auth`, which verifies Clerk JWT and session membership before signing the channel token.
- **Environment variables**: AWS credentials (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`), Pusher keys, and Clerk keys are all managed as Vercel environment variables — never committed to source.
- **Momentum privacy**: The momentum score aggregates team-level metrics only. No per-user activity data (e.g., "user X posted 3 blockers") is exposed in any API response or Pusher event.

---

## Dependencies

| Package | Version | Purpose |
|---|---|---|
| `next` | `^15.0.0` | App Router framework |
| `react` / `react-dom` | `^19.0.0` | UI rendering |
| `@clerk/nextjs` | `^6.0.0` | Authentication & session management |
| `@aws-sdk/client-dynamodb` | `^3.0.0` | DynamoDB client |
| `@aws-sdk/lib-dynamodb` | `^3.0.0` | DynamoDB Document client (marshalling) |
| `pusher` | `^5.0.0` | Pusher server SDK (API route side) |
| `pusher-js` | `^8.0.0` | Pusher browser SDK (client side) |
| `tailwindcss` | `^3.4.0` | Utility-first CSS |
| `@shadcn/ui` | latest | Component primitives |
| `vitest` | `^2.0.0` | Unit & property test runner |
| `fast-check` | `^3.0.0` | Property-based testing |
| `@testing-library/react` | `^16.0.0` | Component integration tests |
| `uuid` | `^10.0.0` | UUID generation for entity IDs |
| `zod` | `^3.0.0` | Runtime input validation in API routes |
