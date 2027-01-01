import { apiClient } from '@/lib/api-client';
import {
  InvitationPreviewResponse,
  InvitationResponse,
  InviteMemberRequest,
} from '@/types/invitation.types';

export const invitationService = {
  listInvitations: async (tripId: number): Promise<InvitationResponse[]> => {
    const response = await apiClient.get<InvitationResponse[]>(
      `/api/trips/${tripId}/invitations`
    );
    return response.data;
  },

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

  resendInvitation: async (
    tripId: number,
    invitationId: number
  ): Promise<InvitationResponse> => {
    const response = await apiClient.post<InvitationResponse>(
      `/api/trips/${tripId}/invitations/${invitationId}/resend`
    );
    return response.data;
  },

  revokeInvitation: async (
    tripId: number,
    invitationId: number
  ): Promise<InvitationResponse> => {
    const response = await apiClient.delete<InvitationResponse>(
      `/api/trips/${tripId}/invitations/${invitationId}`
    );
    return response.data;
  },

  previewInvitation: async (token: string): Promise<InvitationPreviewResponse> => {
    const response = await apiClient.get<InvitationPreviewResponse>(
      `/api/invitations/preview`,
      { params: { token } }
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
