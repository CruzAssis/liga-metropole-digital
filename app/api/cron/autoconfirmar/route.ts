import { NextResponse } from "next/server";
import { criarClienteAdmin } from "@/lib/supabase/admin";

// Chamado pela Vercel Cron (vercel.json). Confirma placares sem resposta há 48 h.
export async function GET(request: Request) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo || request.headers.get("authorization") !== `Bearer ${segredo}`) {
    return NextResponse.json({ erro: "não autorizado" }, { status: 401 });
  }
  const supabase = criarClienteAdmin();
  const { data, error } = await supabase.rpc("v2_autoconfirmar_placares");
  if (error) return NextResponse.json({ erro: error.message }, { status: 500 });
  return NextResponse.json({ confirmados: data });
}
