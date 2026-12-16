<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Funnel card histories and the lead Timeline share InteractionHistory backed by activities, scoped by lead_id for prospects and deal_id for sales; edits update only interaction content so the original record associations and occurrence date stay intact.
- Funnel management uses existing funnels/stages through RLS-aware browser CRUD and funnel.kind for board selection; removing an empty custom funnel archives it to retain references, while integration funnels remain protected.
- Identify built-in qualification and won stages by stable IDs rather than editable names so renaming columns preserves their workflow behavior.
- CRM writes share validation and PostgREST error normalization in crm-write.ts so creation, editing and status updates report failures consistently without bypassing RLS.
- Multi-record lead qualification uses the SECURITY INVOKER qualify_crm_lead transaction so questionnaire, opportunity, task and conversion commit together, preserving existing access policies.
- Reopenable CRM dialogs mount their form only while open and await query refreshes before closing so immediate reopening uses fresh persisted values; lead edits resolve stages within the lead's own funnel.
- Funnel boards show active leads and open deals by their actual funnel_id, regardless of funnel kind; moving cards changes placement without converting or duplicating records, so identity and histories remain intact.
- Lead creation, editing and card transfers validate active destination funnels and matching stages through card-placement.ts; entering built-in SQL still requires qualification.
