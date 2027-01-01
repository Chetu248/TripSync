import { TripMemberRole } from './trip.types';

export type InvitationStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'EXPIRED'
  | 'CANCELLED';

export type EmailDeliveryStatus = 'SENT' | 'FAILED' | 'NOT_CONFIGURED';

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
  emailDeliveryStatus?: EmailDeliveryStatus;
  emailError?: string | null;
  lastSentAt?: string | null;
}

export interface InvitationPreviewResponse {
  tripId: number;
  tripTitle: string;
  inviterName: string;
  inviteeEmailMasked: string;
  proposedRole: TripMemberRole;
  status: InvitationStatus;
  expiresAt: string;
  expired: boolean;
  actionable: boolean;
}
