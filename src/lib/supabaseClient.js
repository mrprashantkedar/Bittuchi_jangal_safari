import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true
      }
    })
  : null;

let anonymousAuthPromise = null;

export async function getSupabaseOwnerId() {
  if (!supabase) return null;
  if (!anonymousAuthPromise) {
    anonymousAuthPromise = (async () => {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (sessionData.session?.user?.id) return sessionData.session.user.id;

      const { data, error } = await supabase.auth.signInAnonymously();
      if (error) throw error;
      return data.user?.id || data.session?.user?.id || null;
    })().catch((error) => {
      anonymousAuthPromise = null;
      throw error;
    });
  }
  return anonymousAuthPromise;
}
