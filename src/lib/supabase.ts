import "server-only";
import { createClient } from "@supabase/supabase-js";
import ws from "ws";

/** Client serveur uniquement (clé service_role). Jamais importé côté navigateur. */
export function db() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY manquants");
  return createClient(url, key, {
    auth: { persistSession: false },
    // Node 20 n'a pas de WebSocket natif (on n'utilise pas le temps réel, mais le client l'exige)
    realtime: { transport: ws as never },
  });
}

export const BUCKET = "fichiers";
