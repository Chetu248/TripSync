export interface CreateSettlementRequest {
  payeeId: number;
  amount: number;
  note?: string;
}
