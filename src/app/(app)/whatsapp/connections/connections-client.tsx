"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Smartphone, Trash2, X } from "lucide-react";
import type { BulkResult } from "@/lib/bulk";
import type { QrCode } from "@/lib/whatsapp/evolution";
import { formatPhone } from "@/lib/whatsapp/phone";
import {
  createConnection,
  disconnect,
  pollConnection,
  reconnect,
  removeConnection,
  type ConnectResult,
} from "./actions";

export type ConnectionRow = {
  id: string;
  name: string;
  status: "connected" | "connecting" | "disconnected";
  phoneNumber: string | null;
  profileName: string | null;
  ownerName: string | null;
  connectedAt: string | null;
  canManage: boolean;
};

const inputClass =
  "w-full rounded-md border border-border-1 px-3 py-2 text-sm focus:border-border-brand focus:outline-none";
const primaryButton =
  "rounded-md bg-oxford-blue px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-oxford-blue-600 disabled:opacity-60";
const smallButton =
  "rounded-md border border-border-1 px-3 py-1.5 text-xs text-fg-2 hover:bg-bg-surface-2 disabled:opacity-50";

const STATUS: Record<ConnectionRow["status"], { label: string; className: string }> = {
  connected: { label: "Conectado", className: "bg-success-bg text-success" },
  connecting: { label: "Aguardando leitura do QR", className: "bg-warning-bg text-warning" },
  disconnected: { label: "Desconectado", className: "bg-danger-bg text-danger" },
};

export function ConnectionsClient({ rows }: { rows: ConnectionRow[] }) {
  const router = useRouter();
  const [dialog, setDialog] = useState<{ id: string; qr: QrCode | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  function openFrom(result: ConnectResult) {
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setError(null);
    if (result.state === "connected") {
      router.refresh();
      return;
    }
    setDialog({ id: result.id, qr: result.qr });
  }

  return (
    <div className="space-y-4">
      <form
        ref={formRef}
        action={(formData) =>
          startTransition(async () => {
            const result = await createConnection(formData);
            if (result.ok) formRef.current?.reset();
            openFrom(result);
          })
        }
        className="flex items-end gap-3 rounded-lg border border-border-1 bg-oxford-white p-4"
      >
        <div className="flex-1">
          <label htmlFor="wa_name" className="mb-1 block text-sm font-medium text-fg-2">
            Novo número
          </label>
          <input id="wa_name" name="name" placeholder="Ex.: Comercial, Renan" className={inputClass} required />
        </div>
        <button type="submit" disabled={isPending} className={`${primaryButton} flex items-center gap-2`}>
          {isPending ? <Loader2 size={16} className="animate-spin" /> : <Smartphone size={16} strokeWidth={1.5} />}
          Conectar número
        </button>
      </form>

      {error ? <p className="text-sm text-danger">{error}</p> : null}

      <div className="rounded-lg border border-border-1 bg-oxford-white">
        {rows.length ? (
          <ul className="divide-y divide-border-1">
            {rows.map((row) => (
              <ConnectionItem
                key={row.id}
                row={row}
                onReconnect={() =>
                  startTransition(async () => {
                    openFrom(await reconnect(row.id));
                  })
                }
                busy={isPending}
              />
            ))}
          </ul>
        ) : (
          <p className="px-4 py-8 text-center text-sm text-fg-muted">Nenhum número conectado ainda.</p>
        )}
      </div>

      {dialog ? (
        <QrDialog
          id={dialog.id}
          initialQr={dialog.qr}
          onClose={() => {
            setDialog(null);
            router.refresh();
          }}
        />
      ) : null}
    </div>
  );
}

function ConnectionItem({
  row,
  onReconnect,
  busy,
}: {
  row: ConnectionRow;
  onReconnect: () => void;
  busy: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<BulkResult | null>(null);
  const status = STATUS[row.status];

  function run(action: () => Promise<BulkResult>) {
    setResult(null);
    startTransition(async () => {
      const r = await action();
      setResult(r.ok ? null : r);
      router.refresh();
    });
  }

  return (
    <li className="flex items-center justify-between gap-4 px-4 py-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-fg-1">{row.name}</span>
          <span className={`rounded px-2 py-0.5 text-xs ${status.className}`}>{status.label}</span>
        </div>
        <p className="text-xs text-fg-3">
          {row.phoneNumber ? formatPhone(row.phoneNumber) : "Número ainda não lido"}
          {row.profileName ? ` · ${row.profileName}` : ""}
          {row.ownerName ? ` · Responsável: ${row.ownerName}` : ""}
        </p>
        {result && !result.ok ? <p className="text-xs text-danger">{result.message}</p> : null}
      </div>

      {row.canManage ? (
        <div className="flex shrink-0 items-center gap-2">
          {row.status === "connected" ? (
            <button
              type="button"
              disabled={isPending}
              onClick={() => {
                if (confirm(`Desconectar o número "${row.name}"? O histórico continua salvo.`)) {
                  run(() => disconnect(row.id));
                }
              }}
              className={smallButton}
            >
              Desconectar
            </button>
          ) : (
            <button type="button" disabled={busy || isPending} onClick={onReconnect} className={smallButton}>
              {row.status === "connecting" ? "Mostrar QR code" : "Reconectar"}
            </button>
          )}
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              if (
                confirm(
                  `Excluir o número "${row.name}"? Todas as conversas e mensagens dele serão apagadas do CRM.`,
                )
              ) {
                run(() => removeConnection(row.id));
              }
            }}
            className="text-fg-muted hover:text-danger disabled:opacity-60"
            aria-label="Excluir número"
          >
            <Trash2 size={16} strokeWidth={1.5} />
          </button>
        </div>
      ) : null}
    </li>
  );
}

