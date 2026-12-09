# ISO Audit Assistant — Frontend

A React + TypeScript + Vite frontend starter built around the team's **ISO Audit Assistant Frontend Integration Guide**.

## Important scope and assumptions

- The guide specifies **invitation-only accounts**. There is no public signup page.
- The local demo sign-in lets you select Admin or Viewer so you can inspect permission-aware navigation. It is not production authentication.
- The UI currently uses clearly illustrative local mock data. It does not upload files, call an AI model, generate real reports, or persist review decisions on a server.
- Production sign-in is intended to use Keycloak Authorization Code + PKCE. Keep access tokens in memory; do not store them in localStorage.
- The backend OpenAPI document (`docs/openapi.json`) is the source of truth. Generate API types/client from it when the backend contract is available.
- API base path defaults to `/api/v1`; Vite proxies `/api` to `http://localhost:8000`.
- No external font/CDN dependency is used.

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp` if preferred.

Open the URL printed by Vite. Choose **Administrator** or **Viewer** on the local demo sign-in screen.

## Build and type-check

```bash
npm run typecheck
npm run build
```

## Main routes

| Route | Screen | Permission |
|---|---|---|
| `/login` | Local demo sign-in | Public |
| `/dashboard` | Audit overview | `findings:read` |
| `/upload` | Upload & audit | `documents:write` |
| `/documents` | Document repository | `documents:read` |
| `/gaps` | Gap report and review | `findings:read`; review actions need `findings:review` |
| `/edits` | Proposed edits and diff | Read; accept needs `edits:accept` |
| `/assistant` | Audit assistant | `chat:use` |
| `/remediation` | Remediation board | `findings:read`; moving needs review/write permission in production |
| `/reports` | Reports and exports | `reports:export` |
| `/organisation` | Profile, policies and rules | `settings:write` for editing |
| `/users` | Invitations and user management | `users:manage` |
| `/standards` | Standards library | Admin / standards permission |
| `/system` | System health | Admin |

## Project structure

```text
src/
  api/          HTTP client and local fixtures
  auth/         session context and permission constants
  app/          routes and permission-aware application shell
  components/   reusable UI primitives
  features/     one folder per product module
  lib/          formatting and error helpers (extend here)
  styles/       global design system
```

## Backend integration checklist

1. Obtain the checked-in `docs/openapi.json` and generate TypeScript API types/client (do not hand-maintain generated types).
2. Implement Keycloak PKCE sign-in, token refresh-once for 401, in-memory token storage, and `GET /me`.
3. Replace local fixtures with typed API queries and mutations.
4. Implement presigned upload (`POST /uploads`, browser PUT to returned URL, `POST /uploads/{id}/complete`) and fetch-based SSE for `/audits/{id}/events` with bearer token and `Last-Event-ID` replay.
5. Implement review comments, proposed-edit conflict handling and version creation. Accepting an edit must create a new document version, never overwrite the source.
6. Implement remediation rollback on 409/422; a task cannot be closed until its finding is accepted and fix evidence exists.
7. Implement streamed chat tokens/citations and report polling every two seconds. Fetch a fresh short-lived report URL on each download.
8. Test every screen with Admin and Viewer. Server permissions remain authoritative; UI permission checks are not a security boundary.

## Design and security rules

- ISO edition is visible wherever a score, finding or edit is shown.
- AI findings and proposed edits remain labelled as drafts until a human accepts them.
- Render document/evidence/model text as plain text; never use `dangerouslySetInnerHTML`.
- Do not log tokens, document text or evidence.
- Handle 403 without retry; handle 409/422 with a clear reason and rollback; show a not-found state for 404.
- Keep all production assets and services on the internal network.
