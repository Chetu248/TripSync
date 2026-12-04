import { apiClient } from '@/lib/api-client';
import { InvitationResponse, InviteMemberRequest } from '@/types/invitation.types';

export const invitationService = {
  inviteMember: async (
    tripId: number,
    payload: InviteMemberRequest
  ): Promise<InvitationResponse> => {
    const response = await apiClient.post<InvitationResponse>(
      `/api/trips/${tripId}/invitations`,
      payload
    );
    return response.data;
  },

  acceptInvitation: async (
    tripId: number,
    token: string
  ): Promise<InvitationResponse> => {
    const response = await apiClient.post<InvitationResponse>(
      `/api/trips/${tripId}/invitations/accept`,
      null,
      {
        params: { token },
      }
    );
    return response.data;
  },

  rejectInvitation: async (
    tripId: number,
    token: string
  ): Promise<InvitationResponse> => {
    const response = await apiClient.post<InvitationResponse>(
      `/api/trips/${tripId}/invitations/reject`,
      null,
      {
        params: { token },
      }
    );
    return response.data;
  },
};
