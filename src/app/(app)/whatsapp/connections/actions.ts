"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { runBulk, type BulkResult } from "@/lib/bulk";
import {
  EvolutionError,
  connectInstance,
  connectionState,
  createInstance,
  deleteInstance,
  fetchInstanceInfo,
  logoutInstance,
  setWebhook,
  type QrCode,
} from "@/lib/whatsapp/evolution";
import { webhookUrlFor } from "@/lib/whatsapp/messages";

const PATH = "/whatsapp/connections";

async function currentUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Não autenticado.");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  return { supabase, userId: user.id, isDirector: profile?.role === "diretor_comercial" };
}

async function loadInstance(id: string, requireManage: boolean) {
  const { supabase, userId, isDirector } = await currentUser();
  const { data: instance } = await supabase.from("whatsapp_instances").select("*").eq("id", id).single();
  if (!instance) throw new Error("Número não encontrado.");
  if (requireManage && !isDirector && instance.owner_id !== userId && instance.created_by !== userId) {
    throw new Error("Só quem conectou o número (ou o diretor comercial) pode alterá-lo.");
  }
  return { supabase, instance };
}

export type ConnectResult =
  | { ok: true; id: string; state: "connected" | "connecting"; qr: QrCode | null }
  | { ok: false; message: string };

function fail(err: unknown): { ok: false; message: string } {
  return { ok: false, message: err instanceof Error ? err.message : "Não foi possível concluir a ação." };
}

// Cria a instância na Evolution (já com o webhook apontado para o CRM) e
// devolve o primeiro QR code. O nome técnico é aleatório; o nome de exibição
// é o que o usuário digitou.
export async function createConnection(formData: FormData): Promise<ConnectResult> {
  try {
    const { supabase, userId } = await currentUser();
    const name = String(formData.get("name") ?? "").trim();
    if (!name) throw new Error("Dê um nome ao número (ex.: Comercial, Renan).");

    const instanceName = `oxford-${randomBytes(5).toString("hex")}`;
    const { data: instance, error } = await supabase
      .from("whatsapp_instances")
      .insert({
        name,
        instance_name: instanceName,
        status: "connecting",
        status_changed_at: new Date().toISOString(),
        owner_id: userId,
        created_by: userId,
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);

    let qr: QrCode;
    try {
      qr = await createInstance(instanceName, webhookUrlFor(instance.webhook_token));
      if (!qr.base64) qr = await connectInstance(instanceName);
    } catch (err) {
      await supabase.from("whatsapp_instances").delete().eq("id", instance.id);
      throw err;
    }

    revalidatePath(PATH);
    return { ok: true, id: instance.id, state: "connecting", qr };
  } catch (err) {
    return fail(err);
  }
}

// Consultado pela tela do QR a cada poucos segundos. Quando conecta, grava
// número e nome do perfil; com wantQr, devolve um QR novo (eles expiram).
export async function pollConnection(id: string, wantQr: boolean): Promise<ConnectResult> {
  try {
    const { supabase, instance } = await loadInstance(id, false);
    const state = await connectionState(instance.instance_name);
    if (state === "open") {
      const info = await fetchInstanceInfo(instance.instance_name).catch(() => null);
      const now = new Date().toISOString();
      await supabase
        .from("whatsapp_instances")
        .update({
          status: "connected",
          phone_number: info?.phoneNumber ?? instance.phone_number,
          profile_name: info?.profileName ?? instance.profile_name,
          connected_at: instance.status === "connected" ? instance.connected_at : now,
          status_changed_at: instance.status === "connected" ? instance.status_changed_at : now,
          updated_at: now,
        })
        .eq("id", id);
      revalidatePath(PATH);
      return { ok: true, id, state: "connected", qr: null };
    }
    const qr = wantQr ? await connectInstance(instance.instance_name) : null;
    return { ok: true, id, state: "connecting", qr };
  } catch (err) {
    return fail(err);
  }
}

// Reconecta um número desconectado: pede um QR novo. Se a instância sumiu da
// Evolution (servidor recriado, por exemplo), cria de novo com o mesmo nome.
export async function reconnect(id: string): Promise<ConnectResult> {
  try {
    const { supabase, instance } = await loadInstance(id, true);
    const webhookUrl = webhookUrlFor(instance.webhook_token);
    let qr: QrCode;
    try {
      await setWebhook(instance.instance_name, webhookUrl);
      qr = await connectInstance(instance.instance_name);
    } catch (err) {
      if (!(err instanceof EvolutionError) || err.status !== 404) throw err;
      qr = await createInstance(instance.instance_name, webhookUrl);
      if (!qr.base64) qr = await connectInstance(instance.instance_name);
    }
    await supabase
      .from("whatsapp_instances")
      .update({ status: "connecting", status_changed_at: new Date().toISOString() })
      .eq("id", id);
    revalidatePath(PATH);
    return { ok: true, id, state: "connecting", qr };
  } catch (err) {
    return fail(err);
  }
}

export async function disconnect(id: string): Promise<BulkResult> {
  return runBulk(async () => {
    const { supabase, instance } = await loadInstance(id, true);
    try {
      await logoutInstance(instance.instance_name);
    } catch (err) {
      // Já desconectado do lado da Evolution: segue e só atualiza o CRM.
      if (!(err instanceof EvolutionError) || err.status >= 500) throw err;
    }
    await supabase
      .from("whatsapp_instances")
      .update({ status: "disconnected", status_changed_at: new Date().toISOString() })
      .eq("id", id);
    revalidatePath(PATH);
    return "Número desconectado.";
  });
}

// Exclui o número e todo o histórico de conversas dele.
export async function removeConnection(id: string): Promise<BulkResult> {
  return runBulk(async () => {
    const { supabase, instance } = await loadInstance(id, true);
    try {
      await deleteInstance(instance.instance_name);
    } catch (err) {
      if (!(err instanceof EvolutionError) || err.status >= 500) throw err;
    }
    const { error } = await supabase.from("whatsapp_instances").delete().eq("id", id);
    if (error) throw new Error(error.message);
    revalidatePath(PATH);
    revalidatePath("/whatsapp");
    return "Número excluído.";
  });
}

export async function renameConnection(id: string, name: string): Promise<BulkResult> {
  return runBulk(async () => {
    const { supabase } = await loadInstance(id, true);
    const trimmed = name.trim();
    if (!trimmed) throw new Error("Informe um nome.");
    const { error } = await supabase.from("whatsapp_instances").update({ name: trimmed }).eq("id", id);
    if (error) throw new Error(error.message);
    revalidatePath(PATH);
    return "Nome atualizado.";
  });
}
