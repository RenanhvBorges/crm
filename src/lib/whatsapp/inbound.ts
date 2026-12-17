import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables, TablesUpdate } from "@/lib/supabase/database.types";
import { fetchInstanceInfo } from "./evolution";
import { bumpConversation, ensureConversation } from "./messages";
import { isIgnoredJid, jidToPhone } from "./phone";

type Db = SupabaseClient<Database>;
type Instance = Tables<"whatsapp_instances">;
type Obj = Record<string, unknown>;

const asObj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {});
const asStr = (v: unknown): string | null => (typeof v === "string" && v ? v : null);

export type WebhookOutcome = { messagesStored: number; eventsEmitted: number };

// Trata um POST do webhook da Evolution para uma instância. A Evolution manda
// o nome do evento minúsculo com ponto ("messages.upsert"); versões antigas
// mandam em maiúsculas com sublinhado — normalizamos.
export async function handleEvolutionWebhook(db: Db, instance: Instance, body: unknown): Promise<WebhookOutcome> {
  const payload = asObj(body);
  const event = String(payload.event ?? "")
    .toLowerCase()
    .replace(/_/g, ".");
  const data = payload.data;
  const outcome: WebhookOutcome = { messagesStored: 0, eventsEmitted: 0 };

  switch (event) {
    case "connection.update":
      await handleConnectionUpdate(db, instance, asObj(data));
      break;
    case "qrcode.updated":
      if (instance.status !== "connecting") {
        await db
          .from("whatsapp_instances")
          .update({ status: "connecting", status_changed_at: new Date().toISOString() })
          .eq("id", instance.id);
      }
      break;
    case "messages.upsert": {
      const list = Array.isArray(data) ? data : Array.isArray(asObj(data).messages) ? (asObj(data).messages as unknown[]) : [data];
      for (const raw of list) {
        const result = await storeMessage(db, instance, asObj(raw));
        if (result.stored) outcome.messagesStored++;
        if (result.emitted) outcome.eventsEmitted++;
      }
      break;
    }
    case "messages.update": {
      const list = Array.isArray(data) ? data : [data];
      for (const raw of list) await applyStatusUpdate(db, instance, asObj(raw));
      break;
    }
  }
  return outcome;
}

async function handleConnectionUpdate(db: Db, instance: Instance, data: Obj) {
  const state = asStr(data.state);
  const status = state === "open" ? "connected" : state === "connecting" ? "connecting" : state === "close" ? "disconnected" : null;
  if (!status || status === instance.status) return;

  const now = new Date().toISOString();
  const patch: TablesUpdate<"whatsapp_instances"> = { status, status_changed_at: now, updated_at: now };
  if (status === "connected") {
    patch.connected_at = now;
    const wuid = asStr(data.wuid);
    patch.phone_number = jidToPhone(wuid) ?? instance.phone_number;
    patch.profile_name = asStr(data.profileName) ?? instance.profile_name;
    if (!patch.phone_number) {
      const info = await fetchInstanceInfo(instance.instance_name).catch(() => null);
      patch.phone_number = info?.phoneNumber ?? null;
      patch.profile_name = patch.profile_name ?? info?.profileName ?? null;
    }
  }
  await db.from("whatsapp_instances").update(patch).eq("id", instance.id);
}

type Content = { type: string; body: string | null };

// Extrai tipo e texto da mensagem do Baileys. Devolve null para o que não é
// conteúdo de conversa (reações, edições, apagadas, chamadas de protocolo).
export function extractContent(message: Obj): Content | null {
  let m = message;
  // Mensagens temporárias / visualização única vêm embrulhadas.
  for (const wrapper of ["ephemeralMessage", "viewOnceMessage", "viewOnceMessageV2", "documentWithCaptionMessage"]) {
    const inner = asObj(asObj(m[wrapper]).message);
    if (Object.keys(inner).length) m = inner;
  }

  if (asStr(m.conversation)) return { type: "text", body: asStr(m.conversation) };
  const ext = asObj(m.extendedTextMessage);
  if (asStr(ext.text)) return { type: "text", body: asStr(ext.text) };
  if (m.imageMessage) return { type: "image", body: asStr(asObj(m.imageMessage).caption) };
  if (m.videoMessage) return { type: "video", body: asStr(asObj(m.videoMessage).caption) };
  if (m.audioMessage) return { type: "audio", body: null };
  if (m.documentMessage) {
    const doc = asObj(m.documentMessage);
    return { type: "document", body: asStr(doc.caption) ?? asStr(doc.fileName) ?? asStr(doc.title) };
  }
  if (m.stickerMessage) return { type: "sticker", body: null };
  if (m.locationMessage || m.liveLocationMessage) return { type: "location", body: null };
  if (m.contactMessage || m.contactsArrayMessage) {
    return { type: "contact", body: asStr(asObj(m.contactMessage).displayName) };
  }
  const buttons = asStr(asObj(m.buttonsResponseMessage).selectedDisplayText) ?? asStr(asObj(asObj(m.listResponseMessage)).title);
  if (buttons) return { type: "text", body: buttons };
  if (m.reactionMessage || m.protocolMessage || m.editedMessage || m.senderKeyDistributionMessage) return null;
  return Object.keys(m).length ? { type: "other", body: null } : null;
}