// Janela do QR code: consulta o status a cada 3 s e pede um QR novo a cada
// ~20 s (o WhatsApp invalida o anterior). Fecha sozinha ao conectar.
const POLL_MS = 3_000;
const QR_REFRESH_MS = 20_000;

function QrDialog({ id, initialQr, onClose }: { id: string; initialQr: QrCode | null; onClose: () => void }) {
  const [qr, setQr] = useState<QrCode | null>(initialQr);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Quando o QR atual foi recebido; null = ainda não medido (o QR inicial,
  // se veio, conta como recebido no primeiro tick).
  const lastQrAt = useRef<number | null>(null);
  const hadInitialQr = useRef(Boolean(initialQr?.base64));
  // Ref para o efeito de polling não reiniciar a cada render do pai.
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    async function tick() {
      if (lastQrAt.current === null) lastQrAt.current = hadInitialQr.current ? Date.now() - POLL_MS : 0;
      const wantQr = Date.now() - lastQrAt.current >= QR_REFRESH_MS;
      const result = await pollConnection(id, wantQr);
      if (cancelled) return;
      if (!result.ok) {
        setError(result.message);
      } else if (result.state === "connected") {
        setConnected(true);
        setTimeout(() => !cancelled && closeRef.current(), 1_500);
        return;
      } else {
        setError(null);
        if (result.qr?.base64) {
          setQr(result.qr);
          lastQrAt.current = Date.now();
        }
      }
      timer = setTimeout(tick, POLL_MS);
    }

    timer = setTimeout(tick, POLL_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [id]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/40 p-4">
      <div className="w-full max-w-md rounded-lg bg-oxford-white p-6 shadow-xl">
        <div className="mb-4 flex items-start justify-between">
          <h2 className="text-lg">Conectar WhatsApp</h2>
          <button type="button" onClick={onClose} className="text-fg-muted hover:text-fg-1" aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        {connected ? (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <CheckCircle2 size={48} className="text-success" />
            <p className="text-sm text-fg-2">Número conectado!</p>
          </div>
        ) : (
          <>
            <div className="flex h-72 items-center justify-center rounded-md border border-border-1 bg-bg-surface-2">
              {qr?.base64 ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qr.base64} alt="QR code do WhatsApp" className="h-64 w-64" />
              ) : (
                <Loader2 size={28} className="animate-spin text-fg-muted" />
              )}
            </div>
            {qr?.pairingCode ? (
              <p className="mt-2 text-center text-xs text-fg-3">
                Ou use o código de pareamento: <strong className="tracking-widest">{qr.pairingCode}</strong>
              </p>
            ) : null}
            <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm text-fg-2">
              <li>Abra o WhatsApp no celular.</li>
              <li>
                Toque em <strong>Mais opções</strong> (ou <strong>Configurações</strong>) →{" "}
                <strong>Dispositivos conectados</strong>.
              </li>
              <li>
                Toque em <strong>Conectar dispositivo</strong> e aponte a câmera para o QR code.
              </li>
            </ol>
            {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
            <p className="mt-3 text-xs text-fg-muted">O QR code é renovado automaticamente.</p>
          </>
        )}
      </div>
    </div>
  );
}
