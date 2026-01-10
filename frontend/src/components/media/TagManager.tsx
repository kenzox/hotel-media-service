import React, { useMemo, useState } from 'react';
import { Button } from '../common/Button';
import type { ImageRecord } from '../../types';

interface TagManagerProps {
    images: ImageRecord[];
    selectedTag: string | null;
    onSelectTag: (tag: string | null) => void;
    onDeleteTagGlobally: (tag: string) => void;
}

export const TagManager: React.FC<TagManagerProps> = ({ images, selectedTag, onSelectTag, onDeleteTagGlobally }) => {
    const [isOpen, setIsOpen] = useState(false);

    // Calculate tag counts from ALL images (not just filtered ones if passed allImages)
    // Assuming 'images' passed here is 'allImages' from useMediaLibrary
    const tagCounts = useMemo(() => {
        const counts: Record<string, number> = {};
        images.forEach(img => {
            if (img.tags) {
                img.tags.forEach(tag => {
                    counts[tag] = (counts[tag] || 0) + 1;
                });
            }
        });
        return counts;
    }, [images]);

    const sortedTags = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]);

    if (!isOpen) {
        return (
            <div className="mb-6">
                <Button variant="secondary" onClick={() => setIsOpen(true)} className="text-sm">
                    Manage Tags ({sortedTags.length})
                </Button>
            </div>
        );
    }

    return (
        <div className="mb-6 p-4 bg-white rounded-lg shadow border border-gray-200">
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-700">Tag Manager</h3>
                <Button variant="secondary" onClick={() => setIsOpen(false)} className="text-xs">
                    Close
                </Button>
            </div>

            {sortedTags.length === 0 ? (
                <p className="text-gray-500 text-sm">No tags found in the library.</p>
            ) : (
                <div className="flex flex-wrap gap-2">
                    {sortedTags.map(([tag, count]) => {
                        const isSelected = selectedTag === tag;
                        return (
                            <div
                                key={tag}
                                className={`flex items-center text-sm px-3 py-1 rounded-full border cursor-pointer transition-colors ${isSelected ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-indigo-50 text-indigo-800 border-indigo-100 hover:bg-indigo-100'}`}
                                onClick={() => onSelectTag(isSelected ? null : tag)}
                            >
                                <span className="font-medium mr-2">{tag}</span>
                                <span className={`text-xs mr-2 ${isSelected ? 'text-indigo-200' : 'text-indigo-400'}`}>({count})</span>
                                <button
                                    onClick={(e) => { e.stopPropagation(); onDeleteTagGlobally(tag); }}
                                    className={`font-bold leading-none focus:outline-none ${isSelected ? 'text-indigo-200 hover:text-white' : 'text-indigo-400 hover:text-red-600'}`}
                                    title="Delete tag from all images"
                                >
                                    ×
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};
