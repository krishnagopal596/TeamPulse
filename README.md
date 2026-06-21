# TeamPulse

TeamPulse is a hackathon-focused team war room app. The current repository runs a Next.js mock that shows the v1 product architecture, room surface, goal cards, blocker states, and planned runtime flow before the backend integrations are connected.

## Current State

As of now, this app is a frontend architecture/mock screen only.

Implemented:

- Next.js 15 App Router scaffold.
- React 19 and TypeScript setup.
- Tailwind CSS global styling.
- Static home page at `/`.
- Mock TeamPulse session room UI.
- Architecture and write-flow sections.
- Package scripts for dev, build, start, and lint.

Not implemented yet:

- Clerk authentication.
- API routes or server actions.
- DynamoDB repositories or table access.
- Pusher realtime events.
- Session creation, joining, goal updates, blocker updates, or chat submission.
- Automated tests.
- Production deployment configuration.

## Prerequisites

Install these before running the app:

- Node.js 20 or newer.
- npm 10 or newer.
- Git.

Check your local versions:

```bash
node --version
npm --version
git --version
```

## First-Time Setup

From the repository root:

```bash
npm install
```

The repo currently includes `package-lock.json`, so use `npm install` or `npm ci`. Prefer `npm ci` in CI or when you want a clean lockfile-exact install:

```bash
npm ci
```

## Environment Variables

Copy the example file before adding real secrets:

```bash
cp .env.local.example .env.local
```

On Windows PowerShell:

```powershell
Copy-Item .env.local.example .env.local
```

Current `.env.local.example` keys:

```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=

AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
DYNAMODB_TABLE_NAME=teampulse

PUSHER_APP_ID=
NEXT_PUBLIC_PUSHER_APP_KEY=
PUSHER_SECRET=
NEXT_PUBLIC_PUSHER_CLUSTER=
```

For the app as it runs today, these values can stay blank because the current page does not call Clerk, AWS, DynamoDB, or Pusher.

Before backend work is wired in, do not run real end-to-end flows expecting these services to work. Add valid values only when the matching code is implemented.

Never commit `.env.local` or real credentials.

## Run Locally

Start the development server:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

If port `3000` is already in use, Next.js may ask to use another port. Use the URL printed in the terminal, commonly:

```text
http://localhost:3001
```

## Validate Before Running or Demoing

Run lint:

```bash
npm run lint
```

Run a production build:

```bash
npm run build
```

Run the built app:

```bash
npm run start
```

Then open:

```text
http://localhost:3000
```

Important: `npm run start` only works after `npm run build`.

## What To Check In The Browser

After opening the app, verify:

- The TeamPulse page loads without a console/runtime error.
- The first viewport shows the TeamPulse brand and mock session room.
- The mock room includes the timer, momentum score, member avatars, and goal cards.
- The architecture section shows Browser, Vercel, AWS, and Realtime layers.
- The runtime contract section shows the API route to DynamoDB to Pusher to client update flow.
- Responsive layout works at desktop and mobile widths.

## Current App Routes

Available now:

- `/`: static TeamPulse architecture/mock page.

No API routes exist yet.

## Project Structure

```text
app/
  globals.css      Global Tailwind and custom CSS
  layout.tsx       Root layout and metadata
  page.tsx         Current static TeamPulse mock page

.env.local.example Example environment variables
package.json       npm scripts and dependencies
tailwind.config.ts Tailwind content configuration
tsconfig.json      TypeScript configuration
next.config.ts     Next.js configuration
IDEA.md            Product and architecture plan
AGENTS.md          Repository working guidelines
```

## Useful Commands

```bash
npm install       # Install dependencies
npm ci            # Clean lockfile-exact install
npm run dev       # Start local development server
npm run lint      # Run ESLint
npm run build     # Create production build
npm run start     # Start production server after build
```

## Expected Limitations Right Now

The current UI is not connected to persistent state. Goal cards, blockers, timer, members, architecture layers, and flow data are hard-coded in `app/page.tsx`.

Because there is no backend yet:

- Creating a session is not available.
- Joining a room is not available.
- Updating goals is not available.
- Posting or resolving blockers is not available.
- Sending chat messages is not available.
- Realtime updates are not available.
- Authentication is not enforced.

## Before Adding Backend Integrations

Do these before wiring real services:

- Add `.env.local` with valid local development values.
- Confirm Clerk application keys and allowed redirect URLs.
- Confirm AWS credentials are scoped for development only.
- Confirm the DynamoDB table name and region.
- Decide whether DynamoDB tables are created manually, through AWS CDK, Terraform, or a script.
- Confirm Pusher app id, key, secret, and cluster.
- Add API routes or server actions for the flows described in `IDEA.md`.
- Add validation with `zod` before accepting user input.
- Add tests around `lib/` helpers and critical route handlers.

## Troubleshooting

If dependencies fail to install, delete `node_modules` and reinstall:

```bash
npm ci
```

If `npm run start` fails, build first:

```bash
npm run build
npm run start
```

If the page styles look broken, confirm Tailwind is loaded through `app/globals.css` and that `app/layout.tsx` imports it.

If environment-backed features do not work, confirm whether the code exists yet. At the current stage, environment variables are documented but not used by the running page.

## Deployment Notes

The likely deployment target is Vercel, but deployment is not configured yet.

Before deploying:

- Run `npm run lint`.
- Run `npm run build`.
- Add all required environment variables in Vercel.
- Do not expose server-only secrets with a `NEXT_PUBLIC_` prefix.
- Confirm any future API routes work in the Vercel runtime.

## Source Of Truth

Use these files together:

- `README.md`: how to install, run, validate, and understand the current app.
- `IDEA.md`: product scope, architecture, and hackathon plan.
- `AGENTS.md`: repository conventions and coding guidelines.
