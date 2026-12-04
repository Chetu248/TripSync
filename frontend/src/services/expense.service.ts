import { apiClient } from '@/lib/api-client';
import { CreateExpenseRequest, MemberBalanceResponse } from '@/types/expense.types';

export const expenseService = {
  createExpense: async (tripId: number, payload: CreateExpenseRequest): Promise<void> => {
    await apiClient.post(`/api/trips/${tripId}/expenses`, payload);
  },

  getBalances: async (tripId: number): Promise<MemberBalanceResponse[]> => {
    const response = await apiClient.get<MemberBalanceResponse[]>(
      `/api/trips/${tripId}/balances`
    );
    return response.data;
  },
};
