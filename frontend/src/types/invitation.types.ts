import { TripMemberRole } from './trip.types';

export type InvitationStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'EXPIRED'
  | 'CANCELLED';

export interface InviteMemberRequest {
  email: string;
  role: TripMemberRole;
}

export interface InvitationResponse {
  invitationId: number;
  tripId: number;
  inviteeEmail: string;
  proposedRole: TripMemberRole;
  status: InvitationStatus;
  expiresAt: string;
}
