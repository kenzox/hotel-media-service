import { useState, useEffect, useCallback, useMemo } from 'react';
import { mediaService } from '../services/mediaService';
import { categoryService } from '../services/categoryService';
import type { ImageRecord, CategoryRecord } from '../types';

export const useMediaLibrary = () => {
    const [images, setImages] = useState<ImageRecord[]>([]);
    const [categories, setCategories] = useState<CategoryRecord[]>([]);

    // Filter State
    const [selectedCategory, setSelectedCategory] = useState<string | 'all'>('all');

    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const [imgs, cats] = await Promise.all([
                mediaService.getImages(),
                categoryService.getCategories()
            ]);
            setImages(imgs);
            setCategories(cats);
        } catch (err: any) {
            setError('Failed to load data.');
            console.error('Data Fetch Error:', err);
        } finally {
            setIsLoading(false);
        }
    }, []);

    const uploadFile = async (file: File) => {
        setIsLoading(true);
        setError(null);
        try {
            await mediaService.uploadImage(file, selectedCategory !== 'all' ? selectedCategory : undefined);
            await fetchData();
            return { success: true };
        } catch (err: any) {
            const msg = err.response?.data?.error || 'Upload failed';
            setError(`Upload Error: ${msg}`);
            console.error('File Upload Error:', err);
            return { success: false, error: err };
        } finally {
            setIsLoading(false);
        }
    };

    const addCategory = async (name: string) => {
        setError(null);
        try {
            await categoryService.createCategory(name);
            // Refresh categories
            const cats = await categoryService.getCategories();
            setCategories(cats);
            return true;
        } catch (err: any) {
            console.error('Category Creation Error:', err);
            setError('Could not create category');
            return false;
        }
    };

    const deleteCategory = async (id: string) => {
        if (!confirm('Are you sure? Images in this category will become "Uncategorized".')) return;

        const previousCategories = categories;
        setCategories(categories.filter(c => c.id !== id));

        try {
            await categoryService.deleteCategory(id);
            // If deleted category was selected, reset filter
            if (selectedCategory === id) {
                setSelectedCategory('all');
            }
        } catch (err: any) {
            console.error('Category Deletion Error:', err);
            setCategories(previousCategories);
            setError('Could not delete category');
        }
    };

    const deleteImage = async (id: string) => {
        const previousImages = images;
        setImages(images.filter(img => img.id !== id));

        try {
            await mediaService.deleteImage(id);
            console.log("Image successfully deleted:", id);
        } catch (err: any) {
            console.error("Error during deletion:", err);
            setImages(previousImages);
            // Detailed Error Display
            const msg = err.response?.data?.error || err.message || 'Deletion failed';
            setError(`Deletion error: ${msg}`);
        }
    };

    const reorderImages = async (newOrder: ImageRecord[]) => {
        if (selectedCategory !== 'all') {
            return;
        }

        setImages(newOrder);
        try {
            await mediaService.updateOrder(newOrder);
        } catch (err: any) {
            console.error('Order Update Error:', err);
            setError('Could not update order');
        }
    };

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Filtered Images (Computed)
    const filteredImages = useMemo(() => {
        if (selectedCategory === 'all') return images;
        return images.filter(img => img.category_id === selectedCategory);
    }, [images, selectedCategory]);

    // Multi-Selection State
    const [selectedImageIds, setSelectedImageIds] = useState<Set<string>>(new Set());

    const toggleSelection = (id: string) => {
        const newSelection = new Set(selectedImageIds);
        if (newSelection.has(id)) {
            newSelection.delete(id);
        } else {
            newSelection.add(id);
        }
        setSelectedImageIds(newSelection);
    };

    const clearSelection = () => {
        setSelectedImageIds(new Set());
    };

    const selectAll = () => {
        // Select only those in current filtered view
        const ids = filteredImages.map(img => img.id);
        setSelectedImageIds(new Set(ids));
    };

    const uploadFiles = async (files: File[]) => {
        setIsLoading(true);
        setError(null);
        let successCount = 0;
        let failCount = 0;

        try {
            // Upload sequentially to avoid overloading server (or limited parallel with Promise.all)
            // Can be parallelized with Promise.allSettled in future.
            for (const file of files) {
                try {
                    await mediaService.uploadImage(file, selectedCategory !== 'all' ? selectedCategory : undefined);
                    successCount++;
                } catch (err) {
                    failCount++;
                    console.error(`File upload error (${file.name}):`, err);
                }
            }

            await fetchData();
            return { success: failCount === 0, successCount, failCount };
        } catch (err: any) {
            const msg = err.response?.data?.error || 'General upload error';
            setError(`Upload Error: ${msg}`);
            return { success: false, error: err };
        } finally {
            setIsLoading(false);
        }
    };

    const bulkDelete = async () => {
        if (selectedImageIds.size === 0) return;
        if (!confirm(`Are you sure you want to delete ${selectedImageIds.size} images?`)) return;

        const idsToDelete = Array.from(selectedImageIds);
        const previousImages = images;

        // Optimistic UI update
        setImages(images.filter(img => !selectedImageIds.has(img.id)));
        setSelectedImageIds(new Set()); // Clear selection

        try {
            await mediaService.bulkDelete(idsToDelete);
        } catch (err: any) {
            console.error('Bulk Delete Error:', err);
            setImages(previousImages); // Rollback
            setError('Bulk delete operation failed.');
        }
    };

    const bulkMove = async (targetCategoryId: string | null) => {
        if (selectedImageIds.size === 0) return;

        const idsToUpdate = Array.from(selectedImageIds);
        const previousImages = images;

        // Optimistic UI update
        setImages(images.map(img => {
            if (selectedImageIds.has(img.id)) {
                return { ...img, category_id: targetCategoryId };
            }
            return img;
        }));

        // If currrent view is filtered and we move to another category,
        // those images should disappear from screen (due to filter logic).
        // This is already handled by `filteredImages` useMemo.

        setSelectedImageIds(new Set()); // Clear selection

        try {
            await mediaService.bulkUpdate(idsToUpdate, { category_id: targetCategoryId });
        } catch (err: any) {
            console.error('Bulk Move Error:', err);
            setImages(previousImages); // Rollback
            setError('Bulk move operation failed.');
        }
    };


    const updateCategory = async (id: string, updates: Partial<CategoryRecord>) => {
        try {
            await categoryService.updateCategory(id, updates);
            setCategories(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
        } catch (err) {
            console.error('Category update error:', err);
            setError('Category could not be updated');
        }
    };

    return {
        images: filteredImages,
        allImages: images,
        categories,
        selectedCategory,
        setSelectedCategory,
        addCategory,
        deleteCategory,
        updateCategory,

        isLoading,
        error,
        uploadFile, // Single (backward compatibility or single use)
        uploadFiles, // Multi
        deleteImage,
        reorderImages,
        refresh: fetchData,

        // Bulk Selection & Actions
        selectedImageIds,
        toggleSelection,
        selectAll,
        clearSelection,
        bulkDelete,
        bulkMove
    };
};
