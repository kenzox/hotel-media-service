import React, { useState } from 'react';
import type { ImageRecord, CategoryRecord } from '../../types';
import { Button } from '../common/Button';

interface ImageDetailsDrawerProps {
    image: ImageRecord | null;
    isOpen: boolean;
    onClose: () => void;
    categories: CategoryRecord[];
    onUpdateCategories: (imageId: string, categoryIds: string[]) => Promise<void>;
    onAddTag: (imageId: string, tag: string) => Promise<void>;
    onRemoveTag: (imageId: string, tag: string) => Promise<void>;
    onDelete: (imageId: string) => void;
    onMove?: (direction: 'up' | 'down') => void;
    canMove?: boolean;
    onSetThumbnail?: (imageId: string) => void;
    canSetThumbnail?: boolean;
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
    onMove,
    canMove = false,
    onSetThumbnail,
    canSetThumbnail = false
}) => {
    const [newTag, setNewTag] = useState('');

    // If drawer is closed or no image, return null (but keep transition logic if using CSS transitions, 
    // for now simple conditional render or fixed position hidden)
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
        <div className="fixed inset-y-0 left-0 w-96 bg-white shadow-xl z-[60] overflow-y-auto border-r border-gray-200 p-6 transform transition-transform duration-300 ease-in-out">
            <div className="flex justify-between items-start mb-6">
                <h2 className="text-xl font-bold text-gray-800">Image Details</h2>
                <button
                    onClick={onClose}
                    className="text-gray-400 hover:text-gray-600 focus:outline-none"
                >
                    <span className="text-2xl">&times;</span>
                </button>
            </div>

            <div className="mb-6">
                <img
                    src={image.public_url}
                    alt="Preview"
                    className="w-full h-auto rounded-lg shadow-sm bg-gray-100"
                />
            </div>

            {canMove && onMove && (
                <div className="mb-6 flex gap-2">
                    <Button
                        variant="secondary"
                        onClick={() => onMove('up')}
                        className="flex-1 flex justify-center items-center text-sm py-2"
                        title="Move Image Up"
                    >
                        ↑ Move Up
                    </Button>
                    <Button
                        variant="secondary"
                        onClick={() => onMove('down')}
                        className="flex-1 flex justify-center items-center text-sm py-2"
                        title="Move Image Down"
                    >
                        ↓ Move Down
                    </Button>
                </div>
            )}

            <div className="space-y-6">
                {/* Categories */}
                <div>
                    <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Categories</h3>
                    <div className="space-y-2 max-h-40 overflow-y-auto border rounded p-2 bg-gray-50">
                        {categories.map(category => (
                            <label key={category.id} className="flex items-center space-x-2 cursor-pointer p-1 hover:bg-gray-100 rounded">
                                <input
                                    type="checkbox"
                                    checked={currentCategoryIds.includes(category.id)}
                                    onChange={() => handleCategoryToggle(category.id)}
                                    className="rounded text-indigo-600 focus:ring-indigo-500"
                                />
                                <span className="text-sm text-gray-700">{category.name}</span>
                            </label>
                        ))}
                    </div>
                </div>

                {/* Tags */}
                <div>
                    <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Tags</h3>
                    <div className="flex flex-wrap gap-2 mb-3">
                        {image.tags?.map(tag => (
                            <span key={tag} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                {tag}
                                <button
                                    onClick={() => onRemoveTag(image.id, tag)}
                                    className="ml-1.5 inline-flex items-center justify-center w-4 h-4 rounded-full text-blue-400 hover:bg-blue-200 hover:text-blue-600 focus:outline-none"
                                >
                                    &times;
                                </button>
                            </span>
                        ))}
                        {(!image.tags || image.tags.length === 0) && (
                            <span className="text-sm text-gray-400 italic">No tags</span>
                        )}
                    </div>
                    <form onSubmit={handleAddTag} className="flex gap-2">
                        <input
                            type="text"
                            value={newTag}
                            onChange={(e) => setNewTag(e.target.value)}
                            placeholder="Add tag..."
                            className="flex-1 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                        />
                        <Button type="submit" variant="secondary" className="px-3 py-1 text-sm">Add</Button>
                    </form>
                </div>

                {/* Metadata */}
                <div>
                    <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Metadata</h3>
                    <div className="bg-gray-50 rounded p-3 text-sm text-gray-600 space-y-1">
                        <div className="flex justify-between">
                            <span>Size:</span>
                            <span className="font-mono">{image.metadata?.size ? (image.metadata.size / 1024).toFixed(1) + ' KB' : 'N/A'}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>Dimensions:</span>
                            <span className="font-mono">{image.metadata?.width} x {image.metadata?.height}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>Format:</span>
                            <span className="uppercase">{image.metadata?.format || 'N/A'}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>Uploaded:</span>
                            <span>{new Date(image.created_at!).toLocaleDateString()}</span>
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="pt-4 border-t border-gray-200 space-y-3">
                    {canSetThumbnail && onSetThumbnail && (
                        <Button
                            variant="secondary"
                            onClick={() => onSetThumbnail(image.id)}
                            className="w-full justify-center bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border-indigo-200"
                        >
                            Set as Category Thumbnail
                        </Button>
                    )}

                    <Button
                        variant="danger"
                        onClick={() => onDelete(image.id)}
                        className="w-full justify-center"
                    >
                        Delete Image
                    </Button>
                </div>
            </div>
        </div>
    );
};
