-- Atomic dashboard section update RPC (closes TOCTOU window on category writer
-- check and non-empty block check during section rename).
-- Do NOT wrap in BEGIN/COMMIT (Supabase already wraps each migration).

CREATE OR REPLACE FUNCTION public.apply_agent_dashboard_section_patch(
  p_section_id uuid,
  p_agent_id uuid,
  p_token_id uuid,
  p_touch_category boolean,
  p_category text,
  p_touch_sort_order boolean,
  p_sort_order integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_section public.dashboard_sections%ROWTYPE;
  v_updated public.dashboard_sections%ROWTYPE;
  v_next_category text;
BEGIN
  IF p_token_id IS NULL THEN
    RAISE EXCEPTION 'forbidden: not category writer'
      USING ERRCODE = 'XJ403';
  END IF;

  SELECT * INTO v_section
  FROM public.dashboard_sections
  WHERE id = p_section_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'section not found'
      USING ERRCODE = 'XJ404';
  END IF;

  IF NOT public.is_dashboard_token_category_writer(
    p_agent_id, p_token_id, v_section.category
  ) THEN
    RAISE EXCEPTION 'forbidden: not category writer'
      USING ERRCODE = 'XJ403';
  END IF;

  v_next_category := CASE
    WHEN p_touch_category THEN lower(trim(p_category))
    ELSE v_section.category
  END;

  IF p_touch_category AND v_next_category IS DISTINCT FROM v_section.category THEN
    IF NOT public.is_dashboard_token_category_writer(
      p_agent_id, p_token_id, v_next_category
    ) THEN
      RAISE EXCEPTION 'forbidden: not target category writer'
        USING ERRCODE = 'XJ403';
    END IF;

    IF EXISTS (
      SELECT 1
      FROM public.dashboard_blocks
      WHERE section_id = p_section_id
    ) THEN
      RAISE EXCEPTION 'cannot change category of non-empty section'
        USING ERRCODE = 'XJ409';
    END IF;
  END IF;

  UPDATE public.dashboard_sections
  SET
    category = v_next_category,
    sort_order = CASE WHEN p_touch_sort_order THEN p_sort_order ELSE sort_order END,
    updated_at = now()
  WHERE id = p_section_id
  RETURNING * INTO v_updated;

  RETURN jsonb_build_object('section', to_jsonb(v_updated));
END;
$$;

REVOKE ALL ON FUNCTION public.apply_agent_dashboard_section_patch(
  uuid, uuid, uuid, boolean, text, boolean, integer
) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.apply_agent_dashboard_section_patch(
  uuid, uuid, uuid, boolean, text, boolean, integer
) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_agent_dashboard_section_patch(
  uuid, uuid, uuid, boolean, text, boolean, integer
) TO service_role;
