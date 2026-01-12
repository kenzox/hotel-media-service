
import React, { useState, useRef } from 'react';
import { Button } from '../common/Button';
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

    const pendingCount = files.filter(f => f.status === 'pending').length;
    const successCount = files.filter(f => f.status === 'success').length;
    const errorCount = files.filter(f => f.status === 'error').length;

    return (
        <div
            className={`bg-white p-6 rounded-xl shadow-sm mb-6 border-2 border-dashed transition-colors duration-200
                ${isDragOver ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200 hover:border-indigo-200'}`}
            onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
        >
            <div className="flex justify-between items-start mb-4">
                <h3 className="text-lg font-bold text-gray-800">Upload Media</h3>
                <span className="text-[10px] bg-green-100 text-green-700 px-2 py-1 rounded-full font-medium border border-green-200">
                    Auto-optimized for Web
                </span>
            </div>

            {/* Merged Category Toggles */}
            {categories.length > 0 && onToggleUploadCategory && (
                <div className="mb-4 bg-gray-50 p-3 rounded-lg border border-gray-100">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                        Add to Categories
                    </p>
                    <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto custom-scrollbar">
                        {categories.map(cat => (
                            <label
                                key={cat.id}
                                className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-md border text-xs font-medium cursor-pointer select-none transition-all
                                ${uploadCategoryIds.has(cat.id)
                                        ? 'bg-indigo-600 border-indigo-600 text-white'
                                        : 'bg-white border-gray-200 text-gray-600 hover:border-indigo-300'
                                    }`}
                            >
                                <input
                                    type="checkbox"
                                    className="hidden"
                                    checked={uploadCategoryIds.has(cat.id)}
                                    onChange={() => onToggleUploadCategory(cat.id)}
                                />
                                <span>{cat.name}</span>
                            </label>
                        ))}
                    </div>
                    <p className="text-[10px] text-gray-400 mt-1 italic">
                        {uploadCategoryIds.size === 0 ? "Uploading to 'Uncategorized'" : `${uploadCategoryIds.size} categories selected`}
                    </p>
                </div>
            )}

            <div className="flex flex-col items-center gap-4 py-6 border-2 border-dashed border-gray-100 rounded-lg bg-white/50">
                <div className="text-center">
                    <p className="text-sm font-medium text-gray-700">Drag & drop files here</p>
                    <p className="text-xs text-gray-400 mt-1">or click to browse</p>
                </div>

                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFileChange}
                    className="hidden"
                />

                <div className="flex gap-2">
                    <Button
                        variant="secondary"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploading}
                    >
                        Browse Files
                    </Button>
                    {files.length > 0 && (
                        <Button
                            onClick={handleUpload}
                            disabled={isUploading || pendingCount === 0}
                            isLoading={isUploading}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white"
                        >
                            {isUploading ? 'Uploading...' : `Upload ${pendingCount} Files`}
                        </Button>
                    )}
                </div>
            </div>

            {/* File List */}
            {files.length > 0 && (
                <div className="mt-4 border rounded-lg overflow-hidden max-h-48 overflow-y-auto">
                    <table className="min-w-full divide-y divide-gray-100">
                        <tbody className="bg-white divide-y divide-gray-50">
                            {files.map((item, index) => (
                                <tr key={index}>
                                    <td className="px-3 py-2 text-xs text-gray-700 truncate max-w-[120px]">{item.file.name}</td>
                                    <td className="px-3 py-2 text-xs text-gray-400">{(item.file.size / 1024).toFixed(0)} KB</td>
                                    <td className="px-3 py-2 text-xs text-right font-medium">
                                        {item.status === 'pending' && <span className="text-gray-400">Wait</span>}
                                        {item.status === 'uploading' && <span className="text-blue-500">Up...</span>}
                                        {item.status === 'success' && <span className="text-green-500">Done</span>}
                                        {item.status === 'error' && (
                                            <div className="flex flex-col items-end">
                                                <span className="text-red-600 font-bold text-xs">Failed</span>
                                                <span className="text-[10px] text-red-500 text-right w-full leading-tight" title={item.error}>
                                                    {item.error}
                                                </span>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {(successCount > 0 || errorCount > 0) && !isUploading && (
                <div className="mt-2 text-xs text-right">
                    {successCount > 0 && <span className="text-green-600 mr-2">{successCount} success</span>}
                    {errorCount > 0 && <span className="text-red-600">{errorCount} failed</span>}
                </div>
            )}
        </div>
    );
};
