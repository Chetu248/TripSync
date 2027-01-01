export type TripMemberRole = 'OWNER' | 'EDITOR' | 'VIEWER';
export type TripStatus = 'PLANNED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';

export interface TripResponse {
  id: number;
  title: string;
  description: string;
  destination: string;
  startDate: string; // ISO date 'YYYY-MM-DD'
  endDate: string;   // ISO date 'YYYY-MM-DD'
  ownerId: number;
  ownerName: string;
}

export interface CreateTripRequest {
  title: string;
  destination: string;
  description?: string;
  startDate: string;
  endDate: string;
}

export interface UpdateTripRequest {
  title: string;
  destination: string;
  description?: string;
  startDate: string;
  endDate: string;
}

export interface TripMemberResponse {
  userId: number;
  fullName: string;
  email: string;
  role: TripMemberRole;
  joinedAt: string;
  avatarUrl?: string | null;
  upiId?: string | null;
}

export interface UpdateMemberRoleRequest {
  role: TripMemberRole;
}
