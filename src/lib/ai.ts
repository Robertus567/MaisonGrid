import { localFor, type AiTask } from "../domain/ai-shared";
import { useWs } from "../store/ws";

export type AiResult<T> = { data: T; source: "ai" | "cache" | "hemat"; message?: string };

/** Panggil AI hanya saat pengguna menekan tombol. Gagal? langsung Mode Hemat, tidak pernah error ke layar. */
export async function askAi<T>(task: AiTask, input: any): Promise<AiResult<T>> {
  const key = useWs.getState().ws?.id || "tamu";
  const ck = "mg:ai:" + task + ":" + JSON.stringify(input).length + ":" + hash(JSON.stringify(input));
  try {
    const c = sessionStorage.getItem(ck);
    if (c) return { ...JSON.parse(c), source: "cache" };
  } catch {}
  try {
    const r = await fetch("/api/ai", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ task, input, key }), signal: AbortSignal.timeout(25000) });
    const j = await r.json();
    if (j?.ok) {
      const res = { data: j.data as T, source: j.source, message: j.message };
      if (j.source === "ai") try { sessionStorage.setItem(ck, JSON.stringify(res)); } catch {}
      return res;
    }
  } catch {}
  return { data: localFor(task, input), source: "hemat", message: "Server AI tidak terjangkau. Memakai Mode Hemat." };
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

export const AI_SOURCE_LABEL = { ai: "Ditulis AI Gemini", cache: "Dari jawaban AI sebelumnya", hemat: "Mode Hemat (tanpa AI)" } as const;
