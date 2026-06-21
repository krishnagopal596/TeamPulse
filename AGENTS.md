# Repository Guidelines

## Project Structure & Module Organization

This repository currently contains planning and specification material rather than the application scaffold. Key files:

- `IDEA.md`: product summary, v1 scope, architecture, tech stack, build plan, and submission checklist.
- `hackathon-assistant.md`: local assistant prompt with hackathon constraints, stack guidance, and deliverable requirements.

When implementation begins, align structure with the documented stack:

- `app/`: Next.js App Router pages, layouts, API routes, and server actions.
- `components/`: shared React UI, preferably shadcn/ui-compatible.
- `lib/`: reusable clients and helpers such as DynamoDB, Pusher, validation, and auth utilities.
- `tests/` or colocated `*.test.ts(x)`: automated tests.
- `public/`: static images and demo assets.

## Build, Test, and Development Commands

No package scripts exist yet. After scaffolding the Next.js app, document commands in `package.json` and update this guide. Expected commands:

- `npm run dev`: start the local Next.js development server.
- `npm run build`: create a production build.
- `npm run lint`: run framework linting and style checks.
- `npm test`: run the automated test suite once tests are added.

## Coding Style & Naming Conventions

Use TypeScript for application code. Prefer Next.js App Router patterns, Server Components by default, and `"use client"` only for interactive UI. Use Tailwind CSS utilities and shadcn/ui before custom CSS.

Use 2-space indentation for TypeScript, React, JSON, and Markdown. Name React components in `PascalCase`, hooks as `useThing`, route folders in lowercase kebab-case, and helpers in `camelCase`. Keep environment-specific values in `.env.local`; never commit secrets.

## Testing Guidelines

Testing tools have not been selected yet. For the planned Next.js stack, prefer focused unit tests for `lib/` helpers and component tests for session creation, blocker updates, goal status changes, and chat submission. Name tests `*.test.ts` or `*.test.tsx`, colocated with code or under `tests/`.

## Commit & Pull Request Guidelines

Current history uses short, imperative summaries such as `Initial commit: project spec and design doc for TeamPulse`. Continue with concise, present-tense messages, optionally scoped: `Add DynamoDB session repository`.

Pull requests should include a short description, linked issue or task, test results, and screenshots or recordings for UI changes. For hackathon deliverables, update `IDEA.md` when scope, architecture, or submission status changes.

## Security & Configuration Tips

Use AWS SDK v3 clients with credentials supplied through environment variables or deployment secrets. Do not hard-code AWS account IDs, access keys, Clerk secrets, Pusher credentials, or Vercel tokens. Include `.env.local.example` once implementation begins.
