import { nanoid } from "nanoid";
import { EventEmitter } from "node:events";
import {
  type Claim,
  type ConsumedToken,
  PRIORITY,
  type QueueSnapshot,
  type ScreenToken,
  type Source,
  type Ticket,
} from "./types";

type Store = {
  tickets: Map<string, Ticket>;
  claims: Map<string, Claim>;
  consumed: Map<string, ConsumedToken>;
  screenTokens: Map<string, ScreenToken>;
  emitter: EventEmitter;
};

const SCREEN_TTL_MS = 12_000;
const CLAIM_TTL_MS = 10 * 60_000;

const g = globalThis as unknown as { __swatchStore?: Store };

function getStore(): Store {
  if (!g.__swatchStore) {
    const emitter = new EventEmitter();
    emitter.setMaxListeners(0);
    g.__swatchStore = {
      tickets: new Map(),
      claims: new Map(),
      consumed: new Map(),
      screenTokens: new Map(),
      emitter,
    };
  }
  return g.__swatchStore;
}

const consumedKey = (storeId: string, source: Source, ref: string) =>
  `${storeId}|${source}|${ref}`;

export function broadcast(storeId: string) {
  const store = getStore();
  store.emitter.emit(`store:${storeId}`, snapshot(storeId));
}

export function subscribe(
  storeId: string,
  listener: (snap: QueueSnapshot) => void,
) {
  const store = getStore();
  store.emitter.on(`store:${storeId}`, listener);
  return () => store.emitter.off(`store:${storeId}`, listener);
}

export function snapshot(storeId: string): QueueSnapshot {
  const store = getStore();
  const all = [...store.tickets.values()]
    .filter((t) => t.storeId === storeId)
    .filter((t) => t.status === "waiting" || t.status === "called")
    .sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority;
      return a.claimedAt - b.claimedAt;
    });
  const positions = all.map((t, i) => ({
    ticketId: t.id,
    position: i + 1,
    source: t.source,
    status: t.status,
    identityDisplay: t.identityDisplay,
  }));
  const calledEntry = positions.find((p) => p.status === "called");
  return {
    storeId,
    total: all.length,
    waiting: all.filter((t) => t.status === "waiting").length,
    called: calledEntry
      ? { ticketId: calledEntry.ticketId, position: calledEntry.position }
      : undefined,
    nowServingPosition: calledEntry?.position,
    positions,
  };
}

export function ticketPosition(ticketId: string): {
  storeId: string;
  position: number;
  total: number;
  status: Ticket["status"];
} | null {
  const store = getStore();
  const t = store.tickets.get(ticketId);
  if (!t) return null;
  const snap = snapshot(t.storeId);
  const found = snap.positions.find((p) => p.ticketId === ticketId);
  return {
    storeId: t.storeId,
    position: found?.position ?? 0,
    total: snap.total,
    status: t.status,
  };
}

export function getTicket(ticketId: string): Ticket | undefined {
  return getStore().tickets.get(ticketId);
}

export function isConsumed(
  storeId: string,
  source: Source,
  ref: string,
): ConsumedToken | undefined {
  return getStore().consumed.get(consumedKey(storeId, source, ref));
}

export function tryConsume(
  storeId: string,
  source: Source,
  ref: string,
): boolean {
  const store = getStore();
  const k = consumedKey(storeId, source, ref);
  if (store.consumed.has(k)) return false;
  store.consumed.set(k, {
    storeId,
    source,
    ref,
    consumedAt: Date.now(),
  });
  return true;
}

export function createClaim(
  storeId: string,
  source: Source,
  scanRef: string,
): Claim {
  const store = getStore();
  const claim: Claim = {
    id: nanoid(12),
    storeId,
    source,
    scanRef,
    createdAt: Date.now(),
    otp: String(Math.floor(100000 + Math.random() * 900000)),
    consumed: false,
  };
  store.claims.set(claim.id, claim);
  pruneClaims();
  return claim;
}

export function getClaim(claimId: string): Claim | undefined {
  return getStore().claims.get(claimId);
}

export function attachClaimPhone(claimId: string, phone: string) {
  const c = getStore().claims.get(claimId);
  if (c) c.phone = phone;
}

