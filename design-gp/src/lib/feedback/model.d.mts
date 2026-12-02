export type Verdict = "agreed" | "change" | "question";
export type Status = "open" | "addressed" | "declined";
export type Kind = "shot" | "item" | "live" | "panel" | "sec" | "page";

export type Anchor = { sec: string; secTitle: string; secIndex: number; kind: Kind; key: string; label: string; x: number; y: number };
export type Context = { label: string; state?: Record<string, unknown>; text?: string };
export type Resolution = { by: string; at: string; note: string; ref: string };
export type Comment = {
  id: string; parent: string | null; author: string; body: string; verdict: Verdict | null;
  anchor: Anchor | null; quote: string; context: Context | null; build: string;
  createdAt: string; editedAt?: string; status: Status; resolution: Resolution | null;
};
export type Doc = { v: 1; lab: string; comments: Comment[] };
export type Driver = { read(): Promise<{ doc: Doc; etag: string | null }>; write(doc: Doc, etag: string | null): Promise<boolean> };

export const LIMITS: { body: number; quote: number; author: number; text: number; stateBytes: number; label: number; comments: number };
export const VERDICTS: Verdict[];
export const STATUSES: Status[];
export const KINDS: Kind[];
export class FeedbackError extends Error { status: number; constructor(status: number, message: string); }
export function emptyDoc(lab: string): Doc;
export function validLab(slug: unknown, labs: string[]): slug is string;
export function addComment(doc: Doc, input: unknown, meta: { id: string; now: string; build: string }): { doc: Doc; comment: Comment };
export function patchComment(doc: Doc, id: string, patch: unknown, meta: { now: string }): { doc: Doc; comment: Comment };
export function removeComment(doc: Doc, id: string): { doc: Doc };
export function update<T extends { doc: Doc }>(driver: Driver, fn: (doc: Doc) => T, tries?: number): Promise<T>;
