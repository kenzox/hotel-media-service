import React from 'react';
import { Button } from '../common/Button';
import type { CategoryRecord } from '../../types';

interface FilterBarProps {
    categories: CategoryRecord[];
    selectedCategory: string | 'all';
    onSelectCategory: (id: string | 'all') => void;
    // We can add tags later
}

export const FilterBar: React.FC<FilterBarProps> = ({ categories, selectedCategory, onSelectCategory }) => {
    return (
        <div className="flex flex-wrap gap-2 mb-6 p-4 bg-gray-100 rounded-lg">
            <span className="text-sm font-semibold text-gray-500 flex items-center mr-2">Filters:</span>

            <Button
                variant={selectedCategory === 'all' ? 'primary' : 'secondary'}
                onClick={() => onSelectCategory('all')}
                className="text-sm px-3 py-1"
            >
                All
            </Button>

            {categories.map(cat => (
                <div key={cat.id} className="relative group">
                    <Button
                        variant={selectedCategory === cat.id ? 'primary' : 'secondary'}
                        onClick={() => onSelectCategory(cat.id)}
                        className={`text-sm px-3 py-1 flex items-center gap-2 ${selectedCategory === cat.id ? 'pl-2' : ''}`}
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
            ))}
        </div>
    );
};
