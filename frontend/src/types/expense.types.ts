export type ExpenseCategory =
  | 'ACCOMMODATION'
  | 'TRANSPORT'
  | 'FOOD'
  | 'ACTIVITIES'
  | 'SHOPPING'
  | 'OTHER';

export interface ExpenseSplitRequest {
  userId: number;
  shareAmount: number;
}

export interface CreateExpenseRequest {
  title: string;
  description?: string;
  category: ExpenseCategory;
  amount: number;
  expenseDate: string; // 'YYYY-MM-DD'
  splits: ExpenseSplitRequest[];
}

export interface ExpenseSplitDetail {
  userId: number;
  userName: string;
  shareAmount: number;
}

export interface ExpenseResponse {
  id: number;
  tripId: number;
  paidById: number;
  paidByName: string;
  paidByAvatarUrl?: string | null;
  title: string;
  description?: string | null;
  category: ExpenseCategory;
  amount: number;
  expenseDate: string;
  createdAt: string;
  splits: ExpenseSplitDetail[];
}

export interface MemberBalanceResponse {
  userId: number;
  fullName: string;
  avatarUrl?: string | null;
  upiId?: string | null;
  totalPaid: number;
  totalShare: number;
  settlementsSent: number;
  settlementsReceived: number;
  netBalance: number;
}

export interface SuggestedTransferResponse {
  fromUserId: number;
  fromUserName: string;
  fromAvatarUrl?: string | null;
  toUserId: number;
  toUserName: string;
  toAvatarUrl?: string | null;
  toUpiId?: string | null;
  amount: number;
}

export interface BalanceSummaryResponse {
  currency: string;
  totalTripSpend: number;
  members: MemberBalanceResponse[];
  suggestedTransfers: SuggestedTransferResponse[];
}
