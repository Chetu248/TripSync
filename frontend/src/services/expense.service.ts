import { apiClient } from '@/lib/api-client';
import {
  BalanceSummaryResponse,
  CreateExpenseRequest,
  ExpenseResponse,
  MemberBalanceResponse,
} from '@/types/expense.types';

export const expenseService = {
  listExpenses: async (tripId: number): Promise<ExpenseResponse[]> => {
    const response = await apiClient.get<ExpenseResponse[]>(
      `/api/trips/${tripId}/expenses`
    );
    return response.data;
  },

  createExpense: async (tripId: number, payload: CreateExpenseRequest): Promise<ExpenseResponse> => {
    const response = await apiClient.post<ExpenseResponse>(
      `/api/trips/${tripId}/expenses`,
      payload
    );
    return response.data;
  },

  deleteExpense: async (tripId: number, expenseId: number): Promise<void> => {
    await apiClient.delete(`/api/trips/${tripId}/expenses/${expenseId}`);
  },

  getBalances: async (tripId: number): Promise<MemberBalanceResponse[]> => {
    const response = await apiClient.get<MemberBalanceResponse[]>(
      `/api/trips/${tripId}/balances`
    );
    return response.data;
  },

  getBalanceSummary: async (tripId: number): Promise<BalanceSummaryResponse> => {
    const response = await apiClient.get<BalanceSummaryResponse>(
      `/api/trips/${tripId}/balances/summary`
    );
    return response.data;
  },
};
