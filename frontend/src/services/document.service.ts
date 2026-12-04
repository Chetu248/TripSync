import { apiClient } from '@/lib/api-client';
import { DocumentResponse } from '@/types/document.types';

export const documentService = {
  upload: async (tripId: number, file: File): Promise<DocumentResponse> => {
    const formData = new FormData();
    formData.append('file', file);

    // Let the browser automatically set the correct Content-Type with boundary for multipart
    const response = await apiClient.post<DocumentResponse>(
      `/api/trips/${tripId}/documents`,
      formData
    );
    return response.data;
  },

  list: async (tripId: number): Promise<DocumentResponse[]> => {
    const response = await apiClient.get<DocumentResponse[]>(
      `/api/trips/${tripId}/documents`
    );
    return response.data;
  },

  download: async (
    tripId: number,
    documentId: number,
    fileName: string
  ): Promise<void> => {
    const response = await apiClient.get(
      `/api/trips/${tripId}/documents/${documentId}/download`,
      {
        responseType: 'blob',
      }
    );

    // Trigger browser download
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    link.parentNode?.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  delete: async (tripId: number, documentId: number): Promise<void> => {
    await apiClient.delete(`/api/trips/${tripId}/documents/${documentId}`);
  },
};
