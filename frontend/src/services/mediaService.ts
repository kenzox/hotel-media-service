import { apiClient } from '../api/client';
import type { ImageRecord, UploadResponse } from '../types';

export const mediaService = {
    getImages: async (): Promise<ImageRecord[]> => {
        const { data } = await apiClient.get<ImageRecord[]>('/images');
        return data.sort((a, b) => a.display_order - b.display_order);
    },

    uploadImage: async (file: File, categoryIds?: string[]): Promise<UploadResponse> => {
        const formData = new FormData();
        formData.append('image', file);
        if (categoryIds && categoryIds.length > 0) {
            formData.append('category_ids', JSON.stringify(categoryIds));
        }

        const { data } = await apiClient.post<UploadResponse>('/images', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return data;
    },

    deleteImage: async (id: string): Promise<void> => {
        await apiClient.delete(`/images/${id}`);
    },

    updateOrder: async (images: ImageRecord[], categoryId: string): Promise<void> => {
        // Send new order to backend
        const orderedIds = images.map(i => i.id);
        await apiClient.put('/images/reorder', { orderedIds, categoryId });
    },

    bulkDelete: async (ids: string[]): Promise<void> => {
        await apiClient.post('/images/bulk-delete', { ids });
    },

    bulkUpdate: async (ids: string[], updates: Partial<ImageRecord>): Promise<void> => {
        await apiClient.patch('/images/bulk-update', { ids, updates });
    },

    bulkAddCategories: async (ids: string[], categoryIds: string[]): Promise<void> => {
        await apiClient.post('/images/bulk-add-categories', { ids, categoryIds });
    }
};
