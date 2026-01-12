import { Response } from 'express';
import sharp from 'sharp';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import supabase from '../config/supabase';
import { AuthenticatedRequest } from '../middleware/authMiddleware';

interface ImageRecord {
    id: string;
    hotel_id: string;
    storage_path: string;
    public_url: string;
    created_at?: string;
    tags?: string[];
    metadata?: Record<string, any>;
    // Joined fields
    categories?: any[];
}



export const getImages = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const hotel_id = req.user?.id;
    if (!hotel_id) {
        res.status(401).json({ error: 'User could not be authenticated' });
        return;
    }

    try {
        // Fetch images with their categories
        // We use the image_categories pivot table to link to categories
        const { data, error } = await supabase
            .from('images')
            .select(`
                *,
                image_categories (
                    category_id,
                    display_order,
                    categories (
                        id,
                        name
                    )
                )
            `)
            .eq('hotel_id', hotel_id)
            .order('created_at', { ascending: false }); // Default global sort by newest

        if (error) {
            console.error('Error Fetching Images:', error);
            res.status(500).json({ error: 'Could not fetch images', details: error.message });
            return;
        }

        // Transform data to flatten categories if needed, or send as is
        // Client expects 'categories' array.
        const formattedData = data.map((img: any) => ({
            ...img,
            categories: img.image_categories.map((ic: any) => ({
                id: ic.categories?.id || ic.category_id,
                name: ic.categories?.name,
                display_order: ic.display_order
            })),
            image_categories: undefined // Clean up raw pivot data
        }));

        res.status(200).json(formattedData);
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

    const { category_ids, tags } = req.body;
    const hotel_id = req.user.id;
    let parsedTags: string[] = [];
    let parsedCategoryIds: string[] = [];

    if (tags) {
        try {
            parsedTags = JSON.parse(tags);
        } catch (e) {
            parsedTags = Array.isArray(tags) ? tags : [tags];
        }
    }

    if (category_ids) {
        try {
            parsedCategoryIds = JSON.parse(category_ids);
        } catch (e) {
            parsedCategoryIds = Array.isArray(category_ids) ? category_ids : [category_ids];
        }
    }

    // Generate safe filename using UUID
    const safeFilename = `${uuidv4()}.webp`;

    // Use first category for storage path structure, or 'uncategorized'
    // This is just for folder organization, doesn't restrict multiple categories
    let mainCategoryName = 'uncategorized';

    try {
        if (parsedCategoryIds.length > 0) {
            const { data: catData } = await supabase
                .from('categories')
                .select('name')
                .eq('id', parsedCategoryIds[0])
                .eq('hotel_id', hotel_id)
                .single();

            if (catData) {
                mainCategoryName = catData.name;
            }
        }

        const safeCategoryName = mainCategoryName.replace(/[^a-zA-Z0-9-_]/g, '_');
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

        // 2. Upload to Storage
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

        // 3. Insert into Database (Images table)
        const publicUrlData = supabase.storage.from('hotel-media').getPublicUrl(storagePath);

        const newImage: Partial<ImageRecord> = {
            hotel_id: hotel_id,
            storage_path: storagePath,
            public_url: publicUrlData.data.publicUrl,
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
            // ROLLBACK
            await supabase.storage.from('hotel-media').remove([storagePath]);
            res.status(500).json({ error: 'Could not save metadata, operation rolled back', details: dbError.message });
            return;
        }

        // 4. Link Categories (Insert into image_categories)
        if (parsedCategoryIds.length > 0) {
            // Calculate display_order for each category (append to end)
            // Ideally we do this efficiently, but for now simple loop or max check
            const categoryInserts = await Promise.all(parsedCategoryIds.map(async (catId) => {
                const { data: maxOrderData } = await supabase
                    .from('image_categories')
                    .select('display_order')
                    .eq('category_id', catId)
                    .order('display_order', { ascending: false })
                    .limit(1)
                    .single();

                const nextOrder = (maxOrderData?.display_order ?? 0) + 1;

                return {
                    image_id: dbData.id,
                    category_id: catId,
                    display_order: nextOrder
                };
            }));

            const { error: catLinkError } = await supabase
                .from('image_categories')
                .insert(categoryInserts);

            if (catLinkError) {
                console.error('Error Linking Categories:', catLinkError);
                // Non-fatal, return success with warning or handle?
                // For now log it, user can update categories later. 
            }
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

        // 4. Cleanup Category Thumbnails
        // Check if this image was used as a thumbnail for any category
        if (image.public_url) {
            const { error: updateCatError } = await supabase
                .from('categories')
                .update({ thumbnail_url: null })
                .eq('thumbnail_url', image.public_url);

            if (updateCatError) {
                console.warn('Could not cleanup category thumbnails:', updateCatError);
                // Non-fatal
            }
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
            .select('id, storage_path, public_url')
            .in('id', ids)
            .eq('hotel_id', hotel_id);

        if (fetchError || !images || images.length === 0) {
            res.status(404).json({ error: 'Images not found' });
            return;
        }

        const storagePaths = images.map(img => img.storage_path);
        const publicUrls = images.map(img => img.public_url).filter(url => url !== null) as string[];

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

        // 4. Cleanup Category Thumbnails
        if (publicUrls.length > 0) {
            const { error: updateCatError } = await supabase
                .from('categories')
                .update({ thumbnail_url: null })
                .in('thumbnail_url', publicUrls);

            if (updateCatError) {
                console.warn('Could not cleanup category thumbnails (bulk):', updateCatError);
            }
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

    // Explicitly allow tags update and category_ids update
    const allowedUpdates: any = {};
    if (updates.tags !== undefined) allowedUpdates.tags = updates.tags;

    // category_ids logic separates from main table update
    let newCategoryIds: string[] | null = null;
    if (updates.category_ids !== undefined) {
        try {
            newCategoryIds = Array.isArray(updates.category_ids) ? updates.category_ids : JSON.parse(updates.category_ids);
        } catch (e) {
            newCategoryIds = null;
        }
    }

    if (Object.keys(allowedUpdates).length === 0 && newCategoryIds === null) {
        res.status(400).json({ error: 'No valid fields to update' });
        return;
    }

    try {
        // 1. Update image table fields (tags, etc.)
        if (Object.keys(allowedUpdates).length > 0) {
            const { error } = await supabase
                .from('images')
                .update(allowedUpdates)
                .in('id', ids)
                .eq('hotel_id', hotel_id);

            if (error) {
                console.error('Bulk Update Error (Images):', error);
                throw error;
            }
        }

        // 2. Update Categories (N-N)
        // Strategy: Delete existing for these images, then Insert new
        // Note: This replaces all categories for the selected images.
        if (newCategoryIds !== null) {
            // A. Delete existing links
            const { error: deleteError } = await supabase
                .from('image_categories')
                .delete()
                .in('image_id', ids);

            if (deleteError) {
                console.error('Bulk Update Error (Delete Categories):', deleteError);
                throw deleteError;
            }

            // B. Insert new links
            if (newCategoryIds.length > 0) {
                const inserts: any[] = [];
                for (const imgId of ids) {
                    for (const catId of newCategoryIds) {
                        inserts.push({
                            image_id: imgId,
                            category_id: catId,
                            display_order: 0 // Default or handle logic
                        });
                    }
                }

                const { error: insertError } = await supabase
                    .from('image_categories')
                    .insert(inserts);

                if (insertError) {
                    console.error('Bulk Update Error (Insert Categories):', insertError);
                    throw insertError;
                }
            }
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
    const { orderedIds, categoryId } = req.body;
    const hotel_id = req.user?.id;

    if (!hotel_id) {
        res.status(401).json({ error: 'User could not be authenticated' });
        return;
    }

    if (!orderedIds || !Array.isArray(orderedIds)) {
        res.status(400).json({ error: 'Invalid ID list for ordering' });
        return;
    }

    if (!categoryId) {
        res.status(400).json({ error: 'Category ID is required for reordering' });
        return;
    }

    try {
        // Update display_order in image_categories table
        const results = await Promise.all(orderedIds.map((imageId, index) =>
            supabase
                .from('image_categories')
                .update({ display_order: index })
                .eq('image_id', imageId)
                .eq('category_id', categoryId)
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

export const bulkAddCategories = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { ids, categoryIds } = req.body;
    const hotel_id = req.user?.id;

    if (!hotel_id) {
        res.status(401).json({ error: 'User could not be authenticated' });
        return;
    }

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
        res.status(400).json({ error: 'No image IDs specified' });
        return;
    }

    if (!categoryIds || !Array.isArray(categoryIds) || categoryIds.length === 0) {
        res.status(400).json({ error: 'No category IDs specified' });
        return;
    }

    try {
        // We need to insert into image_categories for each image and each category.
        // We should skip duplicates if they already exist.
        // Supabase/Postgres don't have a simple "INSERT IGNORE" that returns success easily without ON CONFLICT setup on the constraint.
        // Assuming there is a composite primary key or unique constraint on (image_id, category_id).

        // Strategy: 
        // 1. Fetch existing links for these images to know what's already there (to avoid errors if no unique constraint or to optimize).
        // OR
        // 2. Just try to insert and ignore conflicts if the DB supports it. Supabase JS `upsert` with `ignoreDuplicates: true` is best.

        const inserts: any[] = [];
        for (const imgId of ids) {
            for (const catId of categoryIds) {
                inserts.push({
                    image_id: imgId,
                    category_id: catId,
                    display_order: 0 // Default, or could append to end if we queried max order first
                });
            }
        }

        const { error } = await supabase
            .from('image_categories')
            .upsert(inserts, { onConflict: 'image_id, category_id', ignoreDuplicates: true });

        if (error) {
            console.error('Bulk Add Categories Error:', error);
            res.status(500).json({ error: 'Failed to add categories', details: error.message });
            return;
        }

        res.status(200).json({ message: 'Categories added successfully' });

    } catch (err: any) {
        console.error('Bulk Add Categories Exception:', err);
        res.status(500).json({
            error: 'Internal Server Error',
            details: err.message
        });
    }
};
