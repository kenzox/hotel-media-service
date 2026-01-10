import { Response } from 'express';
import sharp from 'sharp';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import supabase from '../config/supabase';
import { AuthenticatedRequest } from '../middleware/authMiddleware';

interface ImageRecord {
    id: string;
    hotel_id: string;
    category_id: string | null;
    storage_path: string;
    public_url: string;
    display_order: number;
    created_at?: string;
    tags?: string[];
    metadata?: Record<string, any>;
}



export const getImages = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const hotel_id = req.user?.id;
    if (!hotel_id) {
        res.status(401).json({ error: 'User could not be authenticated' });
        return;
    }

    try {
        const { data, error } = await supabase
            .from('images')
            .select('*')
            .eq('hotel_id', hotel_id)
            .order('display_order', { ascending: true });

        if (error) {
            console.error('Error Fetching Images:', error);
            res.status(500).json({ error: 'Could not fetch images', details: error.message });
            return;
        }

        res.status(200).json(data);
    } catch (err: any) {
        console.error('Unexpected Error Fetching Images:', err);
        res.status(500).json({
            error: 'Internal Server Error (Could not list images)',
            details: err.message || JSON.stringify(err)
        });
    }
};

export const uploadImage = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.file || !req.user) {
        res.status(400).json({ error: 'No file uploaded or user session missing' });
        return;
    }

    const { category_id, tags } = req.body;
    const hotel_id = req.user.id;
    let parsedTags: string[] = [];

    if (tags) {
        try {
            parsedTags = JSON.parse(tags);
        } catch (e) {
            // If it's single string or direct array from some clients
            parsedTags = Array.isArray(tags) ? tags : [tags];
        }
    }

    // Generate safe filename using UUID
    const safeFilename = `${uuidv4()}.webp`;

    let categoryName = 'uncategorized';

    try {
        if (category_id) {
            const { data: catData } = await supabase
                .from('categories')
                .select('name')
                .eq('id', category_id)
                .eq('hotel_id', hotel_id)
                .single();

            if (catData) {
                categoryName = catData.name;
            }
        }

        const safeCategoryName = categoryName.replace(/[^a-zA-Z0-9-_]/g, '_');
        const storagePath = `${hotel_id}/${safeCategoryName}/${safeFilename}`;


        // 1. Optimize Image
        let buffer: Buffer;

        const imagePipeline = sharp(req.file.buffer)
            .rotate() // Auto-rotate based on EXIF
            .resize({ width: 2000, withoutEnlargement: true })
            .webp({ quality: 80 });

        buffer = await imagePipeline.toBuffer();

        const meta = await sharp(buffer).metadata();

        // Generate basic metadata object
        const imageMetadata = {
            width: meta.width,
            height: meta.height,
            format: meta.format,
            size: meta.size,
            original_name: req.file.originalname,
            mimetype: req.file.mimetype
        };

        // 2. Upload to Storage (Moved inside try block scope to access buffer/meta easily)
        const { error: storageError } = await supabase.storage
            .from('hotel-media')
            .upload(storagePath, buffer, {
                contentType: 'image/webp',
                upsert: false
            });

        if (storageError) {
            console.error('Storage Upload Error:', storageError);
            res.status(500).json({ error: 'File could not be uploaded to storage', details: storageError.message });
            return;
        }

        // 3. Insert into Database
        const publicUrlData = supabase.storage.from('hotel-media').getPublicUrl(storagePath);

        // Find max display_order
        const { data: maxOrderData } = await supabase
            .from('images')
            .select('display_order')
            .eq('hotel_id', hotel_id)
            .eq('category_id', category_id || null) // Use 'is' null if Supabase supports it, but .eq works for null in some versions or we might need filter
            .order('display_order', { ascending: false })
            .limit(1)
            .single();

        const nextOrder = (maxOrderData?.display_order ?? 0) + 1;

        // Type-safe insertion
        const newImage: Partial<ImageRecord> = {
            hotel_id: hotel_id,
            category_id: category_id || null,
            storage_path: storagePath,
            public_url: publicUrlData.data.publicUrl,
            display_order: nextOrder,
            tags: parsedTags,
            metadata: imageMetadata
        };

        const { data: dbData, error: dbError } = await supabase
            .from('images')
            .insert(newImage)
            .select()
            .single();

        if (dbError) {
            console.error('Database Insert Error:', dbError);

            // ROLLBACK - Remove from Storage
            const { error: deleteError } = await supabase.storage
                .from('hotel-media')
                .remove([storagePath]);

            if (deleteError) {
                console.error('Rollback Failed:', deleteError);
            }

            res.status(500).json({ error: 'Could not save metadata, operation rolled back', details: dbError.message });
            return;
        }

        res.status(201).json(dbData);

    } catch (err: any) {
        console.error('Unexpected Upload Error:', err);
        res.status(500).json({
            error: 'Internal Server Error (Could not upload image)',
            details: err.message || JSON.stringify(err)
        });
    }
};

