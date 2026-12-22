"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { criarClienteNavegador } from "@/lib/supabase/client";

function posicaoAtual(): Promise<{ lat: number | null; lng: number | null }> {
  return new Promise((resolve) => {
    if (!("geolocation" in navigator)) return resolve({ lat: null, lng: null });
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => resolve({ lat: null, lng: null }),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  });
}

const LADO_MAXIMO = 1600;

/** Foto de celular tem 5 a 12 MB e não sobe no 4G do campo. Vira JPEG de no máximo 1600 px. */
async function reduzirFoto(arquivo: File): Promise<Blob> {
  try {
    const imagem = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
    const escala = Math.min(1, LADO_MAXIMO / Math.max(imagem.width, imagem.height));
    const tela = document.createElement("canvas");
    tela.width = Math.round(imagem.width * escala);
    tela.height = Math.round(imagem.height * escala);
    tela.getContext("2d")!.drawImage(imagem, 0, 0, tela.width, tela.height);
    imagem.close();
    const menor = await new Promise<Blob | null>((ok) => tela.toBlob(ok, "image/jpeg", 0.8));
    return menor ?? arquivo;
  } catch {
    return arquivo; // navegador que não sabe abrir a foto: manda a original
  }
}

export function Checkin({ matchId }: { matchId: string }) {
  const router = useRouter();
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [estado, setEstado] = useState<{ erro?: string; enviando?: boolean }>({});

  async function enviar() {
    if (!arquivo) return setEstado({ erro: "Tire a foto do jogo no campo." });
    setEstado({ enviando: true });
    try {
      const supabase = criarClienteNavegador();
      const foto = await reduzirFoto(arquivo);
      const tipo = foto.type || "image/jpeg";
      const caminho = `${matchId}/${crypto.randomUUID()}.${tipo === "image/png" ? "png" : "jpg"}`;
      const envio = await supabase.storage.from("checkins").upload(caminho, foto, { contentType: tipo });
      if (envio.error) throw envio.error;
      const { data } = supabase.storage.from("checkins").getPublicUrl(caminho);
      const { lat, lng } = await posicaoAtual();
      const { error } = await supabase.rpc("v2_checkin", {
        _match: matchId,
        _foto_url: data.publicUrl,
        _lat: lat,
        _lng: lng,
      });
      if (error) throw error;
      router.refresh();
    } catch (e) {
      const mensagem = e && typeof e === "object" && "message" in e ? String(e.message) : "Não deu certo.";
      setEstado({ erro: mensagem });
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <label className="rotulo">
        Foto do jogo no campo
        <input
          type="file"
          accept="image/*"
          capture="environment"
          className="campo file:mr-3 file:rounded-lg file:border-0 file:bg-azul file:px-3 file:py-1.5 file:text-white"
          onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
        />
        <span className="ajuda">A foto e a localização provam que o jogo aconteceu. A foto pode aparecer na divulgação da rodada.</span>
      </label>
      <button type="button" className="botao" onClick={enviar} disabled={estado.enviando}>
        {estado.enviando ? "Enviando…" : "Fazer check-in"}
      </button>
      {estado.erro && (
        <p role="alert" className="rounded-xl border border-erro/40 bg-erro/10 px-4 py-3 text-sm text-erro">
          {estado.erro}
        </p>
      )}
    </div>
  );
}
