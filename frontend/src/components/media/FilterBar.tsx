import React from 'react';
import { Button } from '../common/Button';
import type { CategoryRecord } from '../../types';

interface FilterBarProps {
    categories: CategoryRecord[];
    selectedCategoryIds: Set<string>;
    onToggleCategory: (id: string) => void;
}

export const FilterBar: React.FC<FilterBarProps> = ({ categories, selectedCategoryIds, onToggleCategory }) => {
    const isAll = selectedCategoryIds.has('all');

    return (
        <div className="flex flex-wrap gap-2 mb-6 p-4 bg-gray-100 rounded-lg">
            <span className="text-sm font-semibold text-gray-500 flex items-center mr-2">Filters:</span>

            <Button
                variant={isAll ? 'primary' : 'secondary'}
                onClick={() => onToggleCategory('all')}
                className="text-sm px-3 py-1"
            >
                All
            </Button>

            {categories.map(cat => {
                const isSelected = selectedCategoryIds.has(cat.id);
                return (
                    <div key={cat.id} className="relative group">
                        <Button
                            variant={isSelected ? 'primary' : 'secondary'}
                            onClick={() => onToggleCategory(cat.id)}
                            className={`text-sm px-3 py-1 flex items-center gap-2 ${isSelected ? 'pl-2' : ''}`}
                        >
                            {cat.thumbnail_url && (
                                <img
                                    src={cat.thumbnail_url}
                                    alt=""
                                    className="w-6 h-6 rounded-full object-cover border border-white/50"
                                />
                            )}
                            {cat.name}
                        </Button>
                    </div>
                );
            })}
        </div>
    );
};