export function verifyClaimOtp(
  claimId: string,
  code: string,
): { ok: true; claim: Claim } | { ok: false; reason: string } {
  const c = getStore().claims.get(claimId);
  if (!c) return { ok: false, reason: "claim_not_found" };
  if (c.consumed) return { ok: false, reason: "already_used" };
  if (Date.now() - c.createdAt > CLAIM_TTL_MS)
    return { ok: false, reason: "expired" };
  if (c.otp !== code) return { ok: false, reason: "bad_code" };
  if (!c.phone) return { ok: false, reason: "no_phone" };
  return { ok: true, claim: c };
}

function identityHash(phone: string): string {
  return Buffer.from(`v1:${phone}`).toString("base64url").slice(0, 16);
}

function maskPhone(phone: string): string {
  const tail = phone.slice(-3);
  return `••• ${tail}`;
}

export function existingTicketForPhone(
  storeId: string,
  phone: string,
): Ticket | undefined {
  const store = getStore();
  const id = identityHash(phone);
  return [...store.tickets.values()].find(
    (t) =>
      t.storeId === storeId &&
      t.identityId === id &&
      (t.status === "waiting" || t.status === "called"),
  );
}

export function createTicket(args: {
  storeId: string;
  source: Source;
  phone: string;
}): Ticket {
  const store = getStore();
  const id = nanoid(12);
  const t: Ticket = {
    id,
    storeId: args.storeId,
    source: args.source,
    priority: PRIORITY[args.source],
    claimedAt: Date.now(),
    identityType: "phone",
    identityId: identityHash(args.phone),
    identityDisplay: maskPhone(args.phone),
    status: "waiting",
  };
  store.tickets.set(id, t);
  broadcast(args.storeId);
  return t;
}

export function consumeClaim(claimId: string) {
  const c = getStore().claims.get(claimId);
  if (c) c.consumed = true;
}

export function getOrRotateScreenToken(storeId: string): ScreenToken {
  const store = getStore();
  const now = Date.now();
  const current = [...store.screenTokens.values()]
    .filter((t) => t.storeId === storeId && t.expiresAt > now)
    .sort((a, b) => b.issuedAt - a.issuedAt)[0];
  if (current) return current;
  return rotateScreenToken(storeId);
}

export function rotateScreenToken(storeId: string): ScreenToken {
  const store = getStore();
  const now = Date.now();
  for (const [k, t] of store.screenTokens) {
    if (t.storeId === storeId) store.screenTokens.delete(k);
  }
  const nonce = nanoid(20);
  const token: ScreenToken = {
    storeId,
    nonce,
    issuedAt: now,
    expiresAt: now + SCREEN_TTL_MS,
  };
  store.screenTokens.set(nonce, token);
  return token;
}

export function validateScreenToken(
  storeId: string,
  nonce: string,
): boolean {
  const store = getStore();
  const t = store.screenTokens.get(nonce);
  if (!t) return false;
  if (t.storeId !== storeId) return false;
  if (t.expiresAt < Date.now()) return false;
  return true;
}

export function callNext(storeId: string): Ticket | null {
  const snap = snapshot(storeId);
  const next = snap.positions.find((p) => p.status === "waiting");
  if (!next) return null;
  const store = getStore();
  const t = store.tickets.get(next.ticketId);
  if (!t) return null;
  for (const other of store.tickets.values()) {
    if (other.storeId === storeId && other.status === "called") {
      other.status = "picked_up";
      other.pickedUpAt = Date.now();
    }
  }
  t.status = "called";
  t.calledAt = Date.now();
  broadcast(storeId);
  return t;
}

export function releaseTicket(ticketId: string): Ticket | null {
  const store = getStore();
  const t = store.tickets.get(ticketId);
  if (!t) return null;
  t.status = "released";
  broadcast(t.storeId);
  return t;
}

export function issuePaperTicket(storeId: string): Ticket {
  const ref = `paper:${nanoid(8)}`;
  tryConsume(storeId, "paper", ref);
  const phone = `paper-${nanoid(6)}`;
  return createTicket({ storeId, source: "paper", phone });
}

function pruneClaims() {
  const store = getStore();
  const now = Date.now();
  for (const [id, c] of store.claims) {
    if (c.consumed || now - c.createdAt > CLAIM_TTL_MS) {
      store.claims.delete(id);
    }
  }
}

export function getRecentClaimsForDemo(): Claim[] {
  return [...getStore().claims.values()]
    .filter((c) => !c.consumed)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 8);
}
