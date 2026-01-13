import React, { useMemo, useState } from 'react';
import type { ImageRecord } from '../../types';

interface TagManagerProps {
    images: ImageRecord[];
    selectedTag: string | null;
    onSelectTag: (tag: string | null) => void;
    onDeleteTagGlobally: (tag: string) => void;
    onAddTagGlobally?: (tag: string) => void;
}

export const TagManager: React.FC<TagManagerProps> = ({ images, selectedTag, onSelectTag, onDeleteTagGlobally, onAddTagGlobally }) => {
    const [newTag, setNewTag] = useState('');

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

    const handleAddTag = () => {
        if (!newTag.trim()) return;
        onAddTagGlobally?.(newTag.trim());
        setNewTag('');
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold text-gray-800">Tags</h3>
            </div>

            <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                    {sortedTags.length === 0 ? (
                        <p className="text-gray-500 text-sm">No tags found.</p>
                    ) : (
                        sortedTags.map(([tag, count]) => {
                            const isSelected = selectedTag === tag;
                            return (
                                <div
                                    key={tag}
                                    className={`flex items-center text-sm px-3 py-1 rounded-full border cursor-pointer transition-colors ${isSelected ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'}`}
                                    onClick={() => onSelectTag(isSelected ? null : tag)}
                                >
                                    <span className="font-medium mr-2">{tag}</span>
                                    <span className={`text-xs mr-2 ${isSelected ? 'text-indigo-200' : 'text-gray-500'}`}>({count})</span>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); onDeleteTagGlobally(tag); }}
                                        className={`font-bold leading-none w-5 h-5 flex items-center justify-center rounded-full transition-colors ${isSelected ? 'text-indigo-200 hover:text-white' : 'text-gray-400 hover:text-red-500 hover:bg-red-50'}`}
                                        title="Delete tag from all images"
                                    >
                                        ×
                                    </button>
                                </div>
                            );
                        })
                    )}
                </div>

                <div className="flex gap-2 items-center mt-4">
                    <input
                        type="text"
                        value={newTag}
                        onChange={(e) => setNewTag(e.target.value)}
                        placeholder="New tag..."
                        className="flex-1 bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none transition-all"
                        onKeyDown={(e) => e.key === 'Enter' && handleAddTag()}
                    />
                    <button
                        onClick={handleAddTag}
                        disabled={!newTag.trim()}
                        className="bg-brand-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-brand-700 disabled:opacity-50 transition-colors"
                    >
                        Add
                    </button>
                </div>
            </div>
        </div>
    );
};
