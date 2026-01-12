export interface ImageRecord {
    id: string;
    hotel_id: string;
    // category_id: string | null; // Deprecated
    tags: string[] | null;
    storage_path: string;
    public_url: string;
    display_order: number;
    created_at?: string;
    metadata?: {
        width: number;
        height: number;
        format: string;
        size: number;
        [key: string]: any;
    };
    categories?: {
        id: string;
        name: string;
        display_order: number;
    }[];
}

export interface CategoryRecord {
    id: string;
    hotel_id: string;
    name: string;
    thumbnail_url: string | null;
    display_order: number;
    created_at?: string;
}

export interface UploadResponse {
    id: string;
    public_url: string;
    storage_path: string;
}

export interface ErrorResponse {
    error: string;
    details?: string;
}
