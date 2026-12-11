-- apply_agent_dashboard_section_patch: atomic category/sort_order update.
-- Re-\i the migration to prove idempotency (CREATE OR REPLACE). ROLLBACK at end.
BEGIN;

\i supabase/migrations/20261211000001_dashboard_section_atomic_rpcs.sql

-- 1) Function metadata: SECURITY INVOKER, pinned search_path, EXECUTE grants
DO $$
DECLARE
  v_sig constant text :=
    'public.apply_agent_dashboard_section_patch(uuid, uuid, uuid, boolean, text, boolean, integer)';
  v_prosecdef boolean;
  v_config text[];
BEGIN
  IF to_regprocedure(v_sig) IS NULL THEN
    RAISE EXCEPTION 'apply_agent_dashboard_section_patch missing';
  END IF;

  SELECT p.prosecdef, p.proconfig
  INTO v_prosecdef, v_config
  FROM pg_proc p
  WHERE p.oid = v_sig::regprocedure;

  IF NOT FOUND OR v_prosecdef IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'apply_agent_dashboard_section_patch must be SECURITY INVOKER';
  END IF;
  IF v_config IS NULL OR NOT ('search_path=public, pg_temp' = ANY (v_config)) THEN
    RAISE EXCEPTION 'search_path must be pinned, got %', v_config;
  END IF;

  IF has_function_privilege('anon', v_sig, 'EXECUTE') THEN
    RAISE EXCEPTION 'anon must not EXECUTE apply_agent_dashboard_section_patch';
  END IF;
  IF has_function_privilege('authenticated', v_sig, 'EXECUTE') THEN
    RAISE EXCEPTION 'authenticated must not EXECUTE apply_agent_dashboard_section_patch';
  END IF;
  IF NOT has_function_privilege('service_role', v_sig, 'EXECUTE') THEN
    RAISE EXCEPTION 'service_role must EXECUTE apply_agent_dashboard_section_patch';
  END IF;
END;
$$;

-- 2) Fixtures: active agent + token allowed on cat_a & cat_b (not cat_c)
DO $$
DECLARE
  v_agent_id uuid := 'a1000000-0000-4000-8000-000000000001';
  v_token_id uuid := 'b1000000-0000-4000-8000-000000000001';
  v_sec_id uuid := 'c1000000-0000-4000-8000-000000000001';
  v_blk_id uuid := 'd1000000-0000-4000-8000-000000000001';
  v_res jsonb;
  v_err text;
BEGIN
  INSERT INTO public.agents (id, slug, name, area)
  VALUES (v_agent_id, 'sec-patch-test-agent', 'Sec Test', 'ops');

  INSERT INTO public.agent_tokens (id, agent_id, token_hash)
  VALUES (v_token_id, v_agent_id, repeat('a', 64));

  INSERT INTO public.dashboard_writers (category, agent_id)
  VALUES ('vapt_cat_a', v_agent_id), ('vapt_cat_b', v_agent_id);

  INSERT INTO public.agent_token_dashboards (token_id, category)
  VALUES (v_token_id, 'vapt_cat_a'), (v_token_id, 'vapt_cat_b');

  INSERT INTO public.dashboard_sections (id, category, sort_order, agent_id)
  VALUES (v_sec_id, 'vapt_cat_a', 1, v_agent_id);

  -- Happy path: update sort_order and rename empty section to authorized category
  v_res := public.apply_agent_dashboard_section_patch(
    v_sec_id, v_agent_id, v_token_id, true, 'vapt_cat_b', true, 5
  );
  IF (v_res->'section'->>'category') IS DISTINCT FROM 'vapt_cat_b'
     OR (v_res->'section'->>'sort_order')::int IS DISTINCT FROM 5 THEN
    RAISE EXCEPTION 'unexpected update result: %', v_res;
  END IF;

  -- XJ403: target category not authorized
  BEGIN
    PERFORM public.apply_agent_dashboard_section_patch(
      v_sec_id, v_agent_id, v_token_id, true, 'vapt_cat_c', false, 0
    );
    RAISE EXCEPTION 'expected XJ403 for unauthorized target category';
  EXCEPTION WHEN SQLSTATE 'XJ403' THEN
    NULL;
  END;

  -- XJ404: missing section
  BEGIN
    PERFORM public.apply_agent_dashboard_section_patch(
      'c9999999-0000-4000-8000-000000000009',
      v_agent_id, v_token_id, false, 'vapt_cat_b', true, 2
    );
    RAISE EXCEPTION 'expected XJ404 for missing section';
  EXCEPTION WHEN SQLSTATE 'XJ404' THEN
    NULL;
  END;

  -- XJ409: non-empty section cannot change category
  INSERT INTO public.dashboard_blocks (id, section_id, block_type, sort_order, agent_id, payload)
  VALUES (v_blk_id, v_sec_id, 'text', 0, v_agent_id, 'v1:iv:tag:ct');

  BEGIN
    PERFORM public.apply_agent_dashboard_section_patch(
      v_sec_id, v_agent_id, v_token_id, true, 'vapt_cat_a', false, 0
    );
    RAISE EXCEPTION 'expected XJ409 for renaming non-empty section';
  EXCEPTION WHEN SQLSTATE 'XJ409' THEN
    NULL;
  END;

  -- Sort order update still allowed on non-empty section
  v_res := public.apply_agent_dashboard_section_patch(
    v_sec_id, v_agent_id, v_token_id, false, 'vapt_cat_b', true, 9
  );
  IF (v_res->'section'->>'sort_order')::int IS DISTINCT FROM 9 THEN
    RAISE EXCEPTION 'expected sort_order=9, got %', v_res;
  END IF;
END;
$$;

ROLLBACK;
