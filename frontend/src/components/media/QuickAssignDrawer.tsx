import React, { useState } from 'react';
import type { CategoryRecord } from '../../types';

interface QuickAssignDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    categories: CategoryRecord[];
    onAssign: (categoryId: string) => void;
    onMove: (categoryId: string | null) => void;
    onTag: (tag: string) => void;
    onDelete: () => void;
    selectedCount: number;
}

export const QuickAssignDrawer: React.FC<QuickAssignDrawerProps> = ({
    isOpen,
    onClose,
    categories,
    onAssign,
    onMove,
    onTag,
    onDelete,
    selectedCount
}) => {
    const [action, setAction] = useState<'assign' | 'move' | 'tag' | null>(null);
    const [searchTerm, setSearchTerm] = useState('');

    if (!isOpen) return null;

    const filteredCategories = categories.filter(c =>
        c.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const renderActionContent = () => {
        if (!action) {
            return (
                <div className="grid grid-cols-4 gap-4 py-4">
                    <button onClick={() => setAction('assign')} className="flex flex-col items-center gap-2 p-2 hover:bg-gray-50 rounded-xl transition-colors">
                        <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                        </div>
                        <span className="text-xs font-medium text-gray-700">Add to Cat</span>
                    </button>
                    <button onClick={() => setAction('move')} className="flex flex-col items-center gap-2 p-2 hover:bg-gray-50 rounded-xl transition-colors">
                        <div className="w-12 h-12 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>
                        </div>
                        <span className="text-xs font-medium text-gray-700">Move</span>
                    </button>
                    <button onClick={() => setAction('tag')} className="flex flex-col items-center gap-2 p-2 hover:bg-gray-50 rounded-xl transition-colors">
                        <div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" /></svg>
                        </div>
                        <span className="text-xs font-medium text-gray-700">Tag</span>
                    </button>
                    <button onClick={onDelete} className="flex flex-col items-center gap-2 p-2 hover:bg-red-50 rounded-xl transition-colors">
                        <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </div>
                        <span className="text-xs font-medium text-gray-700">Delete</span>
                    </button>
                </div>
            );
        }

        if (action === 'tag') {
            return (
                <div className="py-4">
                    <p className="text-sm font-medium mb-3 text-gray-700">Add Tag to selected items:</p>
                    <form onSubmit={(e) => {
                        e.preventDefault();
                        const tag = searchTerm;
                        if (tag) onTag(tag);
                        setSearchTerm('');
                        setAction(null);
                    }} className="flex gap-2">
                        <input
                            autoFocus
                            type="text"
                            className="flex-1 bg-gray-100 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                            placeholder="Enter tag name..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                        />
                        <button type="submit" className="bg-brand-600 text-white px-4 py-2 rounded-lg text-sm font-bold">Add</button>
                    </form>
                </div>
            )
        }

        return (
            <div className="py-2">
                <input
                    type="text"
                    placeholder="Search categories..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-gray-100 border-none rounded-xl py-3 px-4 text-sm focus:ring-2 focus:ring-brand-500/20 text-gray-700 mb-4 outline-none"
                />
                <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto">
                    {action === 'move' && (
                        <button
                            onClick={() => onMove(null)} // Uncategorized
                            className="px-4 py-2 rounded-full text-sm font-medium bg-gray-100 text-gray-700 hover:bg-orange-100 hover:text-orange-700 border border-transparent"
                        >
                            Uncategorized
                        </button>
                    )}
                    {filteredCategories.map(cat => (
                        <button
                            key={cat.id}
                            onClick={() => action === 'assign' ? onAssign(cat.id) : onMove(cat.id)}
                            className="px-4 py-2 rounded-full text-sm font-medium bg-gray-100 text-gray-700 hover:bg-brand-50 hover:text-brand-700 border border-transparent hover:border-brand-200"
                        >
                            {cat.name}
                        </button>
                    ))}
                </div>
            </div>
        );
    };

    return (
        <div className="fixed inset-x-0 bottom-0 z-50 flex justify-center pointer-events-none pb-4">
            {/* Drawer Content */}
            <div className="pointer-events-auto relative bg-white/90 backdrop-blur-md shadow-2xl rounded-2xl w-full max-w-2xl border border-gray-200 animate-slide-up mx-4">
                <div className="p-4">
                    <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                            {action && (
                                <button onClick={() => { setAction(null); setSearchTerm(''); }} className="p-1 rounded-full hover:bg-gray-200">
                                    <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                                </button>
                            )}
                            <div>
                                <h3 className="text-lg font-bold text-gray-900">
                                    {action === 'assign' ? 'Add to Category' :
                                        action === 'move' ? 'Move to Category' :
                                            action === 'tag' ? 'Add Tag' :
                                                `${selectedCount} Selected`}
                                </h3>
                            </div>
                        </div>
                        <button onClick={onClose} className="text-xs font-bold text-gray-500 hover:text-gray-900 uppercase tracking-wide bg-gray-100 px-3 py-1 rounded-full">
                            Close
                        </button>
                    </div>

                    {renderActionContent()}
                </div>
            </div>
        </div>
    );
};
