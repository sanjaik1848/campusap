/**
 * Supabase client for auth and profile storage.
 * Set SUPABASE_URL and SUPABASE_ANON_KEY in app.config.js (via .env) to enable backend.
 */
import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';

const supabaseUrl = Constants.expoConfig?.extra?.supabaseUrl ?? '';
const supabaseAnonKey = Constants.expoConfig?.extra?.supabaseAnonKey ?? '';

export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export const hasSupabase = !!supabase;

/** Check if Supabase is configured and reachable */
export async function checkSupabaseConnection(): Promise<{
  configured: boolean;
  connected: boolean;
  error?: string;
}> {
  if (!supabase || !hasSupabase) {
    return { configured: false, connected: false };
  }
  try {
    const { error } = await supabase.from('profiles').select('id').limit(1).maybeSingle();
    if (error) return { configured: true, connected: false, error: error.message };
    return { configured: true, connected: true };
  } catch (e: any) {
    return { configured: true, connected: false, error: e?.message ?? 'Connection failed' };
  }
}
