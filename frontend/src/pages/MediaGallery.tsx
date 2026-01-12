import React, { useState } from 'react';
import { useMediaLibrary } from '../hooks/useMediaLibrary';
import { UploadZone } from '../components/media/UploadZone';
import { MediaGrid } from '../components/media/MediaGrid';
import { FilterBar } from '../components/media/FilterBar';
import { CategoryManager } from '../components/media/CategoryManager';
import { TagManager } from '../components/media/TagManager';
import { ImageDetailsDrawer } from '../components/media/ImageDetailsDrawer';
import { Alert } from '../components/common/Alert';
import { Spinner } from '../components/common/Spinner';
import { Button } from '../components/common/Button';
import { ConfirmModal } from '../components/common/ConfirmModal';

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
        uploadFile,

        deleteImage,
        reorderImages,
        refresh,

        // Bulk
        selectedImageIds,
        toggleSelection,
        selectAll,
        clearSelection,
        bulkDelete,
        bulkMove,
        updateCategory,
        addTag,
        removeTag,
        deleteTagGlobal,
        updateImageCategories,
        bulkAddCategories,
        bulkAddTag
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
                // Close modal immediately for better UX
                closeConfirm();
                await deleteImage(id);
                // If it was selected, close drawer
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
            }
        });
    };

    const handleSetThumbnail = async (imageId: string) => {
        if (!activeCategory || activeCategory === 'uncategorized') return;
        const image = images.find(img => img.id === imageId);
        if (image) {
            // Confirm optimization: The user requested no double confirm for Image deletion, 
            // but for this operation simple immediate action is fine or a toast.
            // The prompt mentioned "set thumb".
            await updateCategory(activeCategory, { thumbnail_url: image.public_url });
            // We can assume success for now or add a toast later.
            // alert('Category thumbnail updated!'); 
        }
    };

    const handleMoveImage = (direction: 'up' | 'down') => {
        if (!selectedImageId || !activeCategory || activeCategory === 'uncategorized') return;

        const currentIndex = images.findIndex(img => img.id === selectedImageId);
        if (currentIndex === -1) return;

        const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
        if (newIndex < 0 || newIndex >= images.length) return;

        const newOrder = [...images];
        [newOrder[currentIndex], newOrder[newIndex]] = [newOrder[newIndex], newOrder[currentIndex]];

        reorderImages(newOrder);
    };

    return (
        <div className="container mx-auto px-4 py-8 relative">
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
                        <CategoryManager /* Check this component first? No, I'll assume I need to standardize `CategoryManager` too if it doesn't match. Let's view `CategoryManager` first to be safe. */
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

                    {/* Tag Filter List - Rounded Pills */}
                    <div className="flex flex-wrap justify-center gap-2 mb-8">
                        {Array.from(new Set(allImages.flatMap(img => img.tags || []))).sort().map(tag => {
                            const isSelected = selectedTag === tag;
                            return (
                                <button
                                    key={tag}
                                    onClick={() => setSelectedTag(isSelected ? null : tag)}
                                    className={`
                                        px-4 py-1.5 rounded-full text-xs font-medium border transition-all duration-200
                                        ${isSelected
                                            ? 'bg-indigo-600 border-indigo-600 text-white shadow-md'
                                            : 'bg-white border-gray-300 text-gray-600 hover:border-indigo-300 hover:bg-gray-50'
                                        }
                                    `}
                                >
                                    #{tag}
                                </button>
                            );
                        })}
                    </div>

                    {error && <Alert type="error" message={error} />}

                    {/* Bulk Action Bar - Sticky */}
                    {selectedImageIds.size > 0 && (
                        <div className={`sticky top-4 z-20 transition-all duration-300 transform ${selectedImageIds.size > 0 ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0 pointer-events-none'}`}>
                            <div className="bg-gradient-to-r from-gray-900 to-gray-800 text-white p-4 rounded-xl shadow-xl flex flex-col sm:flex-row items-center justify-between mb-6 mx-1 gap-4 overflow-hidden border border-gray-700">

                                {/* Left: Selection Info */}
                                <div className="flex items-center space-x-4 min-w-max">
                                    <div className="bg-indigo-500 text-white text-xs font-bold px-2 py-1 rounded">
                                        {selectedImageIds.size}
                                    </div>
                                    <span className="font-medium text-sm text-gray-200">Selected</span>
                                    <div className="h-4 w-px bg-gray-600"></div>
                                    <button onClick={selectAll} className="text-xs text-gray-400 hover:text-white transition-colors">Select All</button>
                                    <button onClick={clearSelection} className="text-xs text-gray-400 hover:text-white transition-colors">None</button>
                                </div>

                                {/* Right: Actions */}
                                <div className="flex items-center gap-2 flex-wrap justify-end w-full">
                                    {/* Move Action */}
                                    <select
                                        className="text-sm bg-gray-700 border-none text-white rounded-lg focus:ring-2 focus:ring-indigo-500 py-1.5 pl-3 pr-8 cursor-pointer hover:bg-gray-600 transition-colors"
                                        onChange={(e) => {
                                            if (e.target.value) {
                                                bulkMove(e.target.value === 'uncategorized' ? null : e.target.value);
                                                e.target.value = '';
                                            }
                                        }}
                                    >
                                        <option value="" className="text-gray-400">Move to...</option>
                                        <option value="uncategorized">Uncategorized</option>
                                        {categories.map(c => (
                                            <option key={c.id} value={c.id}>{c.name}</option>
                                        ))}
                                    </select>

                                    {/* Add to Category Action */}
                                    <select
                                        className="text-sm bg-gray-700 border-none text-white rounded-lg focus:ring-2 focus:ring-indigo-500 py-1.5 pl-3 pr-8 cursor-pointer hover:bg-gray-600 transition-colors"
                                        onChange={(e) => {
                                            if (e.target.value) {
                                                bulkAddCategories([e.target.value]);
                                                e.target.value = '';
                                            }
                                        }}
                                    >
                                        <option value="" className="text-gray-400">Add to...</option>
                                        {categories.map(c => (
                                            <option key={c.id} value={c.id}>{c.name}</option>
                                        ))}
                                    </select>

                                    {/* Tag Action */}
                                    <Button
                                        variant="secondary"
                                        className="text-xs px-3 py-1.5 bg-gray-700 hover:bg-gray-600 border-none text-white"
                                        onClick={() => {
                                            const tag = prompt('Enter tag to add:');
                                            if (tag) {
                                                selectedImageIds.forEach(id => addTag(id, tag));
                                                clearSelection();
                                            }
                                        }}
                                    >
                                        + Tag
                                    </Button>

                                    {/* Set Thumbnail Action (Conditional) */}
                                    {selectedImageIds.size === 1 && isSingleCategorySelected && activeCategory && activeCategory !== 'uncategorized' && (
                                        <Button
                                            variant="secondary"
                                            className="text-xs px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 border-none text-white"
                                            onClick={() => {
                                                const imageId = Array.from(selectedImageIds)[0];
                                                const image = images.find(img => img.id === imageId);
                                                if (image && activeCategory) {
                                                    updateCategory(activeCategory, { thumbnail_url: image.public_url });
                                                    // alert('Category thumbnail updated!'); 
                                                    clearSelection();
                                                }
                                            }}
                                        >
                                            Set Thumb
                                        </Button>
                                    )}

                                    <div className="h-6 w-px bg-gray-600 mx-2"></div>

                                    {/* Delete Action */}
                                    <Button
                                        variant="danger"
                                        onClick={handleBulkDelete}
                                        className="text-xs px-4 py-1.5 bg-red-600 hover:bg-red-500 border-none text-white shadow-md transform hover:scale-105 transition-all"
                                    >
                                        Delete
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}

                    {isLoading && images.length === 0 ? (
                        <Spinner />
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
                            />
                        )
                    )}
                </div>
            </div>

            {/* Side Drawer for Single Selection */}
            <ImageDetailsDrawer
                isOpen={showDetails && !!selectedImage}
                image={selectedImage || null}
                onClose={() => clearSelection()}
                categories={categories}
                onUpdateCategories={updateImageCategories}
                onAddTag={addTag}
                onRemoveTag={removeTag}
                onDelete={handleDeleteImage}
                onMove={handleMoveImage}
                canMove={isSingleCategorySelected && !!activeCategory && activeCategory !== 'uncategorized'}
                onSetThumbnail={handleSetThumbnail}
                canSetThumbnail={isSingleCategorySelected && !!activeCategory && activeCategory !== 'uncategorized'}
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
        </div>
    );
};
