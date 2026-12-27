-- Server-only request ledger for atomic, UTC-day AI usage limits.
create table if not exists public.ai_usage_requests (
  request_key text primary key check (char_length(request_key) between 8 and 128),
  user_id uuid,
  request_type text not null check (request_type in ('campaign', 'image')),
  status text not null check (status in ('reserved', 'succeeded', 'failed', 'fallback')),
  provider text,
  error_code text,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);

create index if not exists ai_usage_requests_day_type_idx
  on public.ai_usage_requests (created_at, request_type);
create index if not exists ai_usage_requests_day_user_type_idx
  on public.ai_usage_requests (created_at, user_id, request_type);
alter table public.ai_usage_requests enable row level security;
revoke all on public.ai_usage_requests from public, anon, authenticated;
grant select, insert, update on public.ai_usage_requests to service_role;

create or replace function public.reserve_ai_usage(
  p_request_key text,
  p_request_type text,
  p_user_id uuid,
  p_user_limit integer,
  p_app_limit integer
) returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_day_start timestamptz := (date_trunc('day', timezone('UTC', now())) at time zone 'UTC');
  v_app_used integer;
  v_user_used integer;
begin
  if p_request_key is null or char_length(p_request_key) not between 8 and 128
     or p_request_type not in ('campaign', 'image')
     or p_user_limit < 1 or p_app_limit < 1 then
    raise exception 'Invalid AI usage reservation';
  end if;

  -- One transaction lock per UTC day and request type serializes app and user checks.
  perform pg_advisory_xact_lock(hashtext('locallift_ai_usage:' || p_request_type || ':' || to_char(v_day_start at time zone 'UTC', 'YYYY-MM-DD')));
  if exists (select 1 from public.ai_usage_requests where request_key = p_request_key) then
    return jsonb_build_object('allowed', false, 'reason', 'duplicate');
  end if;

  select count(*)::integer into v_app_used
    from public.ai_usage_requests
    where request_type = p_request_type and created_at >= v_day_start and created_at < v_day_start + interval '1 day';
  if v_app_used >= p_app_limit then
    return jsonb_build_object('allowed', false, 'reason', 'app_limit', 'used', v_app_used);
  end if;

  if p_user_id is not null then
    select count(*)::integer into v_user_used
      from public.ai_usage_requests
      where request_type = p_request_type and user_id = p_user_id
        and created_at >= v_day_start and created_at < v_day_start + interval '1 day';
    if v_user_used >= p_user_limit then
      return jsonb_build_object('allowed', false, 'reason', 'user_limit', 'used', v_user_used);
    end if;
  end if;

  insert into public.ai_usage_requests (request_key, user_id, request_type, status)
    values (p_request_key, p_user_id, p_request_type, 'reserved')
    on conflict (request_key) do nothing;
  if not found then
    return jsonb_build_object('allowed', false, 'reason', 'duplicate');
  end if;
  return jsonb_build_object('allowed', true);
end;
$$;

revoke all on function public.reserve_ai_usage(text, text, uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.reserve_ai_usage(text, text, uuid, integer, integer) to service_role;

-- Add Groq for new records while preserving legacy campaign modes.
alter table public.campaigns drop constraint if exists campaigns_generation_mode_check;
alter table public.campaigns add constraint campaigns_generation_mode_check
  check (generation_mode in ('demo', 'gemini', 'openai', 'groq', 'template'));
