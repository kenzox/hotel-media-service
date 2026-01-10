import dotenv from 'dotenv';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
// Used new variable name from .env file
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceRoleKey) {
    console.error('[ERROR] SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not found!');
}

if (process.env.NODE_ENV === 'development') {
    console.log('--- SUPABASE CONFIGURATION ---');
    console.log('Mode: Development');
    console.log('Authority: Service Role (RLS Bypass Active)');
    console.log(`URL: ${supabaseUrl}`);
}

// Initialize client with Service Role key.
// This allows the backend to bypass RLS policies when necessary, 
// though we usually scoped requests with auth context.
const supabase: SupabaseClient = createClient(supabaseUrl!, supabaseServiceRoleKey!, {
    auth: {
        persistSession: false,
        autoRefreshToken: false,
    }
});

export default supabase;