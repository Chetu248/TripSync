import { apiClient } from '@/lib/api-client';
import { CreateSettlementRequest, SettlementResponse } from '@/types/settlement.types';

export const settlementService = {
  listSettlements: async (tripId: number): Promise<SettlementResponse[]> => {
    const response = await apiClient.get<SettlementResponse[]>(
      `/api/trips/${tripId}/settlements`
    );
    return response.data;
  },

  createSettlement: async (
    tripId: number,
    payload: CreateSettlementRequest
  ): Promise<SettlementResponse> => {
    const response = await apiClient.post<SettlementResponse>(
      `/api/trips/${tripId}/settlements`,
      payload
    );
    return response.data;
  },

  confirmSettlement: async (
    tripId: number,
    settlementId: number,
    note?: string
  ): Promise<SettlementResponse> => {
    const response = await apiClient.post<SettlementResponse>(
      `/api/trips/${tripId}/settlements/${settlementId}/confirm`,
      note ? { note } : {}
    );
    return response.data;
  },

  disputeSettlement: async (
    tripId: number,
    settlementId: number,
    note?: string
  ): Promise<SettlementResponse> => {
    const response = await apiClient.post<SettlementResponse>(
      `/api/trips/${tripId}/settlements/${settlementId}/dispute`,
      note ? { note } : {}
    );
    return response.data;
  },

  cancelSettlement: async (
    tripId: number,
    settlementId: number,
    note?: string
  ): Promise<SettlementResponse> => {
    const response = await apiClient.post<SettlementResponse>(
      `/api/trips/${tripId}/settlements/${settlementId}/cancel`,
      note ? { note } : {}
    );
    return response.data;
  },
};
