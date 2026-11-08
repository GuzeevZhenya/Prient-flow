-- Публичный профиль котировки по slug цеха (anon).

create or replace function public.get_public_quote_profile(p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  ws record;
  mats jsonb;
begin
  if p_slug is null or length(trim(p_slug)) = 0 then
    return null;
  end if;

  select w.id, w.name, w.slug, w.settings
  into ws
  from workspaces w
  where w.slug = trim(p_slug)
  limit 1;

  if not found then
    return null;
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', m.id,
        'name', m.name,
        'type', m.type,
        'cost_per_unit', m.cost_per_unit,
        'color_hex', m.color_hex
      )
      order by m.name
    ),
    '[]'::jsonb
  )
  into mats
  from materials m
  where m.workspace_id = ws.id
    and m.type in ('filament', 'resin');

  return jsonb_build_object(
    'id', ws.id,
    'name', ws.name,
    'slug', ws.slug,
    'settings', ws.settings,
    'materials', mats
  );
end;
$$;

revoke all on function public.get_public_quote_profile(text) from public;
grant execute on function public.get_public_quote_profile(text) to anon, authenticated;
