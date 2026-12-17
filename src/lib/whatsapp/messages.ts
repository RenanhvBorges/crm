import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables, TablesUpdate } from "@/lib/supabase/database.types";
import { EvolutionError, sendText } from "./evolution";
import type { StepResult } from "@/lib/automations/actions-exec";
import { messagePreview, phoneForSending, phoneKey } from "./phone";

type Db = SupabaseClient<Database>;
type Conversation = Tables<"whatsapp_conversations">;
type Instance = Tables<"whatsapp_instances">;

export function webhookUrlFor(token: string): string {
  const baseUrl = (process.env.APP_BASE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
  return `${baseUrl}/api/whatsapp/webhook/${token}`;
}

// Acha ou cria a conversa de um número conectado com um contato do WhatsApp.
// Procura primeiro pelo JID exato e depois pelo telefone normalizado (o mesmo
// número pode chegar com e sem o 9º dígito). O vínculo com o contato do CRM é
// feito pelo telefone; número desconhecido fica sem contato (não criamos
// contato automaticamente) até alguém cadastrá-lo — o trigger
// contacts_whatsapp_link_trg vincula a conversa nessa hora.
export async function ensureConversation(
  db: Db,
  input: {
    instanceId: string;
    remoteJid: string;
    phone: string | null;
    pushName?: string | null;
    contactId?: string | null;
    authoritativeJid?: boolean;
  },
): Promise<Conversation> {
  const { data: byJid } = await db
    .from("whatsapp_conversations")
    .select("*")
    .eq("instance_id", input.instanceId)
    .eq("remote_jid", input.remoteJid)
    .maybeSingle();

  let found = byJid;
  const key = phoneKey(input.phone);
  if (!found && key) {
    const { data: byPhone } = await db
      .from("whatsapp_conversations")
      .select("*")
      .eq("instance_id", input.instanceId)
      .eq("phone_key", key)
      .order("created_at")
      .limit(1)
      .maybeSingle();
    found = byPhone;
  }

  if (found) {
    const patch: TablesUpdate<"whatsapp_conversations"> = {};
    if (input.pushName && input.pushName !== found.push_name) patch.push_name = input.pushName;
    if (!found.contact_id && input.contactId) patch.contact_id = input.contactId;
    if (!found.phone && input.phone) patch.phone = input.phone;
    // O JID que a Evolution devolve/entrega é o real; o que montamos a partir
    // do telefone do contato é só um palpite.
    if (input.authoritativeJid && found.remote_jid !== input.remoteJid) patch.remote_jid = input.remoteJid;
    if (Object.keys(patch).length) {
      const { data: updated } = await db
        .from("whatsapp_conversations")
        .update(patch)
        .eq("id", found.id)
        .select("*")
        .single();
      if (updated) return updated;
    }
    return found;
  }

  let contactId = input.contactId ?? null;
  if (!contactId && input.phone) {
    const { data } = await db.rpc("whatsapp_find_contact", { p_phone: input.phone });
    contactId = data ?? null;
  }

  const { data: inserted, error } = await db
    .from("whatsapp_conversations")
    .insert({
      instance_id: input.instanceId,
      remote_jid: input.remoteJid,
      phone: input.phone,
      push_name: input.pushName ?? null,
      contact_id: contactId,
    })
    .select("*")
    .single();
  if (inserted) return inserted;

  // Corrida com outro webhook criando a mesma conversa: relê.
  const { data: again } = await db
    .from("whatsapp_conversations")
    .select("*")
    .eq("instance_id", input.instanceId)
    .eq("remote_jid", input.remoteJid)
    .maybeSingle();
  if (again) return again;
  throw new Error(error?.message ?? "Não foi possível criar a conversa.");
}

// Conversa de um contato num número conectado, criada a partir do telefone do
// contato quando ainda não existe.
export async function conversationForContact(
  db: Db,
  instanceId: string,
  contact: { id: string; phone: string | null },
): Promise<Conversation | null> {
  const { data: existing } = await db
    .from("whatsapp_conversations")
    .select("*")
    .eq("instance_id", instanceId)
    .eq("contact_id", contact.id)
    .order("last_message_at", { ascending: false, nullsFirst: false })
    .limit(1)
    .maybeSingle();
  if (existing) return existing;

  const number = phoneForSending(contact.phone);
  if (!number) return null;
  return ensureConversation(db, {
    instanceId,
    remoteJid: `${number}@s.whatsapp.net`,
    phone: number,
    contactId: contact.id,
  });
}

function destinationOf(conversation: Conversation): string {
  // Conversas por LID (@lid) não têm telefone no JID; o envio usa o JID.
  return phoneForSending(conversation.phone) ?? conversation.remote_jid;
}

export async function bumpConversation(
  db: Db,
  conversationId: string,
  input: { type: string; body: string | null; direction: "inbound" | "outbound"; at: string },
) {
  await db.rpc("whatsapp_bump_conversation", {
    p_conversation_id: conversationId,
    p_preview: messagePreview(input.type, input.body),
    p_direction: input.direction,
    p_at: input.at,
    p_unread: input.direction === "inbound",
  });
}

export type SendNowResult = { ok: true; messageId: string } | { ok: false; message: string };

// Envio imediato (caixa de conversas e ficha do contato): chama a Evolution na
// hora e grava a mensagem como enviada ou com a falha, para aparecer no
// histórico de qualquer jeito.
export async function sendNow(
  db: Db,
  input: {
    instance: Instance;
    conversation: Conversation;
    text: string;
    source: "inbox" | "contact";
    sentBy: string | null;
  },
): Promise<SendNowResult> {
  const text = input.text.trim();
  if (!text) return { ok: false, message: "Escreva a mensagem." };
  if (input.instance.status !== "connected") {
    return { ok: false, message: `O número "${input.instance.name}" não está conectado.` };
  }

  const now = new Date().toISOString();
  let waMessageId: string | null = null;
  let errorMessage: string | null = null;
  try {
    const sent = await sendText(input.instance.instance_name, destinationOf(input.conversation), text);
    waMessageId = sent.waMessageId;
  } catch (err) {
    errorMessage = err instanceof EvolutionError || err instanceof Error ? err.message : "Falha no envio.";
  }

  const { data: message, error } = await db
    .from("whatsapp_messages")
    .insert({
      instance_id: input.instance.id,
      conversation_id: input.conversation.id,
      contact_id: input.conversation.contact_id,
      wa_message_id: waMessageId,
      direction: "outbound",
      message_type: "text",
      body: text,
      status: errorMessage ? "failed" : "sent",
      error: errorMessage,
      attempts: 1,
      source: input.source,
      sent_by: input.sentBy,
      sent_at: errorMessage ? null : now,
    })
    .select("id")
    .single();
  if (error) return { ok: false, message: error.message };

  if (errorMessage) return { ok: false, message: errorMessage };
  await bumpConversation(db, input.conversation.id, { type: "text", body: text, direction: "outbound", at: now });
  return { ok: true, messageId: message.id };
}

// ---------------------------------------------------------------------------
// Fila de envio das automações
// ---------------------------------------------------------------------------

// Ritmo por número conectado, para reduzir o risco de bloqueio: no máximo
// MAX_PER_TICK mensagens por número a cada tick do motor, com um intervalo
// aleatório entre elas, e no máximo MAX_PER_MINUTE por minuto (conta também
// ticks concorrentes).
const MAX_PER_TICK = 5;
const MAX_PER_MINUTE = 12;
const MIN_GAP_MS = 2_000;
const MAX_GAP_MS = 4_500;
const BACKOFF_MS = [60_000, 5 * 60_000, 30 * 60_000];
const MAX_ATTEMPTS = BACKOFF_MS.length;

export type WhatsappQueueSummary = { attempted: number; sent: number };

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function processWhatsappQueue(db: Db): Promise<WhatsappQueueSummary> {
  const summary: WhatsappQueueSummary = { attempted: 0, sent: 0 };
  const { data: due } = await db
    .from("whatsapp_messages")
    .select("*, conversation:whatsapp_conversations(*), instance:whatsapp_instances(*)")
    .eq("status", "queued")
    .lte("next_retry_at", new Date().toISOString())
    .order("next_retry_at")
    .limit(100);
  if (!due?.length) return summary;

  const byInstance = new Map<string, typeof due>();
  for (const message of due) {
    const list = byInstance.get(message.instance_id) ?? [];
    list.push(message);
    byInstance.set(message.instance_id, list);
  }

  await Promise.all(
    [...byInstance.values()].map(async (messages) => {
      const instance = messages[0].instance as Instance | null;
      const since = new Date(Date.now() - 60_000).toISOString();
      const { count } = await db
        .from("whatsapp_messages")
        .select("id", { count: "exact", head: true })
        .eq("instance_id", messages[0].instance_id)
        .eq("direction", "outbound")
        .gte("sent_at", since);
      const budget = Math.min(MAX_PER_TICK, Math.max(0, MAX_PER_MINUTE - (count ?? 0)));

      let sentHere = 0;
      for (const message of messages) {
        if (sentHere >= budget) break;
        const conversation = message.conversation as Conversation | null;

        const { data: claimed } = await db
          .from("whatsapp_messages")
          .update({ status: "sending", attempts: message.attempts + 1 })
          .eq("id", message.id)
          .eq("status", "queued")
          .select("id, attempts")
          .maybeSingle();
        if (!claimed) continue;
        summary.attempted++;

        if (!instance || !conversation) {
          await finishQueued(db, claimed, "Número ou conversa não existe mais.", true);
          continue;
        }
        if (instance.status !== "connected") {
          await finishQueued(db, claimed, `O número "${instance.name}" está desconectado.`, false);
          continue;
        }

        if (sentHere > 0) await sleep(MIN_GAP_MS + Math.random() * (MAX_GAP_MS - MIN_GAP_MS));
        try {
          const sent = await sendText(instance.instance_name, destinationOf(conversation), message.body ?? "");
          const now = new Date().toISOString();
          await db
            .from("whatsapp_messages")
            .update({ status: "sent", wa_message_id: sent.waMessageId, sent_at: now, error: null })
            .eq("id", claimed.id);
          await bumpConversation(db, conversation.id, {
            type: "text",
            body: message.body,
            direction: "outbound",
            at: now,
          });
          summary.sent++;
          sentHere++;
        } catch (err) {
          const permanent = err instanceof EvolutionError && err.status >= 400 && err.status < 500;
          await finishQueued(db, claimed, err instanceof Error ? err.message : "Falha no envio.", permanent);
        }
      }
    }),
  );

  return summary;
}

async function finishQueued(
  db: Db,
  message: { id: string; attempts: number },
  error: string,
  permanent: boolean,
) {
  const exhausted = permanent || message.attempts >= MAX_ATTEMPTS;
  await db
    .from("whatsapp_messages")
    .update(
      exhausted
        ? { status: "failed", error }
        : {
            status: "queued",
            error,
            next_retry_at: new Date(Date.now() + BACKOFF_MS[message.attempts - 1]).toISOString(),
          },
    )
    .eq("id", message.id);
}

// Passo "Enviar WhatsApp" das automações: só enfileira. Quem envia é o
// processWhatsappQueue, no fim do tick do motor — com ritmo controlado por
// número, e sem falhar a inscrição se o WhatsApp estiver fora do ar.
export async function enqueueWhatsapp(
  db: Db,
  input: {
    instanceId: string;
    contact: { id: string; phone: string | null };
    text: string;
    automationId: string;
    enrollmentId: string;
  },
): Promise<StepResult> {
  const text = input.text.trim();
  if (!text) return { status: "error", error: "Mensagem de WhatsApp vazia." };
  if (!phoneForSending(input.contact.phone)) {
    return { status: "skipped", detail: { reason: "contato sem telefone válido" } };
  }

  const { data: instance } = await db
    .from("whatsapp_instances")
    .select("id")
    .eq("id", input.instanceId)
    .maybeSingle();
  if (!instance) return { status: "error", error: "O número de WhatsApp do passo não existe mais." };

  const conversation = await conversationForContact(db, input.instanceId, input.contact);
  if (!conversation) return { status: "skipped", detail: { reason: "contato sem telefone válido" } };

  const { data: message, error } = await db
    .from("whatsapp_messages")
    .insert({
      instance_id: input.instanceId,
      conversation_id: conversation.id,
      contact_id: input.contact.id,
      direction: "outbound",
      message_type: "text",
      body: text,
      status: "queued",
      source: "automation",
      automation_id: input.automationId,
      enrollment_id: input.enrollmentId,
    })
    .select("id")
    .single();
  if (error) return { status: "error", error: error.message };
  return { status: "ok", detail: { whatsapp_message_id: message.id, queued: true } };
}
