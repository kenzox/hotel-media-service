import React, { useState } from 'react';
import { Button } from '../common/Button';


interface UploadResult {
    success: boolean;
    error?: any;
}

interface UploadZoneProps {
    onUploadConfig: (file: File) => Promise<UploadResult>;
    onUploadComplete?: () => void;
}

interface FileStatus {
    file: File;
    status: 'pending' | 'uploading' | 'success' | 'error';
    error?: string;
}

export const UploadZone: React.FC<UploadZoneProps> = ({ onUploadConfig, onUploadComplete }) => {
    const [files, setFiles] = useState<FileStatus[]>([]);
    const [isUploading, setIsUploading] = useState(false);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            const newFiles = Array.from(e.target.files).map(file => ({
                file,
                status: 'pending' as const
            }));
            setFiles(newFiles);
        }
    };

    const handleUpload = async () => {
        if (files.length === 0) return;

        setIsUploading(true);

        const newFiles = [...files];

        for (let i = 0; i < newFiles.length; i++) {
            if (newFiles[i].status === 'success') continue;

            // Update status to uploading
            newFiles[i] = { ...newFiles[i], status: 'uploading' };
            setFiles([...newFiles]);

            try {
                const result = await onUploadConfig(newFiles[i].file);
                if (result.success) {
                    newFiles[i] = { ...newFiles[i], status: 'success' };
                } else {
                    newFiles[i] = { ...newFiles[i], status: 'error', error: 'Upload failed' };
                }
            } catch (err: any) {
                newFiles[i] = { ...newFiles[i], status: 'error', error: err.message || 'Error' };
            }
            // Update state after each upload
            setFiles([...newFiles]);
        }

        setIsUploading(false);
        if (onUploadComplete) onUploadComplete();
    };

    const pendingCount = files.filter(f => f.status === 'pending').length;
    const successCount = files.filter(f => f.status === 'success').length;

    return (
        <div className="bg-white p-6 rounded-lg shadow-md mb-6 border-dashed border-2 border-gray-300">
            <h3 className="text-lg font-semibold mb-4 text-gray-700">Upload New Media</h3>

            <div className="flex flex-col gap-4">
                <div className="flex flex-col sm:flex-row gap-4 items-center">
                    <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleFileChange}
                        disabled={isUploading}
                        className="block w-full text-sm text-gray-500
                            file:mr-4 file:py-2 file:px-4
                            file:rounded-full file:border-0
                            file:text-sm file:font-semibold
                            file:bg-indigo-50 file:text-indigo-700
                            hover:file:bg-indigo-100 disabled:opacity-50"
                    />
                    <Button
                        onClick={handleUpload}
                        disabled={files.length === 0 || isUploading || pendingCount === 0}
                        isLoading={isUploading}
                    >
                        {files.length > 0 ? (isUploading ? 'Uploading...' : 'Start Upload') : 'Select Images'}
                    </Button>
                </div>

                {/* File List and Status */}
                {files.length > 0 && (
                    <div className="mt-4 border rounded-md overflow-hidden max-h-60 overflow-y-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">File</th>
                                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Size</th>
                                    <th className="px-3 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {files.map((item, index) => (
                                    <tr key={index}>
                                        <td className="px-3 py-2 text-sm text-gray-900 truncate max-w-[150px]">{item.file.name}</td>
                                        <td className="px-3 py-2 text-sm text-gray-500">{(item.file.size / 1024).toFixed(0)} KB</td>
                                        <td className="px-3 py-2 text-sm text-right">
                                            {item.status === 'pending' && <span className="text-gray-400">Pending</span>}
                                            {item.status === 'uploading' && <span className="text-blue-600 animate-pulse">Uploading...</span>}
                                            {item.status === 'success' && <span className="text-green-600 font-medium">Completed</span>}
                                            {item.status === 'error' && <span className="text-red-600 text-xs">{item.error}</span>}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {successCount > 0 && !isUploading && (
                    <div className="text-xs text-green-600 text-right">
                        {successCount} files uploaded successfully.
                    </div>
                )}
            </div>
        </div>
    );
};
