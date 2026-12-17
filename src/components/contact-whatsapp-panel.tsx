"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Send } from "lucide-react";
import { messagePreview } from "@/lib/whatsapp/phone";
import { sendContactMessage } from "@/app/(app)/whatsapp/actions";

export type ContactWhatsappMessage = {
  id: string;
  direction: "inbound" | "outbound";
  type: string;
  body: string | null;
  status: string;
  error: string | null;
  at: string;
  instanceName: string;
  conversationId: string;
};

const STATUS_LABEL: Record<string, string> = {
  queued: "na fila",
  sending: "enviando",
  sent: "enviada",
  delivered: "entregue",
  read: "lida",
  failed: "falhou",
};

// Últimas mensagens do contato em qualquer número conectado + envio rápido.
export function ContactWhatsappPanel({
  contactId,
  hasPhone,
  instances,
  messages,
}: {
  contactId: string;
  hasPhone: boolean;
  instances: { id: string; name: string; status: string }[];
  messages: ContactWhatsappMessage[];
}) {
  const router = useRouter();
  const connected = instances.filter((i) => i.status === "connected");
  const [instanceId, setInstanceId] = useState(connected[0]?.id ?? "");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const lastConversation = messages.at(-1)?.conversationId;

  function send() {
    if (!text.trim() || !instanceId) return;
    setError(null);
    startTransition(async () => {
      const result = await sendContactMessage(contactId, instanceId, text);
      if (result.ok) setText("");
      else setError(result.message);
      router.refresh();
    });
  }

  return (
    <div className="rounded-lg border border-border-1 bg-oxford-white">
      <div className="max-h-80 space-y-2 overflow-y-auto bg-bg-surface-2 px-4 py-3">
        {messages.length ? (
          messages.map((m) => (
            <div key={m.id} className={`flex ${m.direction === "outbound" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[80%] rounded-lg px-3 py-1.5 text-sm ${
                  m.direction === "outbound" ? "bg-success-bg" : "bg-oxford-white"
                }`}
              >
                <p className="whitespace-pre-wrap break-words text-fg-1">{messagePreview(m.type, m.body)}</p>
                <p className="mt-0.5 text-right text-[11px] text-fg-muted">
                  {new Date(m.at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                  {instances.length > 1 ? ` · ${m.instanceName}` : ""}
                  {m.direction === "outbound" ? ` · ${STATUS_LABEL[m.status] ?? m.status}` : ""}
                </p>
                {m.status === "failed" && m.error ? <p className="text-[11px] text-danger">{m.error}</p> : null}
              </div>
            </div>
          ))
        ) : (
          <p className="py-4 text-center text-sm text-fg-muted">Nenhuma mensagem de WhatsApp com este contato.</p>
        )}
      </div>

      <div className="space-y-2 border-t border-border-1 p-3">
        {!instances.length ? (
          <p className="text-xs text-fg-muted">
            Nenhum número conectado.{" "}
            <Link href="/whatsapp/connections" className="text-fg-brand hover:underline">
              Conectar um número
            </Link>
          </p>
        ) : !hasPhone ? (
          <p className="text-xs text-fg-muted">Cadastre o telefone do contato (com DDD) para enviar mensagens.</p>
        ) : (
          <>
            {error ? <p className="text-xs text-danger">{error}</p> : null}
            <div className="flex items-end gap-2">
              {connected.length > 1 ? (
                <select
                  value={instanceId}
                  onChange={(e) => setInstanceId(e.target.value)}
                  className="rounded-md border border-border-1 px-2 py-2 text-sm focus:border-border-brand focus:outline-none"
                >
                  {connected.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name}
                    </option>
                  ))}
                </select>
              ) : null}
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
                disabled={!connected.length}
                placeholder={connected.length ? "Mensagem de WhatsApp" : "Nenhum número conectado no momento"}
                className="w-full resize-none rounded-md border border-border-1 px-3 py-2 text-sm focus:border-border-brand focus:outline-none"
              />
              <button
                type="button"
                onClick={send}
                disabled={isPending || !text.trim() || !instanceId}
                className="rounded-md bg-oxford-blue p-2.5 text-white hover:bg-oxford-blue-600 disabled:opacity-50"
                aria-label="Enviar WhatsApp"
              >
                {isPending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
              </button>
            </div>
          </>
        )}
        {lastConversation ? (
          <Link href={`/whatsapp?c=${lastConversation}`} className="block text-xs text-fg-brand hover:underline">
            Abrir em Conversas
          </Link>
        ) : null}
      </div>
    </div>
  );
}
