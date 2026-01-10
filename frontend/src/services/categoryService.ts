import { apiClient } from '../api/client';
import type { CategoryRecord } from '../types';

export const categoryService = {
    getCategories: async (): Promise<CategoryRecord[]> => {
        const { data } = await apiClient.get<CategoryRecord[]>('/categories');
        return data;
    },

    createCategory: async (name: string, thumbnailUrl?: string): Promise<CategoryRecord> => {
        const { data } = await apiClient.post<CategoryRecord>('/categories', {
            name,
            thumbnail_url: thumbnailUrl
        });
        return data;
    },

    deleteCategory: async (id: string): Promise<void> => {
        await apiClient.delete(`/categories/${id}`);
    },

    updateCategory: async (id: string, updates: Partial<CategoryRecord>): Promise<CategoryRecord> => {
        const { data } = await apiClient.patch<CategoryRecord>(`/categories/${id}`, updates);
        return data;
    }
};
