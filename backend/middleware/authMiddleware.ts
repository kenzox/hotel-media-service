import { Request, Response, NextFunction } from 'express';
import { User } from '@supabase/supabase-js';
import supabase from '../config/supabase';

// Extend Express Request object to include User
export interface AuthenticatedRequest extends Request {
    user?: User;
}

const requireAuth = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader) {
            res.status(401).json({ error: 'Authorization header missing' });
            return;
        }

        const token = authHeader.split(' ')[1];
        const { data: { user }, error } = await supabase.auth.getUser(token);

        if (error || !user) {
            // DEVELOPMENT MODE BYPASS (DEVELOPMENT)
            if (process.env.NODE_ENV === 'development' && process.env.TEST_HOTEL_ID) {
                console.warn('--- DEV BYPASS: Using TEST_HOTEL_ID ---');
                req.user = { id: process.env.TEST_HOTEL_ID } as User;
                next();
                return;
            }

            console.log('--- AUTHENTICATION ERROR ---');
            console.log('Token:', token ? token.substring(0, 10) + '...' : 'NONE');
            console.log('Error:', error);
            res.status(401).json({ error: 'Invalid or expired token', details: error, hint: 'Check Supabase Project Reference and Token' });
            return;
        }

        console.log(`--- AUTHENTICATION SUCCESSFUL: User ${user.id} ---`);

        // Attach user to request
        req.user = user;
        next();
    } catch (err: any) {
        console.error('Authentication Exception:', err);
        res.status(500).json({ error: 'Server error during authentication', details: err.message });
    }
};

export default requireAuth;
