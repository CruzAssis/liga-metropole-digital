import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseConfig } from "@/lib/env";

/** Cliente com a chave service_role. Só para rotas de servidor (cron). */
export function criarClienteAdmin() {
  const { url } = supabaseConfig();
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!chave) throw new Error("Falta SUPABASE_SERVICE_ROLE_KEY no servidor.");
  return createClient(url, chave, { auth: { persistSession: false } });
}
