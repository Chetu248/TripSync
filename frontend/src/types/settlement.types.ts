export type SettlementStatus =
  | 'PENDING'
  | 'AWAITING_CONFIRMATION'
  | 'SETTLED'
  | 'DISPUTED'
  | 'CANCELLED';

export type PaymentMethod = 'UPI' | 'CASH' | 'BANK_TRANSFER' | 'OTHER';

export interface CreateSettlementRequest {
  payerId?: number;
  payeeId?: number;
  amount: number;
  paymentMethod?: PaymentMethod;
  note?: string;
  idempotencyKey?: string;
  recordedByReceiver?: boolean;
}

export interface SettlementEventResponse {
  id: number;
  actorId: number;
  actorName: string;
  action: string;
  previousStatus?: SettlementStatus | null;
  newStatus: SettlementStatus;
  note?: string | null;
  createdAt: string;
}

export interface SettlementResponse {
  id: number;
  tripId: number;
  payerId: number;
  payerName: string;
  payerAvatarUrl?: string | null;
  payeeId: number;
  payeeName: string;
  payeeAvatarUrl?: string | null;
  payeeUpiId?: string | null;
  amount: number;
  status: SettlementStatus;
  paymentMethod: PaymentMethod;
  note?: string | null;
  disputeReason?: string | null;
  initiatedById?: number | null;
  initiatedByName?: string | null;
  confirmedById?: number | null;
  confirmedByName?: string | null;
  createdAt: string;
  confirmedAt?: string | null;
  disputedAt?: string | null;
  cancelledAt?: string | null;
  events: SettlementEventResponse[];
}
