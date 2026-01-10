import React from 'react';
import { useMediaLibrary } from '../hooks/useMediaLibrary';
import { UploadZone } from '../components/media/UploadZone';
import { MediaGrid } from '../components/media/MediaGrid';
import { FilterBar } from '../components/media/FilterBar';
import { CategoryManager } from '../components/media/CategoryManager';
import { TagManager } from '../components/media/TagManager';
import { Alert } from '../components/common/Alert';
import { Spinner } from '../components/common/Spinner';
import { Button } from '../components/common/Button';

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
        deleteTagGlobal
    } = useMediaLibrary();

    const isSingleCategorySelected = selectedCategoryIds.size === 1 && !selectedCategoryIds.has('all');
    const activeCategory = isSingleCategorySelected ? Array.from(selectedCategoryIds)[0] : null;

    return (
        <div className="container mx-auto px-4 py-8">
            <header className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900">Hotel Media Gallery</h1>
                <p className="text-gray-600 mt-2">Manage your hotel's photos efficiently.</p>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Controls */}
                <div className="lg:col-span-1 space-y-6">
                    <UploadZone
                        onUploadConfig={(file) => uploadFile(file)}
                        onUploadComplete={refresh}
                    />

                    <div className="bg-white p-4 rounded-lg shadow-sm border">
                        <CategoryManager
                            categories={categories}
                            onAddCategory={addCategory}
                            onDeleteCategory={deleteCategory}
                        />
                    </div>

                    <div className="bg-white p-4 rounded-lg shadow-sm border">
                        <TagManager
                            images={allImages}
                            selectedTag={selectedTag}
                            onSelectTag={setSelectedTag}
                            onDeleteTagGlobally={deleteTagGlobal}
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

                    {error && <Alert type="error" message={error} />}

                    {/* Bulk Action Bar */}
                    {selectedImageIds.size > 0 && (
                        <div className="bg-indigo-50 border border-indigo-200 p-3 rounded-lg flex items-center justify-between mb-4 sticky top-4 z-20 shadow-sm">
                            <span className="text-indigo-800 font-medium">
                                {selectedImageIds.size} images selected
                            </span>
                            <div className="flex gap-2">
                                <Button variant="secondary" onClick={selectAll} className="text-sm px-3 py-1">
                                    Select All
                                </Button>
                                <Button variant="secondary" onClick={clearSelection} className="text-sm px-3 py-1">
                                    Cancel
                                </Button>
                                <div className="border-l border-indigo-200 mx-2"></div>
                                <select
                                    className="text-sm border-gray-300 rounded-md shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
                                    onChange={(e) => {
                                        if (e.target.value) {
                                            bulkMove(e.target.value === 'uncategorized' ? null : e.target.value);
                                            e.target.value = ''; // Reset select
                                        }
                                    }}
                                >
                                    <option value="">Move to Category...</option>
                                    <option value="uncategorized">Uncategorized</option>
                                    {categories.map(c => (
                                        <option key={c.id} value={c.id}>{c.name}</option>
                                    ))}
                                </select>

                                {selectedImageIds.size > 0 && (
                                    <Button
                                        variant="secondary"
                                        className="text-sm px-3 py-1"
                                        onClick={() => {
                                            const tag = prompt('Enter tag to add:');
                                            if (tag) {
                                                selectedImageIds.forEach(id => addTag(id, tag));
                                                clearSelection();
                                            }
                                        }}
                                    >
                                        Add Tag
                                    </Button>
                                )}

                                {selectedImageIds.size === 1 && isSingleCategorySelected && activeCategory && activeCategory !== 'uncategorized' && (
                                    <Button
                                        variant="secondary"
                                        className="text-sm px-3 py-1"
                                        onClick={() => {
                                            const imageId = Array.from(selectedImageIds)[0];
                                            const image = images.find(img => img.id === imageId);
                                            if (image && activeCategory) {
                                                updateCategory(activeCategory, { thumbnail_url: image.public_url });
                                                alert('Category thumbnail updated!');
                                                clearSelection();
                                            }
                                        }}
                                    >
                                        Set as Thumbnail
                                    </Button>
                                )}

                                <Button variant="danger" onClick={bulkDelete} className="text-sm px-3 py-1">
                                    Delete
                                </Button>
                            </div>
                        </div>
                    )}

                    {isLoading && images.length === 0 ? (
                        <Spinner />
                    ) : (
                        images.length === 0 ? (
                            <div className="text-center py-12 bg-gray-50 rounded border border-dashed">
                                <p className="text-gray-500">No images found in this view.</p>
                            </div>
                        ) : (
                            <MediaGrid
                                images={images}
                                onReorder={reorderImages}
                                onDelete={deleteImage}
                                selectedIds={selectedImageIds}
                                onToggleSelection={toggleSelection}
                                onRemoveTag={removeTag}
                            />
                        )
                    )}
                </div>
            </div>

            {/* Developer Preview */}
            <div className="mt-12 p-4 bg-gray-50 border rounded text-xs font-mono h-40 overflow-auto">
                <h4 className="font-bold mb-2 uppercase text-gray-500">Developer Preview (Filtered)</h4>
                <div className="mb-2 text-gray-400">
                    Filter: {Array.from(selectedCategoryIds).join(', ')} | Count: {images.length}
                </div>
                <pre>{JSON.stringify(images, null, 2)}</pre>
            </div>
        </div>
    );
};