export const deleteImage = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { id } = req.params;
    const hotel_id = req.user?.id;

    if (!hotel_id) {
        res.status(401).json({ error: 'User could not be authenticated' });
        return;
    }

    try {
        // 1. Get image details
        const { data: image, error: fetchError } = await supabase
            .from('images')
            .select('*')
            .eq('id', id)
            .eq('hotel_id', hotel_id)
            .single();

        if (fetchError || !image) {
            res.status(404).json({ error: 'Image not found' });
            return;
        }

        // 2. Remove from Storage
        const { error: storageError } = await supabase.storage
            .from('hotel-media')
            .remove([image.storage_path]);

        if (storageError) {
            console.warn('Storage deletion failed, but continuing to delete from database:', storageError);
            res.status(500).json({ error: 'File could not be deleted from storage' });
            return;
        }

        // 3. Remove from Database
        const { error: dbError } = await supabase
            .from('images')
            .delete()
            .eq('id', id);

        if (dbError) {
            res.status(500).json({ error: 'Could not delete database record' });
            return;
        }

        res.status(200).json({ message: 'Image successfully deleted' });

    } catch (err: any) {
        console.error('Delete Operation Error:', err);
        res.status(500).json({
            error: 'Internal Server Error (Could not delete image)',
            details: err.message || JSON.stringify(err)
        });
    }
}

export const bulkDeleteImages = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { ids } = req.body;
    const hotel_id = req.user?.id;

    if (!hotel_id) {
        res.status(401).json({ error: 'User could not be authenticated' });
        return;
    }

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
        res.status(400).json({ error: 'No image IDs specified for deletion' });
        return;
    }

    try {
        // 1. Get storage paths
        const { data: images, error: fetchError } = await supabase
            .from('images')
            .select('id, storage_path')
            .in('id', ids)
            .eq('hotel_id', hotel_id);

        if (fetchError || !images || images.length === 0) {
            res.status(404).json({ error: 'Images not found' });
            return;
        }

        const storagePaths = images.map(img => img.storage_path);

        // 2. Remove from Storage
        const { error: storageError } = await supabase.storage
            .from('hotel-media')
            .remove(storagePaths);

        if (storageError) {
            console.warn('Bulk storage deletion error:', storageError);
            // Continue to delete from DB
        }

        // 3. Remove from Database
        const { error: dbError } = await supabase
            .from('images')
            .delete()
            .in('id', ids)
            .eq('hotel_id', hotel_id);

        if (dbError) {
            res.status(500).json({ error: 'Could not delete database records' });
            return;
        }

        res.status(200).json({ message: `${ids.length} images successfully deleted` });

    } catch (err: any) {
        console.error('Bulk Delete Error:', err);
        res.status(500).json({
            error: 'Internal Server Error (Bulk Delete Failed)',
            details: err.message || JSON.stringify(err)
        });
    }
};

export const bulkUpdateImages = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { ids, updates } = req.body;
    const hotel_id = req.user?.id;

    if (!hotel_id) {
        res.status(401).json({ error: 'User could not be authenticated' });
        return;
    }

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
        res.status(400).json({ error: 'No image IDs specified for update' });
        return;
    }

    if (!updates) {
        res.status(400).json({ error: 'Update data missing' });
        return;
    }

    // Explicitly allow tags update
    const allowedUpdates: any = {};
    if (updates.category_id !== undefined) allowedUpdates.category_id = updates.category_id;
    if (updates.tags !== undefined) allowedUpdates.tags = updates.tags;

    if (Object.keys(allowedUpdates).length === 0) {
        res.status(400).json({ error: 'No valid fields to update' });
        return;
    }

    try {
        const { error } = await supabase
            .from('images')
            .update(allowedUpdates)
            .in('id', ids)
            .eq('hotel_id', hotel_id);

        if (error) {
            console.error('Bulk Update Error:', error);
            res.status(500).json({ error: 'Could not update images' });
            return;
        }

        res.status(200).json({ message: `${ids.length} images updated` });

    } catch (err: any) {
        console.error('Bulk Update Error:', err);
        res.status(500).json({
            error: 'Internal Server Error (Bulk Update Failed)',
            details: err.message || JSON.stringify(err)
        });
    }
};

export const reorderImages = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { orderedIds } = req.body;
    const hotel_id = req.user?.id;

    if (!hotel_id) {
        res.status(401).json({ error: 'User could not be authenticated' });
        return;
    }

    if (!orderedIds || !Array.isArray(orderedIds)) {
        res.status(400).json({ error: 'Invalid ID list for ordering' });
        return;
    }

    try {
        // En verimli yöntem: RPC fonksiyonu kullanmak veya tek tek update yapmak. 
        // Supabase/Postgres için upsert kullanabiliriz ama display_order unique değil.
        // Basitlik için bir döngü veya case statement ile update yapalım.
        // Ancak performans için, client'ın gönderdiği sıraya göre update edeceğiz.

        // Not: Çok sayıda resim için bu yavaş olabilir, ancak tipik bir galeri sayfası için (örn: 50 resim) kabul edilebilir.
        // Daha iyi bir yöntem: SQL function (RPC) çağırmak.

        // Efficiently update sequentially or via Promise.all
        // Using Promise.all with individual updates is safer than upsert for partial updates
        // and avoids "missing non-nullable fields" error.



        // We assume success if no exception thrown by Promise.all (though supabase call inside map doesn't throw by default unless we check error)
        // Correct approach with error checking:
        const results = await Promise.all(orderedIds.map((id, index) =>
            supabase
                .from('images')
                .update({ display_order: index })
                .eq('id', id)
                .eq('hotel_id', hotel_id)
        ));

        const hasError = results.some(r => r.error);

        if (hasError) {
            console.error('Order Update Error: Some updates failed');
            res.status(500).json({ error: 'Could not save order completely' });
            return;
        }

        res.status(200).json({ message: 'Order updated' });

    } catch (err: any) {
        console.error('Order Error:', err);
        res.status(500).json({
            error: 'Internal Server Error (Order Failed)',
            details: err.message
        });
    }
};
