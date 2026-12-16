import { useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field, Pick } from "@/components/crm/dialogs";
import { cardPlacement, destinationStages } from "@/lib/card-placement";
import { crmSaveError } from "@/lib/crm-write";
import { logActivity, updateRow, type Row } from "@/lib/crm-data";

export function MoveCardDialog({ row, table, funnels, stages, onClose, onSaved }: { row: Row; table: "leads" | "deals"; funnels: Row[]; stages: Row[]; onClose: () => void; onSaved: () => Promise<unknown> }) {
  const [funnelId, setFunnelId] = useState(String(row["funnel_id"] ?? ""));
  const [stageId, setStageId] = useState(String(row["stage_id"] ?? ""));
  const [saving, setSaving] = useState(false);
  const options = destinationStages(stages, funnelId);
  async function save() {
    if (saving) return;
    setSaving(true);
    try {
      const placement = cardPlacement(funnels, stages, funnelId, stageId, table, row["stage_id"]);
      await updateRow(table, row["id"], { ...placement, stage_entered_at: new Date().toISOString() });
      await logActivity({ [table === "leads" ? "lead_id" : "deal_id"]: row["id"], type: "mudanca_funil", title: `Movido para ${funnels.find((f) => f["id"] === funnelId)?.["name"]}`, description: `Etapa: ${options.find((s) => s["id"] === stageId)?.["name"]}` });
      await onSaved();
      toast.success("Card movido para o funil selecionado.");
      onClose();
    } catch (error) { toast.error(crmSaveError(error)); } finally { setSaving(false); }
  }
  return <Dialog open onOpenChange={(open) => !open && !saving && onClose()}><DialogContent>
    <DialogHeader><DialogTitle>Mudar funil</DialogTitle><DialogDescription>Escolha o destino do card. Dados, histórico e vínculos serão preservados; esta ação não converte o lead em oportunidade.</DialogDescription></DialogHeader>
    <Field label="Funil de destino"><Pick value={funnelId} onChange={(id) => { setFunnelId(id); setStageId(destinationStages(stages, id)[0]?.["id"] ?? ""); }} options={funnels.filter((f) => !f["archived"]).map((f) => ({ value: f["id"], label: f["name"] }))} /></Field>
    <Field label="Etapa de destino"><Pick value={stageId} onChange={setStageId} options={options.map((s) => ({ value: s["id"], label: s["name"] }))} /></Field>
    {!options.length && <p className="text-sm text-destructive">Adicione uma etapa neste funil antes de mover o card.</p>}
    <DialogFooter><Button variant="ghost" disabled={saving} onClick={onClose}>Cancelar</Button><Button disabled={saving || !options.length || (funnelId === row["funnel_id"] && stageId === row["stage_id"])} onClick={save}>Mover card</Button></DialogFooter>
  </DialogContent></Dialog>;
}