import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/types/database";
import { supabaseEnv } from "./env";

export const createClient = () => createBrowserClient<Database>(...supabaseEnv());
