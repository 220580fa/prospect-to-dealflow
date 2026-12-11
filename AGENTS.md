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
