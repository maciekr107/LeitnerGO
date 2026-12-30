/**
 * Projekt Supabase z kontami i postępem. Klucz jest publiczny: dostępu do danych pilnują reguły
 * w bazie (supabase/migrations). Zmienne środowiskowe służą do podpięcia innego serwera w testach.
 */
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://feicfasdjregsthkofil.supabase.co';
export const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? 'sb_publishable_qVxKFbzj4FM30W4cKaeL8w_bG8-hrF_';
