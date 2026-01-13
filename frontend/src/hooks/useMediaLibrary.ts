import { useState, useEffect, useCallback, useMemo } from 'react';
import { mediaService } from '../services/mediaService';
import { categoryService } from '../services/categoryService';
import type { ImageRecord, CategoryRecord } from '../types';

export const useMediaLibrary = () => {
    const [images, setImages] = useState<ImageRecord[]>([]);
    const [categories, setCategories] = useState<CategoryRecord[]>([]);

    // Filter State (Multi-select)
    // 'all' means no filter (show all). But if we want multi-select, we can use a Set.
    // If Set is empty or contains 'all', show all.
    const [selectedCategoryIds, setSelectedCategoryIds] = useState<Set<string>>(new Set(['all']));
    const [selectedTag, setSelectedTag] = useState<string | null>(null);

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

    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    const showSuccess = (msg: string) => {
        setSuccessMessage(msg);
    };

    const clearSuccess = () => setSuccessMessage(null);

    const uploadFile = async (file: File, customCategoryIds?: string[]) => {
        setIsLoading(true);
        setError(null);
        try {
            // Determine category to upload to:
            let targetCategoryIds: string[] = customCategoryIds || [];
            if (!customCategoryIds && selectedCategoryIds.size > 0 && !selectedCategoryIds.has('all')) {
                // If 'uncategorized' is selected, we don't send it as a category ID (backend handles empty as uncategorized)
                // Filter out 'uncategorized' string from IDs to send actual UUIDs
                targetCategoryIds = Array.from(selectedCategoryIds).filter(id => id !== 'uncategorized');
            }

            await mediaService.uploadImage(file, targetCategoryIds);
            await fetchData();
            showSuccess('Image uploaded successfully');
            return { success: true };
        } catch (err: any) {
            let msg = 'Upload failed';
            if (err.response) {
                const data = err.response.data;
                // Prioritize backend-provided error messages
                if (data && typeof data === 'object') {
                    if (data.error && data.details) {
                        msg = `${data.error}: ${data.details}`;
                    } else {
                        msg = data.error || data.details || data.message || JSON.stringify(data);
                    }
                }
                // Fallback to status text if no JSON body
                if ((!msg || msg === '{}') && err.response.statusText) {
                    msg = `${err.response.status} ${err.response.statusText}`;
                }
            } else if (err.message) {
                msg = err.message;
            }

            setError(`Upload Error: ${msg}`);
            console.error('File Upload Error:', err);
            return { success: false, error: msg };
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
            showSuccess('Category created');
            return true;
        } catch (err: any) {
            console.error('Category Creation Error:', err);
            setError('Could not create category');
            return false;
        }
    };

    const deleteCategory = async (id: string) => {

        const previousCategories = categories;
        setCategories(categories.filter(c => c.id !== id));

        try {
            await categoryService.deleteCategory(id);
            // If deleted category was selected, remove it from selection
            if (selectedCategoryIds.has(id)) {
                const newSet = new Set(selectedCategoryIds);
                newSet.delete(id);
                if (newSet.size === 0) newSet.add('all');
                setSelectedCategoryIds(newSet);
            }
            showSuccess('Category deleted');
        } catch (err: any) {
            console.error('Category Deletion Error:', err);
            setCategories(previousCategories);
            setError('Could not delete category');
        }
    };

    const deleteImage = async (id: string) => {
        const previousImages = images;
        setImages(images.filter(img => img.id !== id));

        // Optimistic: Check if this image was a thumbnail
        const deletedImage = images.find(img => img.id === id);
        if (deletedImage?.public_url) {
            setCategories(prev => prev.map(cat =>
                cat.thumbnail_url === deletedImage.public_url
                    ? { ...cat, thumbnail_url: null } // or a default if we had one
                    : cat
            ));
        }

        try {
            await mediaService.deleteImage(id);
            console.log("Image successfully deleted:", id);
            showSuccess('Image deleted');
        } catch (err: any) {
            console.error("Error during deletion:", err);
            setImages(previousImages);
            // Detailed Error Display
            const msg = err.response?.data?.error || err.message || 'Deletion failed';
            setError(`Deletion error: ${msg}`);
        }
    };

    const reorderImages = async (newOrder: ImageRecord[]) => {
        // Reorder only works when valid filtering is active (e.g. 1 category selected)
        if (selectedCategoryIds.has('all') || selectedCategoryIds.size !== 1) {
            return;
        }

        const activeCategoryId = Array.from(selectedCategoryIds)[0];
        if (activeCategoryId === 'uncategorized') return;

        const previousImages = [...images];

        // Optimistic UI Update:
        // We need to update the `display_order` within the `categories` array of the affected images
        const newImages = images.map(img => {
            const matchingNewItem = newOrder.find(item => item.id === img.id);
            if (matchingNewItem) {
                const updatedCategories = (img.categories || []).map(c => {
                    if (c.id === activeCategoryId) {
                        const idx = newOrder.findIndex(x => x.id === img.id);
                        return { ...c, display_order: idx };
                    }
                    return c;
                });
                return { ...img, categories: updatedCategories };
            }
            return img;
        });

        setImages(newImages);

        try {
            await mediaService.updateOrder(newOrder, activeCategoryId);
        } catch (err: any) {
            console.error('Order Update Error:', err);
            setError('Could not update order');
            setImages(previousImages);
        }
    };

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Filtered Images (Computed)
    const filteredImages = useMemo(() => {
        let result = images;

        // 1. Filter by Category
        if (!selectedCategoryIds.has('all')) {
            result = result.filter(img => {
                if (selectedCategoryIds.has('uncategorized')) {
                    return !img.categories || img.categories.length === 0;
                }
                return img.categories?.some(c => selectedCategoryIds.has(c.id));
            });

            // 2. Sort by Display Order (if single category selected)
            if (selectedCategoryIds.size === 1) {
                const activeCatId = Array.from(selectedCategoryIds)[0];
                if (activeCatId !== 'uncategorized') {
                    result = [...result].sort((a, b) => {
                        const orderA = a.categories?.find(c => c.id === activeCatId)?.display_order ?? 0;
                        const orderB = b.categories?.find(c => c.id === activeCatId)?.display_order ?? 0;
                        return orderA - orderB;
                    });
                }
            }
        }

        // 3. Filter by Tag
        if (selectedTag) {
            result = result.filter(img => img.tags?.includes(selectedTag));
        }

        return result;
    }, [images, selectedCategoryIds, selectedTag]);

    const toggleCategoryFilter = (id: string) => {
        const newSet = new Set(selectedCategoryIds);

        if (id === 'all') {
            setSelectedCategoryIds(new Set(['all']));
            return;
        }

        if (newSet.has('all')) {
            newSet.delete('all');
        }

        if (newSet.has(id)) {
            newSet.delete(id);
        } else {
            newSet.add(id);
        }

        if (newSet.size === 0) {
            newSet.add('all');
        }

        setSelectedCategoryIds(newSet);
    };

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
        const ids = filteredImages.map(img => img.id);
        setSelectedImageIds(new Set(ids));
    };

    const uploadFiles = async (files: File[], customCategoryIds?: string[]) => {
        setIsLoading(true);
        setError(null);
        let successCount = 0;
        let failCount = 0;

        try {
            for (const file of files) {
                try {
                    let targetCategoryIds: string[] = customCategoryIds || [];
                    if (!customCategoryIds && selectedCategoryIds.size > 0 && !selectedCategoryIds.has('all')) {
                        targetCategoryIds = Array.from(selectedCategoryIds).filter(id => id !== 'uncategorized');
                    }

                    await mediaService.uploadImage(file, targetCategoryIds);
                    successCount++;
                } catch (err) {
                    failCount++;
                    console.error(`File upload error (${file.name}):`, err);
                }
            }

            await fetchData();
            if (successCount > 0) {
                showSuccess(`Successfully uploaded ${successCount} images`);
            }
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

        const idsToDelete = Array.from(selectedImageIds);
        const previousImages = images;


        setImages(images.filter(img => !selectedImageIds.has(img.id)));

        // Optimistic: Check for thumbnails in deleted set
        const deletedPublicUrls = new Set<string>();
        images.forEach(img => {
            if (selectedImageIds.has(img.id) && img.public_url) {
                deletedPublicUrls.add(img.public_url);
            }
        });

        if (deletedPublicUrls.size > 0) {
            setCategories(prev => prev.map(cat =>
                (cat.thumbnail_url && deletedPublicUrls.has(cat.thumbnail_url))
                    ? { ...cat, thumbnail_url: null }
                    : cat
            ));
        }

        setSelectedImageIds(new Set());

        try {
            await mediaService.bulkDelete(idsToDelete);
            showSuccess(`Deleted ${idsToDelete.length} images`);
        } catch (err: any) {
            console.error('Bulk Delete Error:', err);
            setImages(previousImages);
            setError('Bulk delete operation failed.');
        }
    };

    const bulkMove = async (targetCategoryId: string | null) => {
        if (selectedImageIds.size === 0) return;

        const idsToUpdate = Array.from(selectedImageIds);

        setSelectedImageIds(new Set());

        try {
            await mediaService.bulkUpdate(idsToUpdate, { category_ids: targetCategoryId ? [targetCategoryId] : [] } as any);
            await fetchData();
            showSuccess('Images moved successfully');
        } catch (err: any) {
            console.error('Bulk Move Error:', err);
            setError('Bulk move operation failed.');
        }
    };

    const bulkAddCategories = async (categoryIds: string[]) => {
        if (selectedImageIds.size === 0 || categoryIds.length === 0) return;
        const ids = Array.from(selectedImageIds);

        // Optimistic update might be complex here because we are appending. 
        // For simplicity, we'll just wait for refresh.

        try {
            await mediaService.bulkAddCategories(ids, categoryIds);
            await fetchData();
            setSelectedImageIds(new Set()); // Optional: clear selection after action
            showSuccess('Categories added to images');
        } catch (err: any) {
            console.error('Bulk Add Categories Error:', err);
            setError('Bulk add categories failed.');
        }
    };

    const updateCategory = async (id: string, updates: Partial<CategoryRecord>) => {
        try {
            await categoryService.updateCategory(id, updates);
            // Optimistic update
            setCategories(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));

            // Force refresh to ensure data consistency
            const cats = await categoryService.getCategories();
            setCategories(cats);

            if (updates.thumbnail_url !== undefined) {
                showSuccess('Category thumbnail updated');
            } else {
                showSuccess('Category updated');
            }
        } catch (err) {
            console.error('Category update error:', err);
            setError('Category could not be updated');
        }
    };

    // Tag Management

    const bulkAddTag = async (tag: string) => {
        // If selection exists, tag selected. Else tag all filtered.
        const targetImages = selectedImageIds.size > 0
            ? images.filter(img => selectedImageIds.has(img.id))
            : images;

        if (targetImages.length === 0) return;

        const idsToUpdate = targetImages.map(img => img.id);

        // Optimistic
        setImages(prev => prev.map(img => {
            if (idsToUpdate.includes(img.id)) {
                const currentTags = img.tags || [];
                if (!currentTags.includes(tag)) {
                    return { ...img, tags: [...currentTags, tag] };
                }
            }
            return img;
        }));

        try {
            const updatePromises = idsToUpdate.map(id => {
                const img = images.find(i => i.id === id);
                const currentTags = img?.tags || [];
                const newTags = currentTags.includes(tag) ? currentTags : [...currentTags, tag];
                return mediaService.bulkUpdate([id], { tags: newTags });
            });
            await Promise.all(updatePromises);
            showSuccess(`Tag "${tag}" added`);
        } catch (err: any) {
            console.error('Bulk Add Tag Error:', err);
            setError('Could not add tag globally to selection');
            // Revert optimistic update (simplified revert for now involves fetching)
            await fetchData();
        }
    };

    const addTag = async (imageId: string, tag: string) => {
        const image = images.find(img => img.id === imageId);
        if (!image) return;

        const currentTags = image.tags || [];
        if (currentTags.includes(tag)) return;

        const newTags = [...currentTags, tag];

        // Optimistic update
        setImages(prev => prev.map(img => img.id === imageId ? { ...img, tags: newTags } : img));

        try {
            await mediaService.bulkUpdate([imageId], { tags: newTags });
            showSuccess('Tag added');
        } catch (err) {
            console.error('Add Tag Error:', err);
            setError('Could not add tag');
            // Rollback
            setImages(prev => prev.map(img => img.id === imageId ? { ...img, tags: currentTags } : img));
        }
    };

    const removeTag = async (imageId: string, tag: string) => {
        const image = images.find(img => img.id === imageId);
        if (!image) return;

        const currentTags = image.tags || [];
        const newTags = currentTags.filter(t => t !== tag);

        // Optimistic update
        setImages(prev => prev.map(img => img.id === imageId ? { ...img, tags: newTags } : img));

        try {
            await mediaService.bulkUpdate([imageId], { tags: newTags });
            showSuccess('Tag removed');
        } catch (err) {
            console.error('Remove Tag Error:', err);
            setError('Could not remove tag');
            // Rollback
            setImages(prev => prev.map(img => img.id === imageId ? { ...img, tags: currentTags } : img));
        }
    };

    const deleteTagGlobal = async (tag: string) => {

        const affectedImages = images.filter(img => img.tags?.includes(tag));
        if (affectedImages.length === 0) return;

        const previousImages = images;

        // Optimistic Update
        setImages(prev => prev.map(img => {
            if (img.tags?.includes(tag)) {
                return { ...img, tags: img.tags.filter(t => t !== tag) };
            }
            return img;
        }));

        try {
            const updatePromises = affectedImages.map(img => {
                const newTags = (img.tags || []).filter(t => t !== tag);
                return mediaService.bulkUpdate([img.id], { tags: newTags });
            });

            await Promise.all(updatePromises);
            showSuccess(`Tag "${tag}" deleted globally`);
        } catch (err) {
            console.error('Global Tag Delete Error:', err);
            setError('Could not delete tag globally');
            setImages(previousImages);
        }
    };

    const updateImageCategories = async (imageId: string, categoryIds: string[]) => {
        const previousImages = images;
        setImages(prev => prev.map(img => {
            if (img.id === imageId) {
                const newCategories = categories.filter(c => categoryIds.includes(c.id)).map(c => ({
                    id: c.id,
                    name: c.name,
                    display_order: 0
                }));
                return { ...img, categories: newCategories };
            }
            return img;
        }));

        try {
            await mediaService.bulkUpdate([imageId], { category_ids: categoryIds } as any);
            showSuccess('Categories updated');
        } catch (err) {
            console.error('Update Categories Error:', err);
            setError('Could not update categories');
            setImages(previousImages);
        }
    };

    return {
        images: filteredImages,
        allImages: images,
        categories,
        selectedCategoryIds,
        selectedTag,
        setSelectedTag,
        toggleCategoryFilter,
        addCategory,
        deleteCategory,
        updateCategory,
        addTag,
        removeTag,
        deleteTagGlobal,
        updateImageCategories,

        isLoading,
        error,
        successMessage,
        clearSuccess,
        uploadFile,
        uploadFiles,
        deleteImage,
        reorderImages,
        refresh: fetchData,

        selectedImageIds,
        toggleSelection,
        selectAll,
        clearSelection,
        bulkDelete,
        bulkMove,
        bulkAddCategories,
        bulkAddTag
    };
};