function timestampOf(raw: unknown): string {
  const n = typeof raw === "number" ? raw : typeof raw === "string" ? Number(raw) : asObj(raw).low ? Number(asObj(raw).low) : NaN;
  if (!Number.isFinite(n) || n <= 0) return new Date().toISOString();
  return new Date(n < 1e12 ? n * 1000 : n).toISOString();
}

async function storeMessage(
  db: Db,
  instance: Instance,
  data: Obj,
): Promise<{ stored: boolean; emitted: boolean }> {
  const key = asObj(data.key);
  const remoteJid = asStr(key.remoteJid);
  const waMessageId = asStr(key.id);
  if (!remoteJid || !waMessageId || isIgnoredJid(remoteJid)) return { stored: false, emitted: false };

  const content = extractContent(asObj(data.message));
  if (!content) return { stored: false, emitted: false };

  const fromMe = key.fromMe === true;
  // Contas migradas para LID (@lid) não trazem o telefone no JID; a Evolution
  // manda o número em senderPn / remoteJidAlt quando sabe.
  const phone =
    jidToPhone(remoteJid) ??
    jidToPhone(asStr(key.remoteJidAlt)) ??
    jidToPhone(asStr(key.senderPn)) ??
    jidToPhone(asStr(data.senderPn));

  const conversation = await ensureConversation(db, {
    instanceId: instance.id,
    remoteJid,
    phone,
    pushName: fromMe ? null : asStr(data.pushName),
    authoritativeJid: true,
  });

  const at = timestampOf(data.messageTimestamp);
  const direction = fromMe ? "outbound" : "inbound";
  const { data: inserted, error } = await db
    .from("whatsapp_messages")
    .upsert(
      {
        instance_id: instance.id,
        conversation_id: conversation.id,
        contact_id: conversation.contact_id,
        wa_message_id: waMessageId,
        direction,
        message_type: content.type,
        body: content.body,
        status: fromMe ? "sent" : "received",
        source: fromMe ? "phone" : "webhook",
        sent_at: at,
      },
      { onConflict: "instance_id,wa_message_id", ignoreDuplicates: true },
    )
    .select("id");
  if (error) throw new Error(error.message);
  if (!inserted?.length) return { stored: false, emitted: false }; // reentrega

  await bumpConversation(db, conversation.id, { type: content.type, body: content.body, direction, at });

  // Só mensagem recebida de um contato do CRM dispara automação. Número
  // desconhecido fica na caixa de conversas até alguém cadastrá-lo.
  if (fromMe || !conversation.contact_id) return { stored: true, emitted: false };

  const { count } = await db
    .from("whatsapp_messages")
    .select("id", { count: "exact", head: true })
    .eq("conversation_id", conversation.id)
    .eq("direction", "inbound");

  await db.from("automation_events").insert({
    event_type: "whatsapp.message_received",
    contact_id: conversation.contact_id,
    payload: {
      instance_id: instance.id,
      instance_name: instance.name,
      conversation_id: conversation.id,
      message_id: inserted[0].id,
      message_type: content.type,
      text: content.body,
      is_first_message: (count ?? 0) <= 1,
    },
  });
  return { stored: true, emitted: true };
}

const STATUS_RANK: Record<string, number> = { queued: 0, sending: 1, sent: 2, delivered: 3, read: 4 };

async function applyStatusUpdate(db: Db, instance: Instance, data: Obj) {
  const waMessageId = asStr(data.keyId) ?? asStr(asObj(data.key).id) ?? asStr(data.messageId);
  const raw = String(data.status ?? asObj(data.update).status ?? "").toUpperCase();
  const status =
    raw === "READ" || raw === "PLAYED" || raw === "4" || raw === "5"
      ? "read"
      : raw === "DELIVERY_ACK" || raw === "3"
        ? "delivered"
        : raw === "SERVER_ACK" || raw === "2"
          ? "sent"
          : null;
  if (!waMessageId || !status) return;

  // Só avança o status (um "entregue" atrasado não desfaz um "lido").
  const lower = Object.entries(STATUS_RANK)
    .filter(([, rank]) => rank < STATUS_RANK[status])
    .map(([name]) => name);
  await db
    .from("whatsapp_messages")
    .update({ status })
    .eq("instance_id", instance.id)
    .eq("wa_message_id", waMessageId)
    .eq("direction", "outbound")
    .in("status", lower);
}
