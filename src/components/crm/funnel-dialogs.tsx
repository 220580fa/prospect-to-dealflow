import { useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { insertRow, updateRow, type Row } from "@/lib/crm-data";
import { canRemoveFunnel, funnelSaveError, nextPosition } from "@/lib/funnel-management";

export function StageDialog({ funnelId, stages, stage, onClose, onSaved }: {
  funnelId: string; stages: Row[]; stage: Row | null; onClose: () => void; onSaved: () => void | Promise<unknown>;
}) {
  const [name, setName] = useState(String(stage?.["name"] ?? ""));
  const [saving, setSaving] = useState(false);
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || saving) return;
    setSaving(true);
    try {
      if (stage) await updateRow("stages", String(stage["id"]), { name: name.trim() });
      else await insertRow("stages", { name: name.trim(), funnel_id: funnelId, position: nextPosition(stages), color: "var(--flow)", probability: 10 });
      await onSaved();
      onClose();
      toast.success(stage ? "Etapa renomeada." : "Etapa criada.");
    } catch (error) {
      toast.error(funnelSaveError(error, "etapa"));
    } finally { setSaving(false); }
  };
  return <Dialog open onOpenChange={(open) => !saving && !open && onClose()}>
    <DialogContent className="sm:max-w-md">
      <DialogHeader><DialogTitle>{stage ? "Editar etapa" : "Nova etapa"}</DialogTitle><DialogDescription>{stage ? "Os cards e o histórico permanecem nesta etapa." : "A nova etapa será acrescentada ao final do funil."}</DialogDescription></DialogHeader>
      <form onSubmit={save} className="space-y-4">
        <div className="space-y-2"><Label htmlFor="stage-name">Nome da etapa</Label><Input id="stage-name" autoFocus maxLength={100} value={name} onChange={(e) => setName(e.target.value)} disabled={saving} required /></div>
        <DialogFooter><Button type="button" variant="outline" disabled={saving} onClick={onClose}>Cancelar</Button><Button type="submit" disabled={saving || !name.trim()}><Save />{saving ? "Salvando..." : "Salvar etapa"}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}

export function NewFunnelDialog({ funnels, onClose, onSaved }: { funnels: Row[]; onClose: () => void; onSaved: (id: string) => void | Promise<unknown> }) {
  const [name, setName] = useState("");
  const [kind, setKind] = useState("prospeccao");
  const [saving, setSaving] = useState(false);
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || saving) return;
    setSaving(true);
    try {
      const created = await insertRow("funnels", { name: name.trim(), kind, position: nextPosition(funnels), archived: false });
      await onSaved(String(created["id"]));
      onClose();
      toast.success("Funil criado.");
    } catch (error) { toast.error(funnelSaveError(error, "funil")); }
    finally { setSaving(false); }
  };
  return <Dialog open onOpenChange={(open) => !saving && !open && onClose()}>
    <DialogContent className="sm:max-w-md">
      <DialogHeader><DialogTitle>Novo funil</DialogTitle><DialogDescription>Prospecção organiza leads; venda organiza oportunidades.</DialogDescription></DialogHeader>
      <form onSubmit={save} className="space-y-4">
        <fieldset disabled={saving} className="space-y-4">
          <div className="space-y-2"><Label htmlFor="funnel-name">Nome do funil</Label><Input id="funnel-name" autoFocus value={name} maxLength={100} onChange={(e) => setName(e.target.value)} required /></div>
          <div className="space-y-2"><Label htmlFor="funnel-kind">Tipo</Label><Select value={kind} onValueChange={setKind}><SelectTrigger id="funnel-kind"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="prospeccao">Prospecção</SelectItem><SelectItem value="venda">Venda</SelectItem></SelectContent></Select></div>
        </fieldset>
        <DialogFooter><Button type="button" variant="outline" disabled={saving} onClick={onClose}>Cancelar</Button><Button type="submit" disabled={saving || !name.trim()}><Plus />{saving ? "Criando..." : "Criar funil"}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}

export function RemoveFunnelDialog({ funnel, recordCount, onClose, onSaved }: { funnel: Row; recordCount: number; onClose: () => void; onSaved: () => void | Promise<unknown> }) {
  const [saving, setSaving] = useState(false);
  const allowed = canRemoveFunnel(String(funnel["id"]), recordCount);
  const remove = async () => {
    if (!allowed || saving) return;
    setSaving(true);
    try {
      const id = String(funnel["id"]);
      const [leads, deals] = await Promise.all([
        supabase.from("leads").select("id", { count: "exact", head: true }).eq("funnel_id", id),
        supabase.from("deals").select("id", { count: "exact", head: true }).eq("funnel_id", id),
      ]);
      if (leads.error || deals.error) throw new Error("Não foi possível verificar os cards.");
      if (!canRemoveFunnel(id, (leads.count ?? 0) + (deals.count ?? 0))) throw new Error("Este funil contém cards. Mantenha-o para preservar os registros.");
      await updateRow("funnels", id, { archived: true });
      await onSaved(); onClose(); toast.success("Funil excluído da lista.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível excluir o funil."); }
    finally { setSaving(false); }
  };
  return <Dialog open onOpenChange={(open) => !saving && !open && onClose()}>
    <DialogContent className="sm:max-w-md">
      <DialogHeader><DialogTitle>Excluir funil</DialogTitle><DialogDescription className="break-words">{allowed ? `Excluir “${funnel["name"]}” da lista de funis? Suas etapas serão preservadas.` : recordCount > 0 ? `Este funil contém ${recordCount} registro(s) e não pode ser excluído para evitar a perda dos cards.` : "Os funis padrão são usados pelas integrações e pela qualificação e não podem ser excluídos."}</DialogDescription></DialogHeader>
      <DialogFooter><Button variant="outline" disabled={saving} onClick={onClose}>Cancelar</Button><Button variant="destructive" disabled={saving || !allowed} onClick={remove}><Trash2 />{saving ? "Excluindo..." : "Excluir funil"}</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}