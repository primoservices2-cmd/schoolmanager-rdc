import { createClient } from "@supabase/supabase-js";

// ---- A REMPLACER PAR TES VRAIES VALEURS ----
// Va dans Supabase > Project Settings > API
// Project URL = https://xxxx.supabase.co
// anon public = sb_publishable_...
// JAMAIS la cle secrete sb_secret_... ici.
export const SUPABASE_URL = "https://TON-PROJECT-URL.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_TA-CLE-PUBLIQUE";

export const supabase = SUPABASE_URL.includes("TON-PROJECT") ? null : createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
export const SUPABASE_CONFIGURE = supabase !== null;
