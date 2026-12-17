"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AlertCircle, Check, CheckCheck, Clock, Loader2, Search, Send, UserPlus } from "lucide-react";
import { formatPhone, messagePreview } from "@/lib/whatsapp/phone";
import { createContactFromConversation, markConversationRead, sendConversationMessage } from "./actions";

export type InboxConversation = {
  id: string;
  instanceName: string;
  title: string;
  phone: string | null;
  pushName: string | null;
  contactId: string | null;
  lastMessageAt: string | null;
  preview: string | null;
  lastDirection: string | null;
  unread: number;
};

export type InboxMessage = {
  id: string;
  direction: "inbound" | "outbound";
  type: string;
  body: string | null;
  status: string;
  source: string;
  error: string | null;
  at: string;
  senderName: string | null;
};

const POLL_MS = 5_000;

const inputClass =
  "w-full rounded-md border border-border-1 px-3 py-2 text-sm focus:border-border-brand focus:outline-none";

function shortTime(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  }
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

// Atualiza a página (RSC) periodicamente enquanto a aba estiver visível: as
// mensagens novas chegam pelo webhook da Evolution e vão direto para o banco.
function usePolling() {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, POLL_MS);
    return () => clearInterval(id);
  }, [router]);
}

export function InboxClient({
  instances,
  conversations,
  selected,
  selectedInstanceConnected,
  messages,
  filters,
}: {
  instances: { id: string; name: string }[];
  conversations: InboxConversation[];
  selected: InboxConversation | null;
  selectedInstanceConnected: boolean;
  messages: InboxMessage[];
  filters: { instance: string; q: string; filter: string };
}) {
  usePolling();
  const router = useRouter();
  const pathname = usePathname();
  const [search, setSearch] = useState(filters.q);

  function hrefWith(changes: Record<string, string | null>): string {
    const params = new URLSearchParams();
    const merged = { instance: filters.instance, q: filters.q, filter: filters.filter, c: selected?.id ?? "", ...changes };
    for (const [key, value] of Object.entries(merged)) if (value) params.set(key, value);
    const qs = params.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }

  // Abrir a conversa zera o contador de não lidas.
  const selectedId = selected?.id;
  const selectedUnread = selected?.unread ?? 0;
  useEffect(() => {
    if (!selectedId || selectedUnread === 0) return;
    markConversationRead(selectedId).then(() => router.refresh());
  }, [selectedId, selectedUnread, router]);

  const tabs = [
    { value: "", label: "Todas" },
    { value: "unread", label: "Não lidas" },
    { value: "unknown", label: "Sem contato" },
  ];

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden rounded-lg border border-border-1 bg-oxford-white">
      <aside className="flex w-80 shrink-0 flex-col border-r border-border-1">
        <div className="space-y-2 border-b border-border-1 p-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              router.push(hrefWith({ q: search.trim() || null, c: null }));
            }}
            className="relative"
          >
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar nome ou telefone"
              className={`${inputClass} pl-8`}
            />
          </form>
          {instances.length > 1 ? (
            <select
              value={filters.instance}
              onChange={(e) => router.push(hrefWith({ instance: e.target.value || null, c: null }))}
              className={inputClass}
            >
              <option value="">Todos os números</option>
              {instances.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
            </select>
          ) : null}
          <div className="flex gap-1">
            {tabs.map((tab) => (
              <Link
                key={tab.value}
                href={hrefWith({ filter: tab.value || null, c: null })}
                className={`rounded-md px-2 py-1 text-xs ${
                  filters.filter === tab.value ? "bg-oxford-blue text-white" : "text-fg-2 hover:bg-bg-surface-2"
                }`}
              >
                {tab.label}
              </Link>
            ))}
          </div>
        </div>

        <ul className="flex-1 divide-y divide-border-1 overflow-y-auto">
          {conversations.length ? (
            conversations.map((c) => (
              <li key={c.id}>
                <Link
                  href={hrefWith({ c: c.id })}
                  className={`block px-3 py-2.5 ${selected?.id === c.id ? "bg-bg-surface-2" : "hover:bg-bg-surface-2"}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`truncate text-sm ${c.unread ? "font-semibold text-fg-1" : "text-fg-1"}`}>
                      {c.title}
                    </span>
                    <span className="shrink-0 text-xs text-fg-muted">{shortTime(c.lastMessageAt)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs text-fg-3">
                      {c.lastDirection === "outbound" ? "Você: " : ""}
                      {c.preview}
                    </span>
                    {c.unread ? (
                      <span className="shrink-0 rounded-full bg-success px-1.5 text-xs text-white">{c.unread}</span>
                    ) : null}
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-[11px] text-fg-muted">
                    {instances.length > 1 ? <span>{c.instanceName}</span> : null}
                    {!c.contactId ? <span className="text-warning">Sem contato</span> : null}
                  </div>
                </Link>
              </li>
            ))
          ) : (
            <li className="px-3 py-8 text-center text-sm text-fg-muted">Nenhuma conversa.</li>
          )}
        </ul>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col">
        {selected ? (
          <Thread
            key={selected.id}
            conversation={selected}
            messages={messages}
            instanceConnected={selectedInstanceConnected}
          />
        ) : (
          <div className="flex flex-1 items-center justify-center text-sm text-fg-muted">
            Selecione uma conversa.
          </div>
        )}
      </section>
    </div>
  );
}

function Thread({
  conversation,
  messages,
  instanceConnected,
}: {
  conversation: InboxConversation;
  messages: InboxMessage[];
  instanceConnected: boolean;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastId = messages.at(-1)?.id;

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lastId]);

  return (
    <>
      <header className="flex items-center justify-between gap-4 border-b border-border-1 px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-fg-1">{conversation.title}</p>
          <p className="text-xs text-fg-3">
            {conversation.phone ? formatPhone(conversation.phone) : "Telefone não informado"} · {conversation.instanceName}
          </p>
        </div>
        {conversation.contactId ? (
          <Link
            href={`/contacts/${conversation.contactId}`}
            className="shrink-0 rounded-md border border-border-1 px-3 py-1.5 text-xs text-fg-2 hover:bg-bg-surface-2"
          >
            Abrir contato
          </Link>
        ) : (
          <CreateContactButton conversation={conversation} />
        )}
      </header>

      <div ref={scrollRef} className="flex-1 space-y-2 overflow-y-auto bg-bg-surface-2 px-4 py-4">
        {messages.map((m) => (
          <MessageBubble key={m.id} message={m} />
        ))}
      </div>

      <Composer conversationId={conversation.id} disabled={!instanceConnected} />
    </>
  );
}

function StatusIcon({ status }: { status: string }) {
  if (status === "queued" || status === "sending") return <Clock size={12} />;
  if (status === "sent") return <Check size={12} />;
  if (status === "delivered") return <CheckCheck size={12} />;
  if (status === "read") return <CheckCheck size={12} className="text-oxford-blue-400" />;
  if (status === "failed") return <AlertCircle size={12} className="text-danger" />;
  return null;
}

const SOURCE_LABEL: Record<string, string> = {
  automation: "Automação",
  phone: "Pelo celular",
};

function MessageBubble({ message }: { message: InboxMessage }) {
  const outbound = message.direction === "outbound";
  const text = messagePreview(message.type, message.body);
  const label = message.senderName ?? SOURCE_LABEL[message.source] ?? null;
  return (
    <div className={`flex ${outbound ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[75%] rounded-lg px-3 py-2 text-sm shadow-sm ${
          outbound ? "bg-success-bg text-fg-1" : "bg-oxford-white text-fg-1"
        }`}
      >
        {outbound && label ? <p className="mb-0.5 text-[11px] text-fg-muted">{label}</p> : null}
        <p className="whitespace-pre-wrap break-words">{text}</p>
        <div className="mt-1 flex items-center justify-end gap-1 text-[11px] text-fg-muted">
          <span>{shortTime(message.at)}</span>
          {outbound ? <StatusIcon status={message.status} /> : null}
        </div>
        {message.status === "failed" && message.error ? (
          <p className="mt-1 text-[11px] text-danger">{message.error}</p>
        ) : null}
      </div>
    </div>
  );
}

function Composer({ conversationId, disabled }: { conversationId: string; disabled: boolean }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function send() {
    const body = text.trim();
    if (!body || isPending) return;
    setError(null);
    startTransition(async () => {
      const result = await sendConversationMessage(conversationId, body);
      if (result.ok) setText("");
      else setError(result.message);
      router.refresh();
    });
  }

  return (
    <div className="border-t border-border-1 p-3">
      {disabled ? (
        <p className="mb-2 text-xs text-warning">
          Este número está desconectado.{" "}
          <Link href="/whatsapp/connections" className="underline">
            Reconectar
          </Link>
        </p>
      ) : null}
      {error ? <p className="mb-2 text-xs text-danger">{error}</p> : null}
      <div className="flex items-end gap-2">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          rows={2}
          disabled={disabled}
          placeholder="Escreva uma mensagem (Enter envia, Shift+Enter quebra linha)"
          className={`${inputClass} resize-none`}
        />
        <button
          type="button"
          onClick={send}
          disabled={disabled || isPending || !text.trim()}
          className="rounded-md bg-oxford-blue p-2.5 text-white hover:bg-oxford-blue-600 disabled:opacity-50"
          aria-label="Enviar"
        >
          {isPending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
        </button>
      </div>
    </div>
  );
}

function CreateContactButton({ conversation }: { conversation: InboxConversation }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(conversation.pushName ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex shrink-0 items-center gap-1.5 rounded-md border border-border-1 px-3 py-1.5 text-xs text-fg-2 hover:bg-bg-surface-2"
      >
        <UserPlus size={14} />
        Criar contato
      </button>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        startTransition(async () => {
          const result = await createContactFromConversation(conversation.id, name);
          if (!result.ok) {
            setError(result.message);
            return;
          }
          setOpen(false);
          router.refresh();
        });
      }}
      className="flex shrink-0 items-center gap-2"
    >
      {error ? <span className="max-w-48 text-xs text-danger">{error}</span> : null}
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Nome do contato"
        autoFocus
        className="w-44 rounded-md border border-border-1 px-2 py-1 text-xs focus:border-border-brand focus:outline-none"
      />
      <button
        type="submit"
        disabled={isPending}
        className="rounded-md bg-oxford-blue px-3 py-1.5 text-xs text-white hover:bg-oxford-blue-600 disabled:opacity-60"
      >
        Salvar
      </button>
      <button type="button" onClick={() => setOpen(false)} className="text-xs text-fg-muted hover:text-fg-1">
        Cancelar
      </button>
    </form>
  );
}
