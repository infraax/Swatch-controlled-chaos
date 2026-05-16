export type Source = "poster" | "screen" | "paper";

export type Priority = 1 | 2 | 3;

export const PRIORITY: Record<Source, Priority> = {
  poster: 1,
  screen: 2,
  paper: 3,
};

export type TicketStatus =
  | "waiting"
  | "called"
  | "picked_up"
  | "released"
  | "abandoned";

export type Ticket = {
  id: string;
  storeId: string;
  source: Source;
  priority: Priority;
  claimedAt: number;
  identityType: "phone";
  identityId: string;
  identityDisplay: string;
  status: TicketStatus;
  calledAt?: number;
  pickedUpAt?: number;
};

export type Claim = {
  id: string;
  storeId: string;
  source: Source;
  scanRef: string;
  createdAt: number;
  otp: string;
  phone?: string;
  consumed: boolean;
};

export type ScreenToken = {
  storeId: string;
  nonce: string;
  issuedAt: number;
  expiresAt: number;
};

export type ConsumedToken = {
  storeId: string;
  source: Source;
  ref: string;
  consumedAt: number;
  ticketId?: string;
};

export type QueueSnapshot = {
  storeId: string;
  total: number;
  waiting: number;
  called?: { ticketId: string; position: number };
  nowServingPosition?: number;
  positions: Array<{
    ticketId: string;
    position: number;
    source: Source;
    status: TicketStatus;
    identityDisplay: string;
  }>;
};
