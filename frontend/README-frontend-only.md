# ISO Audit Assistant frontend — targeted issue fixes

## What is implemented
- Upload creates an audit, attaches selected file metadata to it, and opens `/audits/:auditId`.
- Audit scope includes selected standard editions, sites, processes and audit period.
- Audit detail page shows scope, attached documents, assessments, findings and report link.
- Findings are real user-entered records only; no seeded F-001 or invented evidence citations.
- Accept/reject decisions persist with reviewer, timestamp and comment.
- Assessments are audit + edition + clause scoped and can include document/page/quote evidence and applicability reason.
- Standards are selected from the Standards Library; only imported editions are selectable in audit creation and controls.
- ISO/IEC 42001 and ISO 9001:2015 / 2026 are in the library catalogue. Transition audit type is available and requires both ISO 9001:2015 and ISO 9001:2026 to be imported and selected.
- Documents delete/write controls and Controls writes are permission-gated in the UI.
- Organisation settings persist locally; confidence threshold filters the findings view; scope records and grade labels are configurable.
- Assistant is renamed General assistant and no longer displays fabricated citations or fake audit context. Evidence retrieval is not connected.
- Remediation actions link to nonconformities and require owner, due date, root cause and verification step.
- Reports export audit register and findings CSV. Activity log records finding review decisions.
- `workspaceStore.ts` is the single business-workspace data-access module for audits, evidence metadata, assessments, findings, reviews, corrective actions, organisation settings, scopes, policies, standards and activity. `standardsStore.ts` is a UI compatibility facade; it does not access storage directly. Authentication/session and appearance preferences remain separate browser-only adapters.
- Removed mockData.ts and duplicate axios client. The remaining `src/api/client.ts` is the sole axios client.

## Frontend-only limitations
This project has no backend. Selected files are metadata records only; file bytes are not uploaded, ZIPs are not extracted, and parsing, indexing, AI retrieval, audit execution and formal report conclusions are not implemented. The standards library's local import records do not verify an ISO document's authenticity or create a searchable clause database.

The existing AuthProvider is a browser-only prototype and stores credentials in localStorage. Do not deploy it for real users. UI permission checks are not a security boundary; the backend must enforce authorization. Browser-local activity history is not tamper-proof.

## Run
`npm install` then `npm run dev`. Copy `.env.example` to `.env` and set `VITE_OLLAMA_URL` only if you intend to use local Ollama.
