import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { InboxClient, type InboxConversation, type InboxMessage } from "./inbox-client";

type SearchParams = Promise<{ c?: string; instance?: string; q?: string; filter?: string }>;

// Remove caracteres que quebram o filtro `or` do PostgREST.
function sanitize(q: string): string {
  return q.replace(/[,()*%\\]/g, " ").trim();
}

export default async function WhatsappInboxPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const supabase = await createClient();
  const q = sanitize(params.q ?? "");

  const { data: instances } = await supabase
    .from("whatsapp_instances")
    .select("id, name, status")
    .order("created_at");

  let query = supabase
    .from("whatsapp_conversations")
    .select(
      "id, instance_id, phone, push_name, contact_id, last_message_at, last_message_preview, last_message_direction, unread_count, contact:contacts(name)",
    )
    .not("last_message_at", "is", null)
    .order("last_message_at", { ascending: false })
    .limit(100);
  if (params.instance) query = query.eq("instance_id", params.instance);
  if (params.filter === "unread") query = query.gt("unread_count", 0);
  if (params.filter === "unknown") query = query.is("contact_id", null);
  if (q) {
    const digits = q.replace(/\D/g, "");
    const { data: matches } = await supabase.from("contacts").select("id").ilike("name", `%${q}%`).limit(200);
    const filters = [`push_name.ilike.%${q}%`];
    if (digits.length >= 4) filters.push(`phone.ilike.%${digits}%`);
    if (matches?.length) filters.push(`contact_id.in.(${matches.map((m) => m.id).join(",")})`);
    query = query.or(filters.join(","));
  }
  const { data: conversations } = await query;

  const instanceName = new Map((instances ?? []).map((i) => [i.id, i.name]));
  const rows: InboxConversation[] = (conversations ?? []).map((c) => ({
    id: c.id,
    instanceName: instanceName.get(c.instance_id) ?? "",
    title: c.contact?.name ?? c.push_name ?? (c.phone ? `+${c.phone}` : "Contato do WhatsApp"),
    phone: c.phone,
    pushName: c.push_name,
    contactId: c.contact_id,
    lastMessageAt: c.last_message_at,
    preview: c.last_message_preview,
    lastDirection: c.last_message_direction,
    unread: c.unread_count,
  }));

  let selected: InboxConversation | null = null;
  let messages: InboxMessage[] = [];
  let selectedInstanceConnected = false;
  if (params.c) {
    const { data: conv } = await supabase
      .from("whatsapp_conversations")
      .select(
        "id, instance_id, phone, push_name, contact_id, last_message_at, last_message_preview, last_message_direction, unread_count, contact:contacts(name)",
      )
      .eq("id", params.c)
      .maybeSingle();
    if (conv) {
      selected = rows.find((r) => r.id === conv.id) ?? {
        id: conv.id,
        instanceName: instanceName.get(conv.instance_id) ?? "",
        title: conv.contact?.name ?? conv.push_name ?? (conv.phone ? `+${conv.phone}` : "Contato do WhatsApp"),
        phone: conv.phone,
        pushName: conv.push_name,
        contactId: conv.contact_id,
        lastMessageAt: conv.last_message_at,
        preview: conv.last_message_preview,
        lastDirection: conv.last_message_direction,
        unread: conv.unread_count,
      };
      selectedInstanceConnected = instances?.find((i) => i.id === conv.instance_id)?.status === "connected";
      const { data: msgs } = await supabase
        .from("whatsapp_messages")
        .select("id, direction, message_type, body, status, source, error, sent_at, created_at, sender:profiles(full_name, email)")
        .eq("conversation_id", conv.id)
        .order("created_at", { ascending: false })
        .limit(200);
      messages = (msgs ?? []).reverse().map((m) => ({
        id: m.id,
        direction: m.direction as InboxMessage["direction"],
        type: m.message_type,
        body: m.body,
        status: m.status,
        source: m.source,
        error: m.error,
        at: m.sent_at ?? m.created_at,
        senderName: m.sender?.full_name ?? m.sender?.email ?? null,
      }));
    }
  }

  if (!instances?.length) {
    return (
      <div className="max-w-3xl">
        <h1 className="mb-1 text-2xl">Conversas</h1>
        <div className="mt-6 rounded-lg border border-border-1 bg-oxford-white p-8 text-center text-sm text-fg-3">
          Nenhum número de WhatsApp conectado.{" "}
          <Link href="/whatsapp/connections" className="text-fg-brand hover:underline">
            Conectar um número
          </Link>
          .
        </div>
      </div>
    );
  }

  return (
    <InboxClient
      instances={(instances ?? []).map((i) => ({ id: i.id, name: i.name }))}
      conversations={rows}
      selected={selected}
      selectedInstanceConnected={selectedInstanceConnected}
      messages={messages}
      filters={{ instance: params.instance ?? "", q: params.q ?? "", filter: params.filter ?? "" }}
    />
  );
}
