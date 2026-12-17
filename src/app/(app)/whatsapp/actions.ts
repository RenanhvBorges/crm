"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { runBulk, type BulkResult } from "@/lib/bulk";
import { kickAutomationProcessor } from "@/lib/automations/kick";
import { conversationForContact, sendNow } from "@/lib/whatsapp/messages";

async function session() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Não autenticado.");
  return { supabase, userId: user.id };
}

const MAX_TEXT = 4_000;

function cleanText(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) throw new Error("Escreva a mensagem.");
  if (trimmed.length > MAX_TEXT) throw new Error(`Mensagem muito longa (máx. ${MAX_TEXT} caracteres).`);
  return trimmed;
}

// Envio pela caixa de conversas.
export async function sendConversationMessage(conversationId: string, text: string): Promise<BulkResult> {
  return runBulk(async () => {
    const { supabase, userId } = await session();
    const body = cleanText(text);
    const { data: conversation } = await supabase
      .from("whatsapp_conversations")
      .select("*, instance:whatsapp_instances(*)")
      .eq("id", conversationId)
      .single();
    if (!conversation?.instance) throw new Error("Conversa não encontrada.");

    const { instance, ...conv } = conversation;
    const result = await sendNow(supabase, { instance, conversation: conv, text: body, source: "inbox", sentBy: userId });
    revalidatePath("/whatsapp");
    if (!result.ok) throw new Error(result.message);
  });
}

// Envio pela ficha do contato: abre (ou cria) a conversa no número escolhido.
export async function sendContactMessage(contactId: string, instanceId: string, text: string): Promise<BulkResult> {
  return runBulk(async () => {
    const { supabase, userId } = await session();
    const body = cleanText(text);
    const [{ data: contact }, { data: instance }] = await Promise.all([
      supabase.from("contacts").select("id, phone").eq("id", contactId).single(),
      supabase.from("whatsapp_instances").select("*").eq("id", instanceId).single(),
    ]);
    if (!contact) throw new Error("Contato não encontrado.");
    if (!instance) throw new Error("Selecione um número conectado.");

    const conversation = await conversationForContact(supabase, instance.id, contact);
    if (!conversation) throw new Error("O contato não tem um telefone válido (com DDD).");

    const result = await sendNow(supabase, { instance, conversation, text: body, source: "contact", sentBy: userId });
    revalidatePath(`/contacts/${contactId}`);
    revalidatePath("/whatsapp");
    if (!result.ok) throw new Error(result.message);
  });
}

export async function markConversationRead(conversationId: string): Promise<void> {
  const { supabase } = await session();
  await supabase
    .from("whatsapp_conversations")
    .update({ unread_count: 0 })
    .eq("id", conversationId)
    .gt("unread_count", 0);
}

export type CreateContactResult = { ok: true; contactId: string } | { ok: false; message: string };

// Número desconhecido não vira contato sozinho: o usuário decide aqui. O
// trigger contacts_whatsapp_link_trg vincula a conversa (e as mensagens) ao
// contato novo pelo telefone.
export async function createContactFromConversation(
  conversationId: string,
  name: string,
): Promise<CreateContactResult> {
  try {
    const { supabase } = await session();
    const trimmed = name.trim();
    if (!trimmed) throw new Error("Informe o nome do contato.");
    const { data: conversation } = await supabase
      .from("whatsapp_conversations")
      .select("id, phone, contact_id")
      .eq("id", conversationId)
      .single();
    if (!conversation) throw new Error("Conversa não encontrada.");
    if (conversation.contact_id) return { ok: true, contactId: conversation.contact_id };
    if (!conversation.phone) {
      throw new Error("O WhatsApp não informou o telefone desta conversa; cadastre o contato manualmente.");
    }

    const { data: contact, error } = await supabase
      .from("contacts")
      .insert({ name: trimmed, phone: `+${conversation.phone}` })
      .select("id")
      .single();
    if (error) throw new Error(error.message);

    // Garante o vínculo mesmo se o telefone salvo não casar pela chave (ex.: LID).
    await supabase
      .from("whatsapp_conversations")
      .update({ contact_id: contact.id })
      .eq("id", conversationId)
      .is("contact_id", null);
    await supabase
      .from("whatsapp_messages")
      .update({ contact_id: contact.id })
      .eq("conversation_id", conversationId)
      .is("contact_id", null);

    kickAutomationProcessor();
    revalidatePath("/whatsapp");
    revalidatePath("/contacts");
    return { ok: true, contactId: contact.id };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Não foi possível criar o contato." };
  }
}
