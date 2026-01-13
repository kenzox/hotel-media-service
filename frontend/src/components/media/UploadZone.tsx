
import React, { useState, useRef } from 'react';
import type { CategoryRecord } from '../../types';

interface UploadResult {
    success: boolean;
    error?: any;
}

interface UploadZoneProps {
    onUploadConfig: (file: File) => Promise<UploadResult>;
    onUploadComplete?: () => void;
    // New Props for Merged Toggles
    categories?: CategoryRecord[];
    uploadCategoryIds?: Set<string>;
    onToggleUploadCategory?: (id: string) => void;
}

interface FileStatus {
    file: File;
    status: 'pending' | 'uploading' | 'success' | 'error';
    error?: string;
}

export const UploadZone: React.FC<UploadZoneProps> = ({
    onUploadConfig,
    onUploadComplete,
    categories = [],
    uploadCategoryIds = new Set(),
    onToggleUploadCategory
}) => {
    const [files, setFiles] = useState<FileStatus[]>([]);
    const [isUploading, setIsUploading] = useState(false);
    const [isDragOver, setIsDragOver] = useState(false);
    const [isBatchCategorizationEnabled, setIsBatchCategorizationEnabled] = useState(true);
    const [categorySearch, setCategorySearch] = useState('');
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileSelect = (newFilesList: File[]) => {
        if (newFilesList.length > 0) {
            const newFileStatuses = newFilesList.map(file => ({
                file,
                status: 'pending' as const
            }));
            setFiles(prev => [...prev, ...newFileStatuses]);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            handleFileSelect(Array.from(e.target.files));
        }
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragOver(false);
        if (e.dataTransfer.files) {
            handleFileSelect(Array.from(e.dataTransfer.files));
        }
    };

    const handleUpload = async () => {
        if (files.filter(f => f.status !== 'success').length === 0) return;

        setIsUploading(true);
        const currentFiles = [...files];

        for (let i = 0; i < currentFiles.length; i++) {
            if (currentFiles[i].status === 'success') continue;

            currentFiles[i] = { ...currentFiles[i], status: 'uploading' };
            setFiles([...currentFiles]);

            try {
                const result = await onUploadConfig(currentFiles[i].file);
                if (result.success) {
                    currentFiles[i] = { ...currentFiles[i], status: 'success' };
                } else {
                    currentFiles[i] = { ...currentFiles[i], status: 'error', error: `Failed: ${result.error || 'Err'}` };
                }
            } catch (err: any) {
                currentFiles[i] = { ...currentFiles[i], status: 'error', error: 'Error' };
            }
            setFiles([...currentFiles]);
        }

        setIsUploading(false);
        if (onUploadComplete) onUploadComplete();
    };

    const handleRemoveFile = (index: number) => {
        setFiles(prev => prev.filter((_, i) => i !== index));
    };

    const filteredCategories = categories.filter(c =>
        c.name.toLowerCase().includes(categorySearch.toLowerCase())
    );

    const pendingCount = files.filter(f => f.status === 'pending').length;

    return (
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
            {/* Header Section */}
            <div className="bg-brand-50/50 p-6 border-b border-gray-100 flex justify-between items-center">
                <h2 className="text-lg font-bold text-gray-900">
                    Bulk Upload
                </h2>
                {pendingCount > 0 && (
                    <span className="bg-brand-100 text-brand-700 text-xs px-2 py-1 rounded-full font-bold">
                        {pendingCount} Pending
                    </span>
                )}
            </div>

            <div className="p-6 space-y-8">
                {/* Drop Zone */}
                <div
                    className={`
                        relative overflow-hidden rounded-2xl transition-all duration-300
                        h-48 flex flex-col items-center justify-center text-center
                        border-2 border-dashed group
                        ${isDragOver
                            ? 'bg-brand-50 border-brand-500 scale-[1.01]'
                            : 'bg-gray-50 border-gray-200 hover:border-brand-300 hover:bg-brand-50/30'
                        }
                    `}
                    onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                    onDragLeave={() => setIsDragOver(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                >
                    <div className="z-10 pointer-events-none transition-transform group-hover:scale-105 duration-300">
                        <div className="flex justify-center mb-3 text-gray-400 group-hover:text-brand-500 transition-colors">
                            <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                            </svg>
                        </div>
                        <p className="text-sm font-medium text-gray-600">Drag files here or click to upload</p>
                    </div>

                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleFileChange}
                        className="hidden"
                    />
                </div>

                {/* Batch Categorization - Integrated */}
                {onToggleUploadCategory && categories.length > 0 && (
                    <div>
                        <div className="flex justify-between items-center mb-3">
                            <div className="flex items-center gap-2">
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                        type="checkbox"
                                        className="sr-only peer"
                                        checked={isBatchCategorizationEnabled}
                                        onChange={(e) => setIsBatchCategorizationEnabled(e.target.checked)}
                                    />
                                    <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-brand-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-brand-600"></div>
                                </label>
                                <span className="text-sm font-medium text-gray-700">Auto-assign Categories</span>
                            </div>
                        </div>

                        {isBatchCategorizationEnabled && (
                            <div className="animate-fade-in bg-gray-50 rounded-xl p-4 border border-gray-100">
                                <input
                                    type="text"
                                    placeholder="Search categories..."
                                    value={categorySearch}
                                    onChange={(e) => setCategorySearch(e.target.value)}
                                    className="w-full bg-white border border-gray-200 rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 mb-3"
                                />
                                <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto custom-scrollbar">
                                    {filteredCategories.map(cat => (
                                        <button
                                            key={cat.id}
                                            onClick={() => onToggleUploadCategory(cat.id)}
                                            className={`
                                                px-2.5 py-1 rounded-md text-xs font-medium transition-all
                                                ${uploadCategoryIds.has(cat.id)
                                                    ? 'bg-brand-500 text-white shadow-sm'
                                                    : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-300'
                                                }
                                            `}
                                        >
                                            {cat.name}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Active Uploads List */}
                {files.length > 0 && (
                    <div className="border-t border-gray-100 pt-6">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-sm font-bold text-gray-900">Upload Queue ({files.length})</h3>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setFiles([])}
                                    className="text-gray-400 hover:text-gray-600 text-xs font-medium px-2 py-1"
                                >
                                    Clear
                                </button>
                                {pendingCount > 0 && !isUploading && (
                                    <button
                                        onClick={handleUpload}
                                        className="bg-brand-600 hover:bg-brand-700 text-white text-xs px-4 py-1.5 rounded-lg font-bold shadow-sm transition-transform active:scale-95"
                                    >
                                        Start Upload
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="space-y-2 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
                            {files.map((item, index) => (
                                <div key={index} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg group transition-colors">
                                    <div className="w-10 h-10 bg-gray-100 rounded-md overflow-hidden flex-shrink-0 relative">
                                        <img
                                            src={URL.createObjectURL(item.file)}
                                            alt=""
                                            className="w-full h-full object-cover"
                                            onLoad={(e) => URL.revokeObjectURL((e.target as HTMLImageElement).src)}
                                        />
                                        {item.status === 'success' && (
                                            <div className="absolute inset-0 bg-green-500/20 flex items-center justify-center">
                                                <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                                            </div>
                                        )}
                                        {item.status === 'error' && (
                                            <div className="absolute inset-0 bg-red-500/20 flex items-center justify-center">
                                                <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between">
                                            <p className="text-xs font-medium text-gray-700 truncate max-w-[150px]">{item.file.name}</p>
                                            <span className="text-[10px] text-gray-400">{(item.file.size / 1024 / 1024).toFixed(1)} MB</span>
                                        </div>
                                        <div className="h-1 bg-gray-100 rounded-full mt-1.5 overflow-hidden">
                                            <div
                                                className={`h-full rounded-full transition-all duration-300 ${item.status === 'success' ? 'bg-green-500 w-full' :
                                                        item.status === 'error' ? 'bg-red-500 w-full' :
                                                            item.status === 'uploading' ? 'bg-brand-500 w-2/3 animate-pulse' :
                                                                'bg-gray-200 w-0'
                                                    }`}
                                            />
                                        </div>
                                        {item.status === 'error' && (
                                            <p className="text-[10px] text-red-500 mt-0.5">{item.error}</p>
                                        )}
                                    </div>
                                    {item.status !== 'uploading' && (
                                        <button
                                            onClick={() => handleRemoveFile(index)}
                                            className="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all p-1"
                                        >
                                            ×
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
