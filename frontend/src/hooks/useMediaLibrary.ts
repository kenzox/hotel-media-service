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

    const uploadFile = async (file: File) => {
        setIsLoading(true);
        setError(null);
        try {
            // Determine category to upload to:
            // If exactly one category is selected (and not 'all'), use it.
            // Otherwise undefined (uncategorized).
            let targetCategory: string | undefined = undefined;
            if (selectedCategoryIds.size === 1 && !selectedCategoryIds.has('all')) {
                targetCategory = Array.from(selectedCategoryIds)[0];
            }

            await mediaService.uploadImage(file, targetCategory);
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
            // If deleted category was selected, remove it from selection
            if (selectedCategoryIds.has(id)) {
                const newSet = new Set(selectedCategoryIds);
                newSet.delete(id);
                if (newSet.size === 0) newSet.add('all');
                setSelectedCategoryIds(newSet);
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
        // Reorder only works when valid filtering is active (e.g. 1 category selected)
        if (selectedCategoryIds.has('all') || selectedCategoryIds.size !== 1) {
            return;
        }

        const previousImages = [...images];

        // Merge the new order of the filtered subset into the main images array
        // We need to keep the relative positions of the moved images? 
        // Or simply replace the items in the main array with the items from newOrder, 
        // but 'images' isn't sorted by display_order by default? 
        // Actually, 'images' IS sorted by backend.
        // But if we only reorder a subset, what happens to the global list?
        // The global list order matters less if we only ever view filtered lists in specific order.
        // However, we must ensure we don't LOSE images.

        // Strategy: 
        // 1. Identify IDs involved in the reorder (the filtered subset).
        // 2. Create a new full image list where those specific IDs are replaced/reordered.
        // BUT, simply replacing objects isn't enough, the ORDER in the array matters for UI rendering if 'all' is selected.
        // If we reorder category A, and then switch to 'All', should category A's images appear in that new order relative to each other? Yes.

        // Simple approach:
        // Construct the new image list by:
        // - Taking all images NOT in the subset.
        // - Appending the new ordered subset? NO, that messes up interleaving.

        // Better approach:
        // We are replacing the subset of images that match the filter.
        // Since we are inside a specific category view, we know exactly which images are being reordered.
        // We can just iterate through `images` and if an image belongs to the current category, we pick the next one from `newOrder`?
        // No, `images` might contain images from other categories interspersed if sort was by date.

        // Wait, `filteredImages` IS the subset. `newOrder` IS that subset reordered.
        // We want to update `images` such that the images in `newOrder` are updated (e.g. display_order updated)
        // AND their relative positions in the `images` array reflect this new order?
        // Actually, `filteredImages` depends on `images` state.

        // If we just mapped `images` to update `display_order` property, that handles the data.
        // BUT the visual order in `filteredImages` comes from `images.filter(...)`.
        // `images` is strictly the array from DB.
        // If DB returns sorted by `display_order`, then `images` is sorted by `display_order`.
        // So we need to update `images` array to reflect the new sort order.

        // Correct Logic:
        // 1. We have `images` (global).
        // 2. We have `newOrder` (subset, correct order).
        // 3. We want a new global `images` array where the subset items appear in the order of `newOrder`.
        //    AND other items keep their relative positions?

        // Actually, since we only reorder within a category, it implies `display_order` is scoped to category (or global?).
        // DB Schema: `display_order` is integer.
        // If we change `display_order` values in DB, the next fetch will return them sorted.
        // For optimistic UI, we just need to ensure `filteredImages` returns the new order.
        // Since `filteredImages` is `images.filter(...)`, `images` array order matters if the filer preserves it.
        // So we should construct a new `images` array.

        // Let's assume we want to Replace the matching items in `images` with the items from `newOrder`,
        // effectively re-inserting them in the correct relative processing.

        // Simplest Robust Fix:
        // Remove all items belonging to the active category from `images`.
        // Insert `newOrder` items into `images`? 
        // This changes global interleaving.

        // Let's look at `filteredImages`: it returns `images.filter(...)`. Arrays verify order.
        // So `images` MUST be sorted correctly for `filteredImages` to be sorted correctly.

        // Algo:
        // 1. Filter `images` to keep only those NOT in the active category.
        // 2. Concatenate `newOrder`? 
        //    If we do this, all images of this category move to the end (or start) of the global list. 
        //    Is that acceptable? Maybe. 
        //    But usually we want to preserve "some" structure.
        //    However, if we are sorting by `display_order`, the backend will return them sorted by `display_order`.
        //    If `display_order` is global, then yes they move. 
        //    If scoped to hotel, yes.

        // Let's try: keeping 'other' images, and appending 'newOrder' images. 
        // This fixes the "lost images" bug.

        const activeCategoryId = Array.from(selectedCategoryIds)[0];
        const otherImages = images.filter(img => img.category_id !== activeCategoryId);
        const nextImages = [...otherImages, ...newOrder];

        // Wait, what if we have Uncategorized mixed in?
        // If we are viewing Category A, we only reorder A.
        // So `otherImages` are all non-A images.
        // `newOrder` are all A images.
        // `nextImages` = non-A + A. All A images move to end.
        // This is fine for now, and fixes the bug of "losing" non-A images.

        setImages(nextImages);

        try {
            await mediaService.updateOrder(newOrder);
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
                if (img.category_id === null) return selectedCategoryIds.has('uncategorized');
                return selectedCategoryIds.has(img.category_id);
            });
        }

        // 2. Filter by Tag
        if (selectedTag) {
            result = result.filter(img => img.tags?.includes(selectedTag));
        }

        return result;
    }, [images, selectedCategoryIds, selectedTag]);

    const toggleCategoryFilter = (id: string) => {
        const newSet = new Set(selectedCategoryIds);

        if (id === 'all') {
            // If selecting 'all', allow it.
            // Usually 'all' clears other selections or is exclusive.
            // Let's make 'all' exclusive.
            setSelectedCategoryIds(new Set(['all']));
            return;
        }

        // If 'all' was previously selected, remove it as we are now selecting specific ones
        if (newSet.has('all')) {
            newSet.delete('all');
        }

        if (newSet.has(id)) {
            newSet.delete(id);
        } else {
            newSet.add(id);
        }

        // If nothing selected, revert to 'all'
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
                    let targetCategory: string | undefined = undefined;
                    if (selectedCategoryIds.size === 1 && !selectedCategoryIds.has('all')) {
                        targetCategory = Array.from(selectedCategoryIds)[0];
                    }

                    await mediaService.uploadImage(file, targetCategory);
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

    // Tag Management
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
        } catch (err) {
            console.error('Remove Tag Error:', err);
            setError('Could not remove tag');
            // Rollback
            setImages(prev => prev.map(img => img.id === imageId ? { ...img, tags: currentTags } : img));
        }
    };

    const deleteTagGlobal = async (tag: string) => {
        if (!confirm(`Are you sure you want to delete the tag "${tag}" from ALL images?`)) return;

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
            // We need to update each image individually because they might have different sets of OTHER tags.
            // Bulk update usually sets the SAME value for a field.
            // However, our backend `bulkUpdateImages` takes `{ tags: ... }` which replaces the whole array.
            // So we cannot just say "remove this tag".
            // We have to calculate the new tag array for EACH image.
            // Since `bulkUpdateImages` applies the SAME update to all IDs, we can't use it directly IF other tags differ.
            // Wait, `bulkUpdateImages` applies the SAME `updates` object to all `ids`.
            // If image A has [x, y] and image B has [x, z], and we want to remove x:
            // A becomes [y], B becomes [z].
            // We cannot use a single `bulkUpdate` call here because the resulting `tags` value differs.

            // So we must update them individually or in batches by "resulting tag set" (complex).
            // Simple approach: Promise.all with individual updates.

            // Optimized: Group by resulting tag set? Rarest case.
            // Let's just do Promise.all for now.

            const updatePromises = affectedImages.map(img => {
                const newTags = (img.tags || []).filter(t => t !== tag);
                return mediaService.bulkUpdate([img.id], { tags: newTags });
                // Re-using bulkUpdate for single item which is fine, or create single update service.
            });

            await Promise.all(updatePromises);

        } catch (err) {
            console.error('Global Tag Delete Error:', err);
            setError('Could not delete tag globally');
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
