import React, { useState } from 'react';
import type { ImageRecord, CategoryRecord } from '../../types';

interface ImageDetailsDrawerProps {
    image: ImageRecord | null;
    isOpen: boolean;
    onClose: () => void;
    categories: CategoryRecord[];
    onUpdateCategories: (imageId: string, categoryIds: string[]) => Promise<void>;
    onAddTag: (imageId: string, tag: string) => Promise<void>;
    onRemoveTag: (imageId: string, tag: string) => Promise<void>;
    onDelete: (imageId: string) => void;
    onSetThumbnail?: (imageId: string) => void;
    onRemoveThumbnail?: () => void;
    canSetThumbnail?: boolean;
    isCategoryThumbnail?: boolean;
}

export const ImageDetailsDrawer: React.FC<ImageDetailsDrawerProps> = ({
    image,
    isOpen,
    onClose,
    categories,
    onUpdateCategories,
    onAddTag,
    onRemoveTag,
    onDelete,
    onSetThumbnail,
    onRemoveThumbnail,
    canSetThumbnail = false,
    isCategoryThumbnail = false
}) => {
    const [newTag, setNewTag] = useState('');

    if (!isOpen || !image) return null;

    const currentCategoryIds = image.categories?.map(c => c.id) || [];

    const handleCategoryToggle = async (categoryId: string) => {
        const newSet = new Set(currentCategoryIds);
        if (newSet.has(categoryId)) {
            newSet.delete(categoryId);
        } else {
            newSet.add(categoryId);
        }
        await onUpdateCategories(image.id, Array.from(newSet));
    };

    const handleAddTag = async (e: React.FormEvent) => {
        e.preventDefault();
        if (newTag.trim()) {
            await onAddTag(image.id, newTag.trim());
            setNewTag('');
        }
    };

    return (
        <div className="relative z-[60]">
            {/* Drawer */}
            <div className="fixed inset-y-0 right-0 w-[400px] bg-white shadow-2xl overflow-y-auto transform transition-transform duration-300 ease-in-out border-l border-gray-200">
                {/* Header */}
                <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50 sticky top-0 z-10">
                    <h3 className="font-bold text-gray-800">Image Details</h3>
                    <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full transition-colors text-gray-500">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <div className="p-5 space-y-6">
                    {/* Preview */}
                    <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden border border-gray-200">
                        <img
                            src={image.public_url}
                            alt="Preview"
                            className="w-full h-full object-contain"
                        />
                    </div>

                    {/* Info */}
                    <div className="space-y-3 p-4 bg-gray-50 rounded-lg">
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">File Name:</span>
                            <span className="font-medium text-gray-900 truncate max-w-[200px]" title={image.storage_path}>{image.storage_path.split('/').pop()}</span>
                        </div>
                        {image.created_at && (
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-500">Uploaded:</span>
                                <span className="font-medium text-gray-900">{new Date(image.created_at).toLocaleDateString()}</span>
                            </div>
                        )}
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Size:</span>
                            <span className="font-medium text-gray-900">{((image.metadata?.size || 0) / 1024).toFixed(1)} KB</span>
                        </div>
                    </div>

                    {/* Categories */}
                    <div>
                        <h4 className="font-bold text-gray-800 mb-2 text-sm">Categories</h4>
                        <div className="flex flex-wrap gap-2">
                            {categories.map(cat => (
                                <button
                                    key={cat.id}
                                    onClick={() => handleCategoryToggle(cat.id)}
                                    className={`
                                        px-3 py-1.5 rounded-md text-sm border transition-all
                                        ${currentCategoryIds.includes(cat.id)
                                            ? 'bg-brand-50 border-brand-200 text-brand-700 font-medium'
                                            : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
                                        }
                                    `}
                                >
                                    {cat.name}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Tags */}
                    <div>
                        <h4 className="font-bold text-gray-800 mb-2 text-sm">Tags</h4>
                        <div className="flex flex-wrap gap-2 mb-3">
                            {image.tags?.map(tag => (
                                <span key={tag} className="bg-white border border-gray-200 text-gray-700 px-2 py-1 rounded text-sm flex items-center gap-1">
                                    {tag}
                                    <button
                                        onClick={() => onRemoveTag(image.id, tag)}
                                        className="hover:text-red-500 font-bold ml-1 text-gray-400"
                                    >
                                        &times;
                                    </button>
                                </span>
                            ))}
                        </div>
                        <form onSubmit={handleAddTag} className="flex gap-2">
                            <input
                                type="text"
                                value={newTag}
                                onChange={(e) => setNewTag(e.target.value)}
                                className="flex-1 bg-white border border-gray-300 rounded px-3 py-1.5 text-sm focus:ring-1 focus:ring-brand-500 focus:border-brand-500 outline-none"
                                placeholder="Add tag..."
                            />
                            <button
                                type="submit"
                                disabled={!newTag.trim()}
                                className="bg-gray-800 text-white px-3 py-1.5 rounded text-sm hover:bg-gray-700 disabled:opacity-50"
                            >
                                Add
                            </button>
                        </form>
                    </div>

                    {/* Actions */}
                    <div className="pt-4 border-t border-gray-100 space-y-2">
                        {canSetThumbnail && onSetThumbnail && (
                            isCategoryThumbnail ? (
                                <button
                                    onClick={() => onRemoveThumbnail && onRemoveThumbnail()}
                                    className="w-full bg-yellow-50 text-yellow-700 border border-yellow-200 px-4 py-2 rounded-lg text-sm font-medium hover:bg-yellow-100 transition-colors flex items-center justify-center gap-2"
                                >
                                    <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20">
                                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                    </svg>
                                    Unset Category Thumbnail
                                </button>
                            ) : (
                                <button
                                    onClick={() => onSetThumbnail(image.id)}
                                    className="w-full bg-blue-50 text-blue-600 px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-100 transition-colors"
                                >
                                    Set as Category Thumbnail
                                </button>
                            )
                        )}
                        <button
                            onClick={() => onDelete(image.id)}
                            className="w-full bg-red-50 text-red-600 px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-100 transition-colors"
                        >
                            Delete Image
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
