/**
 * Projekt Supabase z kontami i postępem. Klucz jest publiczny: dostępu do danych pilnują reguły
 * w bazie (supabase/migrations). Zmienne środowiskowe służą do podpięcia innego serwera w testach.
 */
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? '';
