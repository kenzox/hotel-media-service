import React, { useState, useMemo } from 'react';
import { useMediaLibrary } from '../hooks/useMediaLibrary';
import { UploadZone } from '../components/media/UploadZone';
import { MediaGrid } from '../components/media/MediaGrid';
import { FilterBar } from '../components/media/FilterBar';
import { CategoryManager } from '../components/media/CategoryManager';
import { TagManager } from '../components/media/TagManager';
import { QuickAssignDrawer } from '../components/media/QuickAssignDrawer';
import { ImageDetailsDrawer } from '../components/media/ImageDetailsDrawer';
import { Alert } from '../components/common/Alert';
import { ConfirmModal } from '../components/common/ConfirmModal';

import { Toast } from '../components/common/Toast';

export const MediaGallery: React.FC = () => {
    const {
        images,
        allImages,
        categories,
        selectedCategoryIds,
        selectedTag,
        setSelectedTag,
        toggleCategoryFilter,
        addCategory,
        deleteCategory,

        isLoading,
        error,
        successMessage,
        clearSuccess,
        uploadFile,

        deleteImage,
        reorderImages,
        refresh,

        // Bulk
        selectedImageIds,
        toggleSelection,
        clearSelection,
        updateCategory,
        addTag,
        removeTag,
        deleteTagGlobal,
        updateImageCategories,
        bulkAddCategories,
        bulkAddTag,
        bulkMove,
        bulkDelete
    } = useMediaLibrary();

    const isSingleCategorySelected = selectedCategoryIds.size === 1 && !selectedCategoryIds.has('all');
    const activeCategory = isSingleCategorySelected ? Array.from(selectedCategoryIds)[0] : null;

    // Upload Category Logic
    const [uploadCategoryIds, setUploadCategoryIds] = useState<Set<string>>(new Set());
    const toggleUploadCategory = (id: string) => {
        const newSet = new Set(uploadCategoryIds);
        if (newSet.has(id)) newSet.delete(id);
        else newSet.add(id);
        setUploadCategoryIds(newSet);
    };

    // Details Drawer Logic
    const showDetails = selectedImageIds.size === 1;
    const selectedImageId = showDetails ? Array.from(selectedImageIds)[0] : null;
    const selectedImage = selectedImageId ? images.find(img => img.id === selectedImageId) || allImages.find(img => img.id === selectedImageId) : null;

    // Confirmation Modal Logic
    const [confirmConfig, setConfirmConfig] = useState<{
        isOpen: boolean;
        title: string;
        message: string;
        onConfirm: () => Promise<void>;
        isDestructive?: boolean;
    }>({
        isOpen: false,
        title: '',
        message: '',
        onConfirm: async () => { },
        isDestructive: false
    });

    const closeConfirm = () => setConfirmConfig(prev => ({ ...prev, isOpen: false }));

    const handleDeleteImage = (id: string) => {
        setConfirmConfig({
            isOpen: true,
            title: 'Delete Image',
            message: 'Are you sure you want to delete this image? This action cannot be undone.',
            isDestructive: true,
            onConfirm: async () => {
                closeConfirm();
                await deleteImage(id);
                if (selectedImageIds.has(id)) {
                    clearSelection();
                }
            }
        });
    };

    const handleBulkDelete = () => {
        setConfirmConfig({
            isOpen: true,
            title: 'Delete Multiple Images',
            message: `Are you sure you want to delete these ${selectedImageIds.size} images? This action cannot be undone.`,
            isDestructive: true,
            onConfirm: async () => {
                await bulkDelete();
                closeConfirm();
                clearSelection();
            }
        });
    };

    const handleSetThumbnail = async (imageId: string) => {
        if (!activeCategory || activeCategory === 'uncategorized') return;
        const image = images.find(img => img.id === imageId);
        if (image) {
            await updateCategory(activeCategory, { thumbnail_url: image.public_url });
        }
    };

    const handleRemoveThumbnail = async () => {
        if (!activeCategory || activeCategory === 'uncategorized') return;
        await updateCategory(activeCategory, { thumbnail_url: null });
    };

    const isCurrentCategoryThumbnail = !!(
        activeCategory &&
        selectedImage &&
        categories.find(c => c.id === activeCategory)?.thumbnail_url === selectedImage.public_url
    );

    const allThumbnailUrls = useMemo(() => {
        return new Set(categories.map(c => c.thumbnail_url).filter(Boolean) as string[]);
    }, [categories]);

    return (
        <div
            className={`container mx-auto px-4 py-8 relative transition-all duration-300 ${showDetails ? 'mr-[400px] w-auto' : ''}`}
            onClick={(e) => {
                // Clear selection if clicking the background area or grid container
                // We check if the target is NOT an interactive element
                const target = e.target as HTMLElement;
                if (!target.closest('button') && !target.closest('a') && !target.closest('input') && !target.closest('[role="button"]') && !target.closest('.interactive')) {
                    clearSelection();
                }
            }}
        >
            <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Hotel Media Gallery</h1>
                    <p className="text-gray-600 mt-2">Manage your hotel's photos efficiently.</p>
                </div>
                <div className="text-sm text-gray-500 font-medium bg-gray-100 px-3 py-1 rounded-full">
                    {allImages.length} images total
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Controls */}
                <div className="lg:col-span-1 space-y-6">
                    {/* Upload Configuration & Zone Merged */}
                    <UploadZone
                        onUploadConfig={(file) => uploadFile(file, Array.from(uploadCategoryIds))}
                        onUploadComplete={refresh}
                        categories={categories}
                        uploadCategoryIds={uploadCategoryIds}
                        onToggleUploadCategory={toggleUploadCategory}
                    />

                    <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200">
                        <CategoryManager
                            categories={categories}
                            onAddCategory={addCategory}
                            onDeleteCategory={(id) => {
                                setConfirmConfig({
                                    isOpen: true,
                                    title: 'Delete Category',
                                    message: 'Are you sure? Images in this category will become "Uncategorized".',
                                    isDestructive: true,
                                    onConfirm: async () => {
                                        await deleteCategory(id);
                                        closeConfirm();
                                    }
                                });
                            }}
                        />
                    </div>

                    <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200">
                        <TagManager
                            images={allImages}
                            selectedTag={selectedTag}
                            onSelectTag={setSelectedTag}
                            onDeleteTagGlobally={(tag) => {
                                setConfirmConfig({
                                    isOpen: true,
                                    title: 'Delete Tag Globally',
                                    message: `Are you sure you want to delete the tag "${tag}" from ALL images?`,
                                    isDestructive: true,
                                    onConfirm: async () => {
                                        await deleteTagGlobal(tag);
                                        closeConfirm();
                                    }
                                });
                            }}
                            onAddTagGlobally={bulkAddTag}
                        />
                    </div>
                </div>

                {/* Right Column: Gallery */}
                <div className="lg:col-span-2">
                    <FilterBar
                        categories={categories}
                        selectedCategoryIds={selectedCategoryIds}
                        onToggleCategory={toggleCategoryFilter}
                    />

                    {/* Tag Filter List - Reverted to simple badges */}
                    <div className="flex flex-wrap justify-center gap-2 mb-8">
                        {Array.from(new Set(allImages.flatMap(img => img.tags || []))).sort().map(tag => {
                            const isSelected = selectedTag === tag;
                            return (
                                <button
                                    key={tag}
                                    onClick={() => setSelectedTag(isSelected ? null : tag)}
                                    className={`
                                        px-3 py-1 rounded-md text-xs font-medium border transition-all duration-200
                                        ${isSelected
                                            ? 'bg-gray-800 text-white border-gray-800'
                                            : 'bg-white border-gray-300 text-gray-600 hover:bg-gray-50'
                                        }
                                    `}
                                >
                                    #{tag}
                                </button>
                            );
                        })}
                    </div>

                    {error && <Alert type="error" message={error} />}

                    {isLoading && images.length === 0 ? (
                        <div className="flex justify-center p-12">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-500"></div>
                        </div>
                    ) : (
                        images.length === 0 ? (
                            <div className="flex flex-col items-center justify-center p-12 text-center bg-gray-50 rounded-lg dashed-border-2 border-gray-200 mt-10">
                                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4 text-4xl">
                                    📷
                                </div>
                                <h3 className="text-xl font-bold text-gray-700">No images found</h3>
                                <p className="text-gray-500 mt-2 max-w-sm">
                                    Try adjusting your filters or upload new images to this category.
                                </p>
                            </div>
                        ) : (
                            <MediaGrid
                                images={images}
                                onReorder={reorderImages}
                                onDelete={handleDeleteImage}
                                selectedIds={selectedImageIds}
                                onToggleSelection={toggleSelection}
                                onRemoveTag={removeTag}
                                thumbnailUrls={allThumbnailUrls}
                            />
                        )
                    )}

                    {/* Quick Assign Drawer - Appears when images are selected */}
                    <QuickAssignDrawer
                        isOpen={selectedImageIds.size > 1}
                        onClose={clearSelection}
                        categories={categories}
                        onAssign={(categoryId) => {
                            bulkAddCategories([categoryId]);
                            clearSelection(); // Optional: keep selection to allow multiple actions? Design implies quick assign then done.
                        }}
                        onMove={(categoryId) => {
                            bulkMove(categoryId);
                            clearSelection();
                        }}
                        onTag={(tag) => {
                            bulkAddTag(tag);
                            // Keep selection for tagging? usually yes, but for now clear to match other actions or keep consistent.
                            // Let's keep selection for tagging maybe? No, simple flow first.
                            clearSelection();
                        }}
                        onDelete={handleBulkDelete}
                        selectedCount={selectedImageIds.size}
                    />

                    {/* Side Drawer for Single Selection Details */}
                    <ImageDetailsDrawer
                        isOpen={showDetails && !!selectedImage}
                        image={selectedImage || null}
                        onClose={() => clearSelection()}
                        categories={categories}
                        onUpdateCategories={updateImageCategories}
                        onAddTag={addTag}
                        onRemoveTag={removeTag}
                        onDelete={handleDeleteImage}
                        onSetThumbnail={handleSetThumbnail}
                        onRemoveThumbnail={handleRemoveThumbnail}
                        canSetThumbnail={isSingleCategorySelected && !!activeCategory && activeCategory !== 'uncategorized'}
                        isCategoryThumbnail={isCurrentCategoryThumbnail}
                    />

                    {/* Global Confirmation Modal */}
                    <ConfirmModal
                        isOpen={confirmConfig.isOpen}
                        onClose={closeConfirm}
                        onConfirm={confirmConfig.onConfirm}
                        title={confirmConfig.title}
                        message={confirmConfig.message}
                        isDestructive={confirmConfig.isDestructive}
                    />

                    {/* Toast Notification */}
                    {successMessage && (
                        <Toast message={successMessage} onClose={clearSuccess} />
                    )}
                </div>
            </div>
        </div>
    );
};
