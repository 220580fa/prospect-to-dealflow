CREATE OR REPLACE FUNCTION public.is_crm_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
  );
$$;

REVOKE ALL ON FUNCTION public.is_crm_user() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_crm_user() TO authenticated, service_role;

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'teams',
    'profiles',
    'funnels',
    'stages',
    'companies',
    'contacts',
    'leads',
    'deals',
    'tags',
    'lead_tags',
    'loss_reasons',
    'products',
    'deal_products',
    'tasks',
    'meetings',
    'meeting_qualifications',
    'activities',
    'goals',
    'automation_rules',
    'message_templates',
    'app_settings',
    'ai_actions'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS read_all_auth ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS insert_auth ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS update_auth ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS delete_auth ON public.%I', t);

    EXECUTE format(
      'CREATE POLICY read_all_auth ON public.%I FOR SELECT TO authenticated USING ((SELECT public.is_crm_user()))',
      t
    );
    EXECUTE format(
      'CREATE POLICY insert_auth ON public.%I FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_crm_user()))',
      t
    );
    EXECUTE format(
      'CREATE POLICY update_auth ON public.%I FOR UPDATE TO authenticated USING ((SELECT public.is_crm_user())) WITH CHECK ((SELECT public.is_crm_user()))',
      t
    );
    EXECUTE format(
      'CREATE POLICY delete_auth ON public.%I FOR DELETE TO authenticated USING ((SELECT public.is_crm_user()))',
      t
    );
  END LOOP;
END $$;

DROP POLICY IF EXISTS read_all_auth ON public.notifications;
DROP POLICY IF EXISTS insert_auth ON public.notifications;
DROP POLICY IF EXISTS update_auth ON public.notifications;
DROP POLICY IF EXISTS delete_auth ON public.notifications;

CREATE POLICY read_all_auth ON public.notifications
FOR SELECT TO authenticated
USING (
  profile_id = (
    SELECT p.id FROM public.profiles p
    WHERE p.auth_user_id = (SELECT auth.uid())
    LIMIT 1
  )
  OR (SELECT public.can_view_all())
);

CREATE POLICY insert_auth ON public.notifications
FOR INSERT TO authenticated
WITH CHECK (
  profile_id = (
    SELECT p.id FROM public.profiles p
    WHERE p.auth_user_id = (SELECT auth.uid())
    LIMIT 1
  )
  OR (SELECT public.can_view_all())
);

CREATE POLICY update_auth ON public.notifications
FOR UPDATE TO authenticated
USING (
  profile_id = (
    SELECT p.id FROM public.profiles p
    WHERE p.auth_user_id = (SELECT auth.uid())
    LIMIT 1
  )
  OR (SELECT public.can_view_all())
)
WITH CHECK (
  profile_id = (
    SELECT p.id FROM public.profiles p
    WHERE p.auth_user_id = (SELECT auth.uid())
    LIMIT 1
  )
  OR (SELECT public.can_view_all())
);

CREATE POLICY delete_auth ON public.notifications
FOR DELETE TO authenticated
USING (
  profile_id = (
    SELECT p.id FROM public.profiles p
    WHERE p.auth_user_id = (SELECT auth.uid())
    LIMIT 1
  )
  OR (SELECT public.can_view_all())
);

DROP POLICY IF EXISTS read_all_auth ON public.user_roles;
CREATE POLICY read_all_auth ON public.user_roles
FOR SELECT TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR (SELECT public.can_view_all())
);

DROP POLICY IF EXISTS wa_conn_select ON public.whatsapp_connections;
DROP POLICY IF EXISTS wa_conn_insert ON public.whatsapp_connections;
DROP POLICY IF EXISTS wa_conn_update ON public.whatsapp_connections;
DROP POLICY IF EXISTS wa_conn_delete ON public.whatsapp_connections;
CREATE POLICY wa_conn_select ON public.whatsapp_connections FOR SELECT TO authenticated USING ((SELECT public.is_crm_user()));
CREATE POLICY wa_conn_insert ON public.whatsapp_connections FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_crm_user()));
CREATE POLICY wa_conn_update ON public.whatsapp_connections FOR UPDATE TO authenticated USING ((SELECT public.is_crm_user())) WITH CHECK ((SELECT public.is_crm_user()));
CREATE POLICY wa_conn_delete ON public.whatsapp_connections FOR DELETE TO authenticated USING ((SELECT public.is_crm_user()));

DROP POLICY IF EXISTS wa_conv_select ON public.whatsapp_conversations;
DROP POLICY IF EXISTS wa_conv_insert ON public.whatsapp_conversations;
DROP POLICY IF EXISTS wa_conv_update ON public.whatsapp_conversations;
DROP POLICY IF EXISTS wa_conv_delete ON public.whatsapp_conversations;
CREATE POLICY wa_conv_select ON public.whatsapp_conversations FOR SELECT TO authenticated USING ((SELECT public.is_crm_user()));
CREATE POLICY wa_conv_insert ON public.whatsapp_conversations FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_crm_user()));
CREATE POLICY wa_conv_update ON public.whatsapp_conversations FOR UPDATE TO authenticated USING ((SELECT public.is_crm_user())) WITH CHECK ((SELECT public.is_crm_user()));
CREATE POLICY wa_conv_delete ON public.whatsapp_conversations FOR DELETE TO authenticated USING ((SELECT public.is_crm_user()));

DROP POLICY IF EXISTS wa_msg_select ON public.whatsapp_messages;
DROP POLICY IF EXISTS wa_msg_insert ON public.whatsapp_messages;
DROP POLICY IF EXISTS wa_msg_update ON public.whatsapp_messages;
DROP POLICY IF EXISTS wa_msg_delete ON public.whatsapp_messages;
CREATE POLICY wa_msg_select ON public.whatsapp_messages FOR SELECT TO authenticated USING ((SELECT public.is_crm_user()));
CREATE POLICY wa_msg_insert ON public.whatsapp_messages FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_crm_user()));
CREATE POLICY wa_msg_update ON public.whatsapp_messages FOR UPDATE TO authenticated USING ((SELECT public.is_crm_user())) WITH CHECK ((SELECT public.is_crm_user()));
CREATE POLICY wa_msg_delete ON public.whatsapp_messages FOR DELETE TO authenticated USING ((SELECT public.is_crm_user()));

DROP POLICY IF EXISTS wa_qr_select ON public.whatsapp_quick_replies;
DROP POLICY IF EXISTS wa_qr_insert ON public.whatsapp_quick_replies;
DROP POLICY IF EXISTS wa_qr_update ON public.whatsapp_quick_replies;
DROP POLICY IF EXISTS wa_qr_delete ON public.whatsapp_quick_replies;
CREATE POLICY wa_qr_select ON public.whatsapp_quick_replies FOR SELECT TO authenticated USING ((SELECT public.is_crm_user()));
CREATE POLICY wa_qr_insert ON public.whatsapp_quick_replies FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_crm_user()));
CREATE POLICY wa_qr_update ON public.whatsapp_quick_replies FOR UPDATE TO authenticated USING ((SELECT public.is_crm_user())) WITH CHECK ((SELECT public.is_crm_user()));
CREATE POLICY wa_qr_delete ON public.whatsapp_quick_replies FOR DELETE TO authenticated USING ((SELECT public.is_crm_user()));