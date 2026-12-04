import { apiClient } from '@/lib/api-client';
import { CreateSettlementRequest } from '@/types/settlement.types';

export const settlementService = {
  createSettlement: async (
    tripId: number,
    payload: CreateSettlementRequest
  ): Promise<void> => {
    // Note: Due to class @RequestMapping("/api/trips/{tripId}/settlements")
    // and method @PostMapping("/settlements"), the exact backend endpoint path is:
    await apiClient.post(`/api/trips/${tripId}/settlements/settlements`, payload);
  },
};
