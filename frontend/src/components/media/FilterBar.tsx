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
        <div className="flex flex-wrap items-center justify-center mb-6">
            <div className="inline-flex shadow-sm rounded-md" role="group">
                <button
                    onClick={() => onToggleCategory('all')}
                    className={`
                        px-6 py-3 text-sm font-medium border border-gray-300 rounded-l-lg
                        transition-colors duration-200 focus:z-10 focus:ring-2 focus:ring-indigo-500
                        ${isAll
                            ? 'bg-gray-800 text-white border-gray-800'
                            : 'bg-white text-gray-700 hover:bg-gray-50'
                        }
                    `}
                >
                    All
                </button>

                {categories.map((cat, index) => {
                    const isSelected = selectedCategoryIds.has(cat.id);
                    const isLast = index === categories.length - 1;

                    return (
                        <button
                            key={cat.id}
                            onClick={() => onToggleCategory(cat.id)}
                            className={`
                                px-4 py-3 text-sm font-medium border-t border-b border-r border-gray-300
                                transition-colors duration-200 focus:z-10 focus:ring-2 focus:ring-indigo-500
                                flex items-center gap-2
                                ${isLast ? 'rounded-r-lg' : ''}
                                ${isSelected
                                    ? 'bg-gray-800 text-white border-gray-800'
                                    : 'bg-white text-gray-700 hover:bg-gray-50'
                                }
                            `}
                        >
                            {cat.thumbnail_url && (
                                <img
                                    src={cat.thumbnail_url}
                                    alt=""
                                    className="w-5 h-5 rounded-full object-cover border border-white/50"
                                />
                            )}
                            {cat.name}
                        </button>
                    );
                })}
            </div>
        </div>
    );
};
