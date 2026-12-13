import { createClient } from '@supabase/supabase-js';

// Replace these values with your own Supabase project credentials when ready.
const SUPABASE_URL = 'https://nqamtmebaxchzjbqqdky.supabase.co/rest/v1/';
const SUPABASE_PUBLIC_KEY = 'sb_publishable_mjL9tb25c7rv-OjY8zIC7Q_3sHV7HBV';

// Normalize in case a REST endpoint suffix (/rest/v1/) is included in SUPABASE_URL.
const normalizedSupabaseUrl = SUPABASE_URL.replace(/\/rest\/v1\/?$/, '');

export const supabase = createClient(normalizedSupabaseUrl, SUPABASE_PUBLIC_KEY);

export default supabase;
