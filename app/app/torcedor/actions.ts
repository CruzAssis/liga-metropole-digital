"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";

export async function seguirTime(dados: FormData) {
  const supabase = await criarClienteServidor();
  await supabase.rpc("v2_seguir_time", {
    _team_id: String(dados.get("time")),
    _seguir: dados.get("seguir") === "sim",
  });
  revalidatePath("/app/torcedor");
}
