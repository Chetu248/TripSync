import { apiClient } from '@/lib/api-client';
import {
  ActivityResponse,
  CreateActivityRequest,
  CreateItineraryRequest,
  ItineraryResponse,
  UpdateActivityRequest,
  UpdateItineraryRequest,
} from '@/types/itinerary.types';

export const itineraryService = {
  createItinerary: async (
    tripId: number,
    payload: CreateItineraryRequest
  ): Promise<ItineraryResponse> => {
    const response = await apiClient.post<ItineraryResponse>(
      `/api/trips/${tripId}/itineraries`,
      payload
    );
    return response.data;
  },

  getItineraries: async (tripId: number): Promise<ItineraryResponse[]> => {
    const response = await apiClient.get<ItineraryResponse[]>(
      `/api/trips/${tripId}/itineraries`
    );
    return response.data;
  },

  getItinerary: async (
    tripId: number,
    itineraryId: number
  ): Promise<ItineraryResponse> => {
    const response = await apiClient.get<ItineraryResponse>(
      `/api/trips/${tripId}/itineraries/${itineraryId}`
    );
    return response.data;
  },

  updateItinerary: async (
    tripId: number,
    itineraryId: number,
    payload: UpdateItineraryRequest
  ): Promise<ItineraryResponse> => {
    const response = await apiClient.put<ItineraryResponse>(
      `/api/trips/${tripId}/itineraries/${itineraryId}`,
      payload
    );
    return response.data;
  },

  deleteItinerary: async (tripId: number, itineraryId: number): Promise<void> => {
    await apiClient.delete(`/api/trips/${tripId}/itineraries/${itineraryId}`);
  },

  createActivity: async (
    tripId: number,
    itineraryId: number,
    payload: CreateActivityRequest
  ): Promise<ActivityResponse> => {
    const response = await apiClient.post<ActivityResponse>(
      `/api/trips/${tripId}/itineraries/${itineraryId}/activities`,
      payload
    );
    return response.data;
  },

  getActivities: async (
    tripId: number,
    itineraryId: number
  ): Promise<ActivityResponse[]> => {
    const response = await apiClient.get<ActivityResponse[]>(
      `/api/trips/${tripId}/itineraries/${itineraryId}/activities`
    );
    return response.data;
  },

  updateActivity: async (
    tripId: number,
    itineraryId: number,
    activityId: number,
    payload: UpdateActivityRequest
  ): Promise<ActivityResponse> => {
    const response = await apiClient.put<ActivityResponse>(
      `/api/trips/${tripId}/itineraries/${itineraryId}/activities/${activityId}`,
      payload
    );
    return response.data;
  },

  deleteActivity: async (
    tripId: number,
    itineraryId: number,
    activityId: number
  ): Promise<void> => {
    await apiClient.delete(
      `/api/trips/${tripId}/itineraries/${itineraryId}/activities/${activityId}`
    );
  },
};
