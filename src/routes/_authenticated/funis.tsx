import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { KanbanBoard, idleDaysOf, type KanbanCard } from "@/components/crm/kanban";
import { LeadDialog, LossDialog, Pick, QualificationDialog } from "@/components/crm/dialogs";
import {
  useDeals,
  useFunnels,
  useLeads,
  useLossReasons,
  useMeetings,
  useProfiles,
  useStages,
  useTasks,
  updateRow,
  logActivity,
  type Row,
} from "@/lib/crm-data";
import { PROSPECT_FUNNEL_ID, SALES_FUNNEL_ID, brl, compact, leadName } from "@/lib/crm";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { WhatsAppChat } from "@/components/crm/whatsapp-chat";
import { useWhatsAppConversations, useWhatsAppRealtime } from "@/lib/whatsapp-data";
import { runWhatsAppStageAutomations } from "@/lib/whatsapp.functions";
import { useCurrentProfile } from "@/lib/crm-data";
import { CardHistory, type HistoryTarget } from "@/components/crm/card-history";
import { NewFunnelDialog, RemoveFunnelDialog, StageDialog } from "@/components/crm/funnel-dialogs";
import { MoveCardDialog } from "@/components/crm/move-card-dialog";
import { visibleFunnelCards } from "@/lib/card-placement";
import { SQL_STAGE_ID, WON_STAGE_ID } from "@/lib/funnel-management";

export const Route = createFileRoute("/_authenticated/funis")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Funis de Prospecção e Venda — Glodeu CRM" },
      { name: "description", content: "Kanban de prospecção e venda com arrastar e soltar, alertas de estagnação e qualificação obrigatória." },
      { property: "og:title", content: "Funis de Prospecção e Venda — Glodeu CRM" },
      { property: "og:description", content: "Kanban comercial com qualificação pós-reunião obrigatória." },
    ],
  }),
  component: FunisPage,
});

function FunisPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [selectedFunnel, setFunnel] = useState<string>(PROSPECT_FUNNEL_ID);
  const [ownerFilter, setOwnerFilter] = useState("all");
  const [newLead, setNewLead] = useState(false);
  const [movingCard, setMovingCard] = useState<KanbanCard | null>(null);
  const [qualifyLead, setQualifyLead] = useState<Row | null>(null);
  const [lossTarget, setLossTarget] = useState<{ table: "leads" | "deals"; id: string } | null>(null);
  const [chatLead, setChatLead] = useState<Row | null>(null);
  const [historyTarget, setHistoryTarget] = useState<HistoryTarget | null>(null);
  const [creatingFunnel, setCreatingFunnel] = useState(false);
  const [removingFunnel, setRemovingFunnel] = useState<Row | null>(null);
  const [editingStage, setEditingStage] = useState<{ stage: Row | null; funnelId: string } | null>(null);

  const { data: allFunnels = [], isPending: loadingFunnels, isError: funnelsError, refetch: retryFunnels } = useFunnels();
  const { data: stages = [] } = useStages();
  const { data: leads = [] } = useLeads();
  const { data: deals = [] } = useDeals();
  const { data: tasks = [] } = useTasks();
  const { data: meetings = [] } = useMeetings();
  const { data: profiles = [] } = useProfiles();
  const { data: reasons = [] } = useLossReasons();
  const { data: conversations = [] } = useWhatsAppConversations();
  const { data: profile } = useCurrentProfile();
  const runAutomations = useServerFn(runWhatsAppStageAutomations);
  useWhatsAppRealtime();

  const unreadByLead = useMemo(() => {
    const map = new Map<string, number>();
    conversations.forEach((c) => {
      if (!c["lead_id"]) return;
      map.set(c["lead_id"], (map.get(c["lead_id"]) ?? 0) + Number(c["unread_count"] ?? 0));
    });
    return map;
  }, [conversations]);

  const funnels = allFunnels.filter((row) => !row["archived"]);
  const activeFunnel = funnels.find((row) => row["id"] === selectedFunnel) ?? funnels[0];
  const funnel = String(activeFunnel?.["id"] ?? "");
  const funnelStages = useMemo(
    () => stages.filter((s) => s["funnel_id"] === funnel).sort((a, b) => a["position"] - b["position"]),
    [stages, funnel],
  );
  const sqlStage = stages.find((s) => s["id"] === SQL_STAGE_ID);
  const firstSalesStage = stages
    .filter((s) => s["funnel_id"] === SALES_FUNNEL_ID)
    .sort((a, b) => a["position"] - b["position"])[0];

  const refresh = () =>
    Promise.all(
      ["funnels", "stages", "leads", "deals", "tasks", "meetings", "activities", "meeting_qualifications"].map((k) =>
        qc.invalidateQueries({ queryKey: [k] }),
      ),
    );

  const overdueByLead = useMemo(() => {
    const set = new Set<string>();
    tasks.forEach((t) => {
      if (t["status"] === "pendente" && new Date(t["due_at"]) < new Date() && t["lead_id"])
        set.add(t["lead_id"]);
    });
    return set;
  }, [tasks]);

  const cards: KanbanCard[] = useMemo(() => {
    const source = visibleFunnelCards(leads, deals, funnel);
    return source
      .filter((r) => ownerFilter === "all" || r["owner_id"] === ownerFilter)
      .map((r) => ({
        id: r["id"],
        stageId: r["stage_id"],
        title: r["__table"] === "leads" ? leadName(r) || "Lead" : r["title"],
        subtitle: r["__table"] === "leads" ? (r["company_name"] ?? r["job_title"] ?? "") : (r["source"] ?? ""),
        value: Number((r["__table"] === "leads" ? r["potential_value"] : r["value"]) ?? 0),
        owner: profiles.find((p) => p["id"] === r["owner_id"])?.["name"]?.split(" ")[0],
        temperature: r["temperature"] ?? null,
        score: r["__table"] === "leads" ? (r["lead_score"] ?? null) : (r["probability"] ?? null),
        idleDays: idleDaysOf(r),
        hasOverdueTask: overdueByLead.has(r["__table"] === "leads" ? r["id"] : r["lead_id"]),
        isNew: Date.now() - new Date(r["created_at"]).getTime() < 1000 * 60 * 60 * 24,
        unreadCount: unreadByLead.get(r["__table"] === "leads" ? r["id"] : r["lead_id"]) ?? 0,
        raw: r,
      }));
  }, [leads, deals, funnel, ownerFilter, profiles, overdueByLead, unreadByLead]);

  const totals = cards.reduce((s, c) => s + c.value, 0);

  const onMove = async (card: KanbanCard, stageId: string) => {
    const isProspect = card.raw["__table"] === "leads";
    if (isProspect && sqlStage && stageId === sqlStage["id"]) {
      const done = meetings.some((m) => m["lead_id"] === card.id && m["status"] === "realizada");
      if (!done) {
        toast.info("Registre a reunião realizada e responda a qualificação para avançar para SQL.");
      }
      setQualifyLead(card.raw);
      return;
    }
    const table = isProspect ? "leads" : "deals";
    const stage = stages.find((s) => s["id"] === stageId);
    try {
      if (!isProspect && (stage?.["id"] === WON_STAGE_ID || stage?.["name"] === "Ganho")) {
        await updateRow("deals", card.id, {
          stage_id: stageId,
          status: "ganho",
          won_at: new Date().toISOString(),
          stage_entered_at: new Date().toISOString(),
        });
      } else {
        await updateRow(table, card.id, {
          stage_id: stageId,
          stage_entered_at: new Date().toISOString(),
        });
      }
      await logActivity({
        [isProspect ? "lead_id" : "deal_id"]: card.id,
        type: "mudanca_etapa",
        title: `Movido para ${stage?.["name"]}`,
      });
      toast.success(`Movido para ${stage?.["name"]}.`);
      if (isProspect) {
        runAutomations({ data: { leadId: card.id, stageId } }).catch(() => {});
      }
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível mover o card.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Tabs value={funnel} onValueChange={setFunnel} className="min-w-0 max-w-full">
          <TabsList className="h-auto max-w-full flex-wrap justify-start">
            {funnels.map((row) => <TabsTrigger key={row["id"]} value={String(row["id"])} className="h-auto max-w-full whitespace-normal break-words">{row["name"]}</TabsTrigger>)}
          </TabsList>
        </Tabs>
        <Button variant="outline" onClick={() => setCreatingFunnel(true)}><Plus />Novo funil</Button>
        {activeFunnel && <>
          <Button variant="outline" onClick={() => setEditingStage({ stage: null, funnelId: funnel })}><Plus />Nova etapa</Button>
          <Button variant="ghost" size="icon" title="Excluir funil" aria-label="Excluir funil" onClick={() => setRemovingFunnel(activeFunnel)}><Trash2 className="text-destructive" /></Button>
        </>}
        <div className="w-56">
          <Pick
            value={ownerFilter}
            onChange={setOwnerFilter}
            options={[
              { value: "all", label: "Todos os vendedores" },
              ...profiles.map((p) => ({ value: p["id"], label: p["name"] })),
            ]}
          />
        </div>
        <div className="label-mono ml-auto">
          {cards.length} cards · {compact(totals)} ({brl(totals)})
        </div>
        {activeFunnel && (
          <Button disabled={funnelStages.length === 0} onClick={() => setNewLead(true)}>
            <Plus className="mr-2 h-4 w-4" /> Novo lead
          </Button>
        )}
      </div>

      {loadingFunnels && <p className="text-sm text-muted-foreground">Carregando funis...</p>}
      {funnelsError && <div className="space-y-2"><p className="text-sm text-destructive">Não foi possível carregar os funis.</p><Button variant="outline" onClick={() => retryFunnels()}>Tentar novamente</Button></div>}
      {!loadingFunnels && !funnelsError && !activeFunnel && <p className="text-sm text-muted-foreground">Nenhum funil cadastrado.</p>}
      {activeFunnel && funnelStages.length === 0 && <p className="text-sm text-muted-foreground">Este funil ainda não tem etapas.</p>}

      <KanbanBoard
        stages={funnelStages}
        cards={cards}
        onOpen={(c) =>
          navigate({
            to: "/leads/$leadId",
            params: { leadId: c.raw["__table"] === "leads" ? c.id : (c.raw["lead_id"] ?? c.id) },
          })
        }
        onMove={onMove}
        onEditStage={(stage) => setEditingStage({ stage, funnelId: funnel })}
        onChangeFunnel={setMovingCard}
        onHistory={(card) => setHistoryTarget(card.raw["__table"] === "leads"
          ? { title: card.title, leadId: card.id }
          : { title: card.title, dealId: card.id, ...(card.raw["lead_id"] ? { leadId: String(card.raw["lead_id"]) } : {}) })}
        onWhatsApp={(c) =>
          setChatLead(c.raw["__table"] === "leads" ? c.raw : (leads.find((l) => l["id"] === c.raw["lead_id"]) ?? null))
        }
      />

      {creatingFunnel && <NewFunnelDialog funnels={allFunnels} onClose={() => setCreatingFunnel(false)} onSaved={async (id) => { setFunnel(id); await refresh(); }} />}
      {editingStage && <StageDialog funnelId={editingStage.funnelId} stage={editingStage.stage} stages={stages.filter((stage) => stage["funnel_id"] === editingStage.funnelId)} onClose={() => setEditingStage(null)} onSaved={refresh} />}
      {removingFunnel && <RemoveFunnelDialog funnel={removingFunnel} recordCount={leads.filter((row) => row["funnel_id"] === removingFunnel["id"]).length + deals.filter((row) => row["funnel_id"] === removingFunnel["id"]).length} onClose={() => setRemovingFunnel(null)} onSaved={refresh} />}

      {movingCard && <MoveCardDialog row={movingCard.raw} table={movingCard.raw["__table"] === "leads" ? "leads" : "deals"} funnels={funnels} stages={stages} onClose={() => setMovingCard(null)} onSaved={refresh} />}

      {historyTarget && <CardHistory target={historyTarget} onClose={() => setHistoryTarget(null)} />}

      <Dialog open={!!chatLead} onOpenChange={(v) => !v && setChatLead(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>WhatsApp · {chatLead ? leadName(chatLead) : ""}</DialogTitle>
          </DialogHeader>
          {chatLead && <WhatsAppChat lead={chatLead} sellerName={profile?.["name"] ?? null} />}
        </DialogContent>
      </Dialog>

      <LeadDialog
        open={newLead}
        onOpenChange={setNewLead}
        funnels={funnels}
        stages={stages}
        profiles={profiles}
        existingLeads={leads}
        key={`${funnel}:${newLead}`}
        defaults={{ funnel_id: funnel, stage_id: funnelStages[0]?.["id"] }}
        onSaved={refresh}
      />

      <QualificationDialog
        open={!!qualifyLead}
        onOpenChange={(v) => !v && setQualifyLead(null)}
        lead={qualifyLead}
        meeting={meetings.find((m) => m["lead_id"] === qualifyLead?.["id"]) ?? null}
        profiles={profiles}
        salesFunnelId={SALES_FUNNEL_ID}
        salesStageId={firstSalesStage?.["id"]}
        onDone={refresh}
      />

      <LossDialog
        open={!!lossTarget}
        onOpenChange={(v) => !v && setLossTarget(null)}
        table={lossTarget?.table ?? "leads"}
        rowId={lossTarget?.id ?? null}
        reasons={reasons}
        onDone={refresh}
      />
    </div>
  );
}
