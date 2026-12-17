import { createAdminClient } from "@/lib/supabase/admin";
import { kickAutomationProcessor } from "@/lib/automations/kick";
import { handleEvolutionWebhook } from "@/lib/whatsapp/inbound";

// Webhook da Evolution API, um por número conectado. A Evolution não assina
// as entregas, então a autenticação é o token aleatório no caminho
// (whatsapp_instances.webhook_token). Rotas de API não passam pelo proxy.ts.
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-f0-9]{48}$/.test(token)) {
    return Response.json({ error: "Não encontrado." }, { status: 404 });
  }

  const admin = createAdminClient();
  const { data: instance } = await admin
    .from("whatsapp_instances")
    .select("*")
    .eq("webhook_token", token)
    .maybeSingle();
  if (!instance) return Response.json({ error: "Não encontrado." }, { status: 404 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "JSON inválido." }, { status: 400 });
  }

  try {
    const outcome = await handleEvolutionWebhook(admin, instance, body);
    if (outcome.eventsEmitted > 0) kickAutomationProcessor();
    return Response.json({ received: true, ...outcome });
  } catch (err) {
    console.error("[whatsapp-webhook] falha ao processar:", err);
    return Response.json(
      { error: err instanceof Error ? err.message : "Falha ao processar." },
      { status: 500 },
    );
  }
}
