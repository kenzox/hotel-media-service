import React, { useState } from 'react';
import type { CategoryRecord } from '../../types';


interface CategoryManagerProps {
    categories: CategoryRecord[];
    onAddCategory: (name: string) => Promise<boolean>;
    onDeleteCategory: (id: string) => void;
}

export const CategoryManager: React.FC<CategoryManagerProps> = ({ categories, onAddCategory, onDeleteCategory }) => {
    const [newCatName, setNewCatName] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newCatName.trim()) return;

        setIsSubmitting(true);
        const success = await onAddCategory(newCatName);
        setIsSubmitting(false);

        if (success) {
            setNewCatName('');
        }
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold text-gray-800">Categories</h3>
            </div>

            <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                    {categories.map(c => (
                        <div key={c.id} className="flex items-center bg-gray-50 border border-gray-200 px-3 py-1 rounded-full gap-2">
                            <span className="text-sm font-medium text-gray-700">{c.name}</span>
                            <button
                                onClick={() => onDeleteCategory(c.id)}
                                className="text-gray-400 hover:text-red-500 font-bold leading-none w-5 h-5 flex items-center justify-center rounded-full hover:bg-red-50 transition-colors"
                                title="Delete Category"
                            >
                                ×
                            </button>
                        </div>
                    ))}
                </div>

                <form onSubmit={handleSubmit} className="flex gap-2 items-center mt-4">
                    <input
                        type="text"
                        value={newCatName}
                        onChange={(e) => setNewCatName(e.target.value)}
                        className="flex-1 bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none transition-all"
                        placeholder="New category..."
                    />
                    <button
                        type="submit"
                        disabled={!newCatName.trim() || isSubmitting}
                        className="bg-brand-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-brand-700 disabled:opacity-50 transition-colors"
                    >
                        Add
                    </button>
                </form>
            </div>
        </div>
    );
};
