// src/lib/supabaseClient.ts
import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL ||
  "https://yaemtuabiwgnzgimsoda.supabase.co";
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  "sb_publishable_jvsNCxjA296kuxIsfS4IQA_uT6TG5Xb";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
