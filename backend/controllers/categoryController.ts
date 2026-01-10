import { Response } from 'express';
import supabase from '../config/supabase';
import { AuthenticatedRequest } from '../middleware/authMiddleware';


export const getCategories = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const hotel_id = req.user?.id;
    if (!hotel_id) {
        res.status(401).json({ error: 'User could not be authenticated' });
        return;
    }

    try {
        const { data, error } = await supabase
            .from('categories')
            .select('*')
            .eq('hotel_id', hotel_id)
            .order('display_order', { ascending: true });

        if (error) {
            console.error('Error Fetching Categories:', error);
            res.status(500).json({ error: 'Could not fetch categories', details: error.message });
            return;
        }

        res.status(200).json(data);
    } catch (err: any) {
        console.error('Unexpected Error Fetching Categories:', err);
        res.status(500).json({
            error: 'Internal Server Error (Could not list categories)',
            details: err.message
        });
    }
};

export const createCategory = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const hotel_id = req.user?.id;
    const { name, thumbnail_url } = req.body;

    if (!hotel_id) {
        res.status(401).json({ error: 'User could not be authenticated' });
        return;
    }

    if (!name) {
        res.status(400).json({ error: 'Category name is required' });
        return;
    }

    try {
        const { data, error } = await supabase
            .from('categories')
            .insert({
                hotel_id,
                name,
                thumbnail_url, // Optional
            })
            .select()
            .single();

        if (error) {
            console.error('Error Creating Category:', error);
            res.status(500).json({ error: 'Could not create category', details: error.message });
            return;
        }

        res.status(201).json(data);
    } catch (err: any) {
        console.error('Unexpected Error Creating Category:', err);
        res.status(500).json({
            error: 'Internal Server Error (Could not create category)',
            details: err.message
        });
    }
};

export const deleteCategory = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { id } = req.params;
    const hotel_id = req.user?.id;

    if (!hotel_id) {
        res.status(401).json({ error: 'User could not be authenticated' });
        return;
    }

    try {
        // 1. Unlink images from this category (set category_id to NULL)
        const { error: unlinkError } = await supabase
            .from('images')
            .update({ category_id: null })
            .eq('category_id', id)
            .eq('hotel_id', hotel_id);

        if (unlinkError) {
            console.error('Error Unlinking Images:', unlinkError);
            res.status(500).json({ error: 'Could not unlink images from category', details: unlinkError.message });
            return;
        }

        // 2. Delete Category
        const { error: deleteError } = await supabase
            .from('categories')
            .delete()
            .eq('id', id)
            .eq('hotel_id', hotel_id);

        if (deleteError) {
            console.error('Error Deleting Category:', deleteError);
            res.status(500).json({ error: 'Could not delete category', details: deleteError.message });
            return;
        }

        res.status(200).json({ message: 'Category successfully deleted' });
    } catch (err: any) {
        console.error('Unexpected Error Deleting Category:', err);
        res.status(500).json({
            error: 'Internal Server Error (Could not delete category)',
            details: err.message
        });
    }
};

export const updateCategory = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { id } = req.params;
    const { name, thumbnail_url } = req.body;
    const hotel_id = req.user?.id;

    if (!hotel_id) {
        res.status(401).json({ error: 'User could not be authenticated' });
        return;
    }

    try {
        const updates: any = {};
        if (name) updates.name = name;
        if (thumbnail_url !== undefined) updates.thumbnail_url = thumbnail_url;

        const { data, error } = await supabase
            .from('categories')
            .update(updates)
            .eq('id', id)
            .eq('hotel_id', hotel_id)
            .select()
            .single();

        if (error) {
            console.error('Error Updating Category:', error);
            res.status(500).json({ error: 'Could not update category', details: error.message });
            return;
        }

        res.status(200).json(data);
    } catch (err: any) {
        res.status(500).json({
            error: 'Internal Server Error (Could not update category)',
            details: err.message
        });
    }
};
