-- Painel: retenção por semana de cadastro e linha do tempo do que está acontecendo.

create or replace function public.admin_retencao()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare r jsonb;
begin
  if not public.is_admin() then
    raise exception 'acesso negado' using errcode = '42501';
  end if;
  with contas as (
    select u.id,
           (u.created_at at time zone 'Europe/Madrid')::date as d0,
           date_trunc('week', u.created_at at time zone 'Europe/Madrid')::date as semana
    from auth.users u
    where u.created_at > now() - interval '12 weeks'
      and lower(u.email) not in (select lower(email) from public.admin_emails)
  ),
  dias as (
    select distinct a.user_id, (a.created_at at time zone 'Europe/Madrid')::date as d
    from public.answers a
  ),
  por_conta as (
    select c.semana, c.id,
           exists (select 1 from dias x where x.user_id = c.id and x.d = c.d0) as respondeu,
           exists (select 1 from dias x where x.user_id = c.id and x.d > c.d0) as voltou,
           exists (select 1 from dias x where x.user_id = c.id and x.d >= c.d0 + 7) as semana2,
           exists (select 1 from dias x where x.user_id = c.id and x.d > (now() at time zone 'Europe/Madrid')::date - 7) as ativo
    from contas c
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'semana', semana, 'contas', n, 'respondeu', resp, 'voltou', volt, 'semana2', s2, 'ativos', atv
         ) order by semana desc), '[]'::jsonb)
  into r
  from (
    select semana, count(*) n,
           count(*) filter (where respondeu) resp,
           count(*) filter (where voltou) volt,
           count(*) filter (where semana2) s2,
           count(*) filter (where ativo) atv
    from por_conta group by semana
  ) t;
  return r;
end;
$$;

create or replace function public.admin_feed(p_limite int default 40)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare r jsonb;
begin
  if not public.is_admin() then
    raise exception 'acesso negado' using errcode = '42501';
  end if;
  select coalesce(jsonb_agg(e order by (e->>'em') desc), '[]'::jsonb) into r
  from (
    select * from (
      select jsonb_build_object('tipo', 'conta', 'em', u.created_at, 'user_id', u.id,
               'nome', p.nome, 'nac', p.nacionalidade) e
      from auth.users u left join public.profiles p on p.id = u.id
      where lower(u.email) not in (select lower(email) from public.admin_emails)
      union all
      select jsonb_build_object('tipo', 'prova', 'em', m.created_at, 'user_id', m.user_id,
               'nome', p.nome, 'nac', p.nacionalidade, 'nota', m.score)
      from public.mock_exams m left join public.profiles p on p.id = m.user_id
      union all
      select jsonb_build_object('tipo', 'lead', 'em', l.created_at, 'user_id', l.user_id,
               'nome', l.nome, 'nac', l.nacionalidade, 'kind', l.kind)
      from public.leads l
      union all
      select jsonb_build_object('tipo', 'estudo', 'em', max(a.created_at), 'user_id', a.user_id,
               'nome', max(p.nome), 'nac', max(p.nacionalidade), 'n', count(*),
               'acertos', count(*) filter (where a.correct))
      from public.answers a left join public.profiles p on p.id = a.user_id
      where a.mode <> 'simulado'
      group by a.user_id, (a.created_at at time zone 'Europe/Madrid')::date
    ) todos
    order by (e->>'em') desc
    limit greatest(1, least(p_limite, 200))
  ) x(e);
  return r;
end;
$$;

revoke all on function public.admin_retencao() from public, anon;
revoke all on function public.admin_feed(int) from public, anon;
grant execute on function public.admin_retencao() to authenticated;
grant execute on function public.admin_feed(int) to authenticated;
