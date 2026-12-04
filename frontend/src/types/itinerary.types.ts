export interface ActivityResponse {
  id: number;
  title: string;
  description?: string;
  location?: string;
  startTime: string; // 'HH:mm:ss' or 'HH:mm'
  endTime: string;   // 'HH:mm:ss' or 'HH:mm'
  estimatedCost?: number;
  displayOrder?: number;
}

export interface CreateActivityRequest {
  title: string;
  description?: string;
  location?: string;
  startTime: string;
  endTime: string;
  estimatedCost?: number;
  displayOrder?: number;
}

export interface UpdateActivityRequest {
  title: string;
  description?: string;
  location?: string;
  startTime: string;
  endTime: string;
  estimatedCost?: number;
  displayOrder?: number;
}

export interface ItineraryResponse {
  id: number;
  tripId: number;
  date: string; // 'YYYY-MM-DD'
  notes?: string;
  activities: ActivityResponse[];
}

export interface CreateItineraryRequest {
  date: string;
  note?: string;
}

export interface UpdateItineraryRequest {
  date: string;
  note?: string;
}
