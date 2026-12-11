import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { History, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FOLLOWUP_CHANNELS, FOLLOWUP_RESULTS, dateTime } from "@/lib/crm";
import { insertRow, useActivities, useCurrentProfile } from "@/lib/crm-data";

export type HistoryTarget = { title: string; leadId?: string; dealId?: string };

export function CardHistory({ target, onClose }: { target: HistoryTarget; onClose: () => void }) {
  const qc = useQueryClient();
  const { data: activities = [], isPending, isError, refetch } = useActivities(target.leadId, target.dealId);
  const { data: profile } = useCurrentProfile();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [channel, setChannel] = useState("Ligação");
  const [result, setResult] = useState("Contato realizado");
  const [saving, setSaving] = useState(false);

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true);
    try {
      await insertRow("activities", {
        lead_id: target.leadId ?? null,
        deal_id: target.dealId ?? null,
        actor_id: profile?.["id"] ?? null,
        type: "interacao",
        title: title.trim(),
        description: description.trim() || null,
        channel,
        result,
        occurred_at: new Date().toISOString(),
      });
      await qc.invalidateQueries({ queryKey: ["activities"] });
      setTitle("");
      setDescription("");
      toast.success("Interação registrada.");
    } catch {
      toast.error("Não foi possível registrar a interação. Tente novamente.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 pr-6"><History className="h-5 w-5 shrink-0" /> Histórico</DialogTitle>
          <DialogDescription className="break-words">{target.title}</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-3 border-b border-border pb-5">
          <h3 className="text-sm font-semibold">Registrar interação</h3>
          <div className="space-y-2">
            <Label htmlFor="interaction-title">Assunto</Label>
            <Input id="interaction-title" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="interaction-channel">Canal</Label>
              <Select value={channel} onValueChange={setChannel}>
                <SelectTrigger id="interaction-channel"><SelectValue /></SelectTrigger>
                <SelectContent>{FOLLOWUP_CHANNELS.map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="interaction-result">Resultado</Label>
              <Select value={result} onValueChange={setResult}>
                <SelectTrigger id="interaction-result"><SelectValue /></SelectTrigger>
                <SelectContent>{FOLLOWUP_RESULTS.map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="interaction-description">Detalhes</Label>
            <Textarea id="interaction-description" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
          </div>
          <Button type="submit" disabled={saving || !title.trim()}><Save />{saving ? "Salvando..." : "Salvar interação"}</Button>
        </form>
        <div className="space-y-4" aria-live="polite">
          {isPending && <p className="text-sm text-muted-foreground">Carregando histórico...</p>}
          {isError && <div className="space-y-2"><p className="text-sm text-destructive">Não foi possível carregar o histórico.</p><Button variant="outline" onClick={() => refetch()}>Tentar novamente</Button></div>}
          {!isPending && !isError && activities.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma interação registrada ainda.</p>}
          {activities.map((activity) => (
            <article key={activity["id"]} className="space-y-1 border-l-2 border-primary/40 pl-3">
              <p className="break-words text-sm font-semibold">{activity["title"]}</p>
              {activity["description"] && <p className="text-sm whitespace-pre-wrap break-words text-muted-foreground">{activity["description"]}</p>}
              {(activity["channel"] || activity["result"]) && <p className="text-xs text-muted-foreground">{[activity["channel"], activity["result"]].filter(Boolean).join(" · ")}</p>}
              <p className="text-xs text-muted-foreground">{dateTime(activity["occurred_at"])}</p>
            </article>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}