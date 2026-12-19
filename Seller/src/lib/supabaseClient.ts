import { createClient } from "@supabase/supabase-js";

const DEFAULT_URL = "https://yaemtuabiwgnzgimsoda.supabase.co";
const DEFAULT_KEY = "sb_publishable_jvsNCxjA296kuxIsfS4IQA_uT6TG5Xb";

const envUrl = String(import.meta.env.VITE_SUPABASE_URL || "").trim();
const envKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY || "").trim();

const supabaseUrl = /^https?:\/\/.+/i.test(envUrl) ? envUrl : DEFAULT_URL;
const supabaseAnonKey = envKey.length > 10 ? envKey : DEFAULT_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
