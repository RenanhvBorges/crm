// Helpers de telefone/JID do WhatsApp, sem dependências de servidor.

// Mesma regra da função SQL whatsapp_phone_key: só dígitos, DDI 55 em número
// nacional e celular BR sem o 9º dígito (o WhatsApp entrega números antigos
// sem ele). Serve para casar o mesmo telefone escrito de jeitos diferentes.
export function phoneKey(phone: string | null | undefined): string | null {
  let d = (phone ?? "").replace(/\D/g, "");
  if (!d) return null;
  if ((d.length === 10 || d.length === 11) && d[0] !== "0") d = `55${d}`;
  if (/^55[1-9][0-9]9[0-9]{8}$/.test(d)) d = d.slice(0, 4) + d.slice(5);
  return d;
}

// Número para envio: só dígitos, com DDI 55 quando vier no formato nacional.
// O 9º dígito é mantido: a Evolution resolve o JID certo no envio.
export function phoneForSending(phone: string | null | undefined): string | null {
  const d = (phone ?? "").replace(/\D/g, "");
  if (d.length < 10) return null;
  if ((d.length === 10 || d.length === 11) && d[0] !== "0") return `55${d}`;
  return d;
}

export function jidToPhone(jid: string | null | undefined): string | null {
  if (!jid || !jid.endsWith("@s.whatsapp.net")) return null;
  return jid.split("@")[0].split(":")[0] || null;
}

// Conversas que o CRM ignora: grupos, status, canais e listas de transmissão.
export function isIgnoredJid(jid: string): boolean {
  return (
    jid.endsWith("@g.us") ||
    jid.endsWith("@broadcast") ||
    jid.endsWith("@newsletter") ||
    jid === "status@broadcast"
  );
}

// "+55 (11) 99999-9999" para exibição; devolve o original se não reconhecer.
export function formatPhone(phone: string | null | undefined): string {
  const d = (phone ?? "").replace(/\D/g, "");
  if (d.startsWith("55") && (d.length === 12 || d.length === 13)) {
    const ddd = d.slice(2, 4);
    const rest = d.slice(4);
    const split = rest.length - 4;
    return `+55 (${ddd}) ${rest.slice(0, split)}-${rest.slice(split)}`;
  }
  return phone ?? "";
}

export const MESSAGE_TYPE_LABEL: Record<string, string> = {
  image: "Imagem",
  video: "Vídeo",
  audio: "Áudio",
  document: "Documento",
  sticker: "Figurinha",
  location: "Localização",
  contact: "Contato",
  other: "Mensagem",
};

export function messagePreview(type: string, body: string | null): string {
  if (type === "text") return body ?? "";
  const label = `[${MESSAGE_TYPE_LABEL[type] ?? "Mensagem"}]`;
  return body ? `${label} ${body}` : label;
}
