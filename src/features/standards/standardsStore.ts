import { useSyncExternalStore } from 'react';

// Local standards library (browser storage). When the backend exists, replace the
// functions below with API calls (GET /standards, POST /standards/import) and keep the same shapes.

export type EditionStatus = 'current' | 'draft' | 'withdrawn';

export interface StandardEdition {
  id: string;
  label: string;
  status: EditionStatus;
  kb: 'ready' | 'not_imported';
  fileName: string;
  fileSize: number;
  importedAt: string;
}

export interface StandardEntry {
  code: string;
  name: string;
  editions: StandardEdition[];
}

export interface ImportInput {
  code: string;
  name: string;
  label: string;
  status: EditionStatus;
  fileName: string;
  fileSize: number;
}

const KEY = 'iso_audit_standards_v1';

function read(): StandardEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as StandardEntry[]) : [];
  } catch {
    return [];
  }
}

let state: StandardEntry[] = read();
const listeners = new Set<() => void>();

function commit(next: StandardEntry[]) {
  state = next;
  localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Keep several open tabs in step.
window.addEventListener('storage', (e) => {
  if (e.key === KEY) {
    state = read();
    listeners.forEach((l) => l());
  }
});

export function useStandardsLibrary(): StandardEntry[] {
  return useSyncExternalStore(subscribe, () => state);
}

export function importStandard(input: ImportInput): { ok: true } | { ok: false; error: string } {
  const code = input.code.trim();
  const name = input.name.trim();
  const label = input.label.trim();
  if (!code || !name || !label) return { ok: false, error: 'Standard code, name and edition are required.' };

  const existing = state.find((s) => s.code.toLowerCase() === code.toLowerCase());
  if (existing?.editions.some((e) => e.label.toLowerCase() === label.toLowerCase())) {
    return { ok: false, error: `${code} edition ${label} is already imported.` };
  }

  const edition: StandardEdition = {
    id: `${code}-${label}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    label,
    status: input.status,
    kb: 'ready',
    fileName: input.fileName,
    fileSize: input.fileSize,
    importedAt: new Date().toISOString().slice(0, 10),
  };

  commit(
    existing
      ? state.map((s) => (s === existing ? { ...s, editions: [...s.editions, edition] } : s))
      : [...state, { code, name, editions: [edition] }]
  );
  return { ok: true };
}

export function removeEdition(code: string, editionId: string): void {
  commit(
    state
      .map((s) => (s.code === code ? { ...s, editions: s.editions.filter((e) => e.id !== editionId) } : s))
      .filter((s) => s.editions.length > 0)
  );
}