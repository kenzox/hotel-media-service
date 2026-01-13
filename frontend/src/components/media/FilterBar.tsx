import React from 'react';
import type { CategoryRecord } from '../../types';

interface FilterBarProps {
    categories: CategoryRecord[];
    selectedCategoryIds: Set<string>;
    onToggleCategory: (id: string) => void;
}

export const FilterBar: React.FC<FilterBarProps> = ({ categories, selectedCategoryIds, onToggleCategory }) => {
    return (
        <div className="flex flex-wrap gap-2 mb-6 justify-center">
            <div className="inline-flex rounded-md shadow-sm" role="group">
                <button
                    onClick={() => onToggleCategory('all')}
                    className={`
                        px-4 py-2 text-sm font-medium border first:rounded-l-lg
                        ${selectedCategoryIds.has('all')
                            ? 'bg-brand-600 text-white border-brand-600 z-10'
                            : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                        }
                    `}
                >
                    All
                </button>

                {categories.map((category) => (
                    <button
                        key={category.id}
                        onClick={() => onToggleCategory(category.id)}
                        className={`
                            px-4 py-2 text-sm font-medium border -ml-px flex items-center gap-2
                            ${selectedCategoryIds.has(category.id)
                                ? 'bg-brand-600 text-white border-brand-600 z-10'
                                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                            }
                        `}
                    >
                        {category.thumbnail_url && (
                            <img
                                src={category.thumbnail_url}
                                alt=""
                                className="w-5 h-5 rounded-full object-cover border border-white/50"
                            />
                        )}
                        {category.name}
                    </button>
                ))}

                <button
                    onClick={() => onToggleCategory('uncategorized')}
                    className={`
                        px-4 py-2 text-sm font-medium border -ml-px last:rounded-r-lg
                        ${selectedCategoryIds.has('uncategorized')
                            ? 'bg-brand-600 text-white border-brand-600 z-10'
                            : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                        }
                    `}
                >
                    Uncategorized
                </button>
            </div>
        </div>
    );
};
