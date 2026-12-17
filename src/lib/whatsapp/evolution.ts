import "server-only";

// Cliente mínimo da Evolution API v2 (WhatsApp via Baileys). Autentica com a
// chave global do servidor (EVOLUTION_API_KEY) e fala com EVOLUTION_API_URL.
// Formatos baseados na documentação da v2; confira na versão instalada se
// algum endpoint responder diferente.

export class EvolutionError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

// Eventos que o CRM assina no webhook de cada instância.
export const WEBHOOK_EVENTS = ["CONNECTION_UPDATE", "QRCODE_UPDATED", "MESSAGES_UPSERT", "MESSAGES_UPDATE"];

export function evolutionConfigured(): boolean {
  return Boolean(process.env.EVOLUTION_API_URL && process.env.EVOLUTION_API_KEY);
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const baseUrl = process.env.EVOLUTION_API_URL?.replace(/\/+$/, "");
  const apiKey = process.env.EVOLUTION_API_KEY;
  if (!baseUrl || !apiKey) {
    throw new EvolutionError(
      "Evolution API não configurada: defina EVOLUTION_API_URL e EVOLUTION_API_KEY.",
      500,
    );
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: { apikey: apiKey, "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(20_000),
      cache: "no-store",
    });
  } catch (err) {
    throw new EvolutionError(
      `Não foi possível falar com a Evolution API: ${err instanceof Error ? err.message : "erro de rede"}`,
      502,
    );
  }

  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!response.ok) {
    throw new EvolutionError(`Evolution API respondeu ${response.status}: ${errorMessage(data)}`, response.status);
  }
  return data as T;
}

function errorMessage(data: unknown): string {
  if (typeof data === "string") return data.slice(0, 300);
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    const inner = (obj.response as Record<string, unknown> | undefined)?.message ?? obj.message ?? obj.error;
    if (Array.isArray(inner)) return inner.map(String).join("; ").slice(0, 300);
    if (inner) return String(inner).slice(0, 300);
  }
  return "erro desconhecido";
}

export type QrCode = { base64: string | null; pairingCode: string | null };

function pickQr(raw: unknown): QrCode {
  const obj = (raw ?? {}) as Record<string, unknown>;
  const qr = (obj.qrcode ?? obj) as Record<string, unknown>;
  const base64 = typeof qr.base64 === "string" && qr.base64 ? qr.base64 : null;
  return {
    base64: base64 && !base64.startsWith("data:") ? `data:image/png;base64,${base64}` : base64,
    pairingCode: typeof qr.pairingCode === "string" ? qr.pairingCode : null,
  };
}

export async function createInstance(instanceName: string, webhookUrl: string): Promise<QrCode> {
  const data = await call<unknown>("POST", "/instance/create", {
    instanceName,
    integration: "WHATSAPP-BAILEYS",
    qrcode: true,
    groupsIgnore: true,
    alwaysOnline: false,
    readMessages: false,
    syncFullHistory: false,
    webhook: {
      url: webhookUrl,
      enabled: true,
      byEvents: false,
      base64: false,
      events: WEBHOOK_EVENTS,
    },
  });
  return pickQr(data);
}

// Reaponta o webhook (instâncias criadas antes de mudar APP_BASE_URL, ou
// quando o create ignorou o bloco webhook).
export async function setWebhook(instanceName: string, webhookUrl: string): Promise<void> {
  await call("POST", `/webhook/set/${encodeURIComponent(instanceName)}`, {
    webhook: {
      url: webhookUrl,
      enabled: true,
      byEvents: false,
      base64: false,
      events: WEBHOOK_EVENTS,
    },
  });
}

// Pede (ou renova) o QR code de uma instância desconectada.
export async function connectInstance(instanceName: string): Promise<QrCode> {
  return pickQr(await call<unknown>("GET", `/instance/connect/${encodeURIComponent(instanceName)}`));
}

export type ConnectionState = "open" | "connecting" | "close";

export async function connectionState(instanceName: string): Promise<ConnectionState> {
  const data = await call<{ instance?: { state?: string }; state?: string }>(
    "GET",
    `/instance/connectionState/${encodeURIComponent(instanceName)}`,
  );
  const state = data?.instance?.state ?? data?.state;
  return state === "open" || state === "connecting" ? state : "close";
}

export type InstanceInfo = { phoneNumber: string | null; profileName: string | null };

export async function fetchInstanceInfo(instanceName: string): Promise<InstanceInfo> {
  const data = await call<unknown>(
    "GET",
    `/instance/fetchInstances?instanceName=${encodeURIComponent(instanceName)}`,
  );
  const list = Array.isArray(data) ? data : [data];
  const raw = (list[0] ?? {}) as Record<string, unknown>;
  // v2 devolve o objeto direto; versões antigas aninham em { instance: {...} }.
  const item = (raw.instance && typeof raw.instance === "object" ? raw.instance : raw) as Record<string, unknown>;
  const owner = String(item.ownerJid ?? item.owner ?? item.number ?? "");
  return {
    phoneNumber: owner ? owner.split("@")[0].split(":")[0] || null : null,
    profileName: typeof item.profileName === "string" ? item.profileName : null,
  };
}

export async function logoutInstance(instanceName: string): Promise<void> {
  await call("DELETE", `/instance/logout/${encodeURIComponent(instanceName)}`);
}

export async function deleteInstance(instanceName: string): Promise<void> {
  await call("DELETE", `/instance/delete/${encodeURIComponent(instanceName)}`);
}

export type SentMessage = { waMessageId: string | null; remoteJid: string | null };

// `number` aceita só dígitos (com DDI) ou o JID completo da conversa.
export async function sendText(instanceName: string, number: string, text: string): Promise<SentMessage> {
  const data = await call<{ key?: { id?: string; remoteJid?: string } }>(
    "POST",
    `/message/sendText/${encodeURIComponent(instanceName)}`,
    { number, text },
  );
  return { waMessageId: data?.key?.id ?? null, remoteJid: data?.key?.remoteJid ?? null };
}
