import { apiClient } from '@/lib/api-client';
import {
  CreateTripRequest,
  TripMemberResponse,
  TripMemberRole,
  TripResponse,
  UpdateTripRequest,
} from '@/types/trip.types';

export const tripService = {
  createTrip: async (payload: CreateTripRequest): Promise<TripResponse> => {
    const response = await apiClient.post<TripResponse>('/api/trips', payload);
    return response.data;
  },

  getMyTrips: async (): Promise<TripResponse[]> => {
    const response = await apiClient.get<TripResponse[]>('/api/trips');
    return response.data;
  },

  getTripById: async (tripId: number): Promise<TripResponse> => {
    const response = await apiClient.get<TripResponse>(`/api/trips/${tripId}`);
    return response.data;
  },

  updateTrip: async (tripId: number, payload: UpdateTripRequest): Promise<TripResponse> => {
    const response = await apiClient.patch<TripResponse>(`/api/trips/${tripId}`, payload);
    return response.data;
  },

  deleteTrip: async (tripId: number): Promise<void> => {
    await apiClient.delete(`/api/trips/${tripId}`);
  },

  getMembers: async (tripId: number): Promise<TripMemberResponse[]> => {
    const response = await apiClient.get<TripMemberResponse[]>(`/api/trips/${tripId}/members`);
    return response.data;
  },

  updateMemberRole: async (
    tripId: number,
    userId: number,
    role: TripMemberRole
  ): Promise<TripMemberResponse> => {
    const response = await apiClient.patch<TripMemberResponse>(
      `/api/trips/${tripId}/members/${userId}/role`,
      { role }
    );
    return response.data;
  },

  removeMember: async (tripId: number, userId: number): Promise<void> => {
    await apiClient.delete(`/api/trips/${tripId}/members/${userId}`);
  },
};
