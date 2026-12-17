-- Cierra lo que la auditoría encontró abierto a cualquiera con la clave pública.
-- El servidor usa la service role, que no pasa por RLS: no pierde acceso.

-- Los votos contienen el identificador que permite cambiar la predicción ajena.
drop policy if exists "prediction_votes_read" on public.prediction_votes;

-- Cualquiera podía leer estos eventos y añadir los suyos.
drop policy if exists "public insert mvp_events" on public.mvp_events;
drop policy if exists "service read mvp_events" on public.mvp_events;

-- Límite de intentos compartido entre todas las instancias del servidor.
create table if not exists public.rate_limits (
  key text primary key,
  hits integer not null,
  reset_at timestamptz not null
);
alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;

-- Suma un intento y devuelve si todavía está dentro del límite.
create or replace function public.hit_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_hits integer;
begin
  delete from public.rate_limits where reset_at < now() - interval '1 day';

  insert into public.rate_limits as r (key, hits, reset_at)
  values (p_key, 1, now() + make_interval(secs => p_window_seconds))
  on conflict (key) do update set
    hits = case when r.reset_at <= now() then 1 else r.hits + 1 end,
    reset_at = case when r.reset_at <= now() then excluded.reset_at else r.reset_at end
  returning hits into v_hits;

  return v_hits <= p_limit;
end;
$$;
revoke execute on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;
