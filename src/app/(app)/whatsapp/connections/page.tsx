import { createClient } from "@/lib/supabase/server";
import { evolutionConfigured } from "@/lib/whatsapp/evolution";
import { ConnectionsClient, type ConnectionRow } from "./connections-client";

export default async function WhatsappConnectionsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: instances }, { data: profile }] = await Promise.all([
    supabase
      .from("whatsapp_instances")
      .select("*, owner:profiles!whatsapp_instances_owner_id_fkey(full_name, email)")
      .order("created_at"),
    supabase.from("profiles").select("role").eq("id", user!.id).single(),
  ]);

  const isDirector = profile?.role === "diretor_comercial";
  const rows: ConnectionRow[] = (instances ?? []).map((i) => ({
    id: i.id,
    name: i.name,
    status: i.status as ConnectionRow["status"],
    phoneNumber: i.phone_number,
    profileName: i.profile_name,
    ownerName: i.owner?.full_name ?? i.owner?.email ?? null,
    connectedAt: i.connected_at,
    canManage: isDirector || i.owner_id === user!.id || i.created_by === user!.id,
  }));

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="mb-1 text-2xl">Conexões do WhatsApp</h1>
        <p className="text-sm text-fg-3">
          Conecte os números de WhatsApp (Business ou comum) lendo o QR code com o celular. Cada vendedor
          pode conectar o próprio número.
        </p>
      </div>

      {!evolutionConfigured() ? (
        <div className="rounded-lg border border-warning bg-warning-bg p-4 text-sm text-fg-2">
          A Evolution API ainda não está configurada. Defina <code>EVOLUTION_API_URL</code> e{" "}
          <code>EVOLUTION_API_KEY</code> nas variáveis de ambiente do CRM (veja{" "}
          <code>deploy/evolution/README.md</code>).
        </div>
      ) : null}

      <ConnectionsClient rows={rows} />

      <p className="text-xs text-fg-muted">
        A conexão usa o WhatsApp Web por baixo (não é a API oficial da Meta). Evite disparos em massa para
        contatos que não esperam sua mensagem: o WhatsApp pode bloquear o número.
      </p>
    </div>
  );
}
