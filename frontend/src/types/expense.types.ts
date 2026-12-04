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

export interface MemberBalanceResponse {
  userId: number;
  fullName: string;
  totalPaid: number;
  totalShare: number;
  settlementsSent: number;
  settlementsReceived: number;
  netBalance: number;
}
