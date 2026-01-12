import React, { useState } from 'react';
import { Button } from '../common/Button';
import type { CategoryRecord } from '../../types';


interface CategoryManagerProps {
    categories: CategoryRecord[];
    onAddCategory: (name: string) => Promise<boolean>;
    onDeleteCategory: (id: string) => void;
}

export const CategoryManager: React.FC<CategoryManagerProps> = ({ categories, onAddCategory, onDeleteCategory }) => {
    const [isOpen, setIsOpen] = useState(false);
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
            setIsOpen(false);
        }
    };

    return (
        <div className="mb-4">
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-gray-800">Categories</h3>
                <Button onClick={() => setIsOpen(!isOpen)} variant="secondary" className="text-sm px-4 py-2 border border-gray-300 shadow-sm hover:shadow-md transition-all">
                    {isOpen ? 'Close' : 'Manage Categories'}
                </Button>
            </div>

            {isOpen && (
                <div className="p-4 border rounded bg-white shadow-sm mb-4 animate-fade-in">
                    <div className="mb-4">
                        <h4 className="text-sm font-bold mb-2">Existing Categories</h4>
                        {categories.length === 0 ? (
                            <p className="text-xs text-gray-500 italic">No categories yet.</p>
                        ) : (
                            <div className="flex flex-wrap gap-2">
                                {categories.map(c => (
                                    <div key={c.id} className="flex items-center bg-indigo-100 text-indigo-800 px-2 py-1 rounded gap-2">
                                        <span className="text-xs">{c.name}</span>
                                        <button
                                            onClick={() => onDeleteCategory(c.id)}
                                            className="text-indigo-400 hover:text-red-500 font-bold leading-none"
                                            title="Delete Category"
                                        >
                                            ×
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <form onSubmit={handleSubmit} className="flex gap-2 items-end">
                        <div className="flex-1">
                            <label className="block text-xs text-gray-600 mb-1">New Category Name</label>
                            <input
                                type="text"
                                value={newCatName}
                                onChange={(e) => setNewCatName(e.target.value)}
                                className="w-full border rounded px-2 py-1 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                placeholder="e.g. Lobby, Rooms..."
                            />
                        </div>
                        <Button type="submit" disabled={!newCatName.trim()} isLoading={isSubmitting}>
                            Add
                        </Button>
                    </form>
                </div>
            )}
        </div>
    );
};
