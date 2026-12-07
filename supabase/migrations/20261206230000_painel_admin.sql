-- Painel de administração da Mi Nacionalidad: quem é admin, situação dos leads e leituras do painel.
-- Toda leitura passa por função SECURITY DEFINER que confere is_admin() por dentro.

create table public.admin_emails (
  email text primary key check (email = lower(email))
);
alter table public.admin_emails enable row level security;
insert into public.admin_emails (email) values
  ('eurodrigoalmeida@gmail.com'),
  ('eurodrigoalmeida+admin@gmail.com');

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.admin_emails a
    where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

alter table public.leads
  add column status text not null default 'novo' check (status in ('novo','contatado','cliente','descartado')),
  add column anotacao text check (char_length(anotacao) <= 2000),
  add column status_em timestamptz;

-- Visão geral
create or replace function public.admin_resumo() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r jsonb;
begin
  if not public.is_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  with
  u as (select id, created_at from auth.users),
  ult as (  -- última prova de cada pessoa
    select distinct on (user_id) user_id, score from public.mock_exams order by user_id, created_at desc
  ),
  dias as (select generate_series((now() at time zone 'Europe/Madrid')::date - 29, (now() at time zone 'Europe/Madrid')::date, interval '1 day')::date d),
  serie as (
    select d,
      (select count(*) from u where (u.created_at at time zone 'Europe/Madrid')::date = d) novos,
      (select count(distinct a.user_id) from public.answers a where (a.created_at at time zone 'Europe/Madrid')::date = d) ativos,
      (select count(*) from public.answers a where (a.created_at at time zone 'Europe/Madrid')::date = d) respostas,
      (select count(*) from public.mock_exams m where (m.created_at at time zone 'Europe/Madrid')::date = d) provas
    from dias
  )
  select jsonb_build_object(
    'usuarios', (select count(*) from u),
    'novos_7d', (select count(*) from u where created_at > now() - interval '7 days'),
    'novos_30d', (select count(*) from u where created_at > now() - interval '30 days'),
    'ativos_hoje', (select count(distinct user_id) from public.answers where created_at > now() - interval '1 day'),
    'ativos_7d', (select count(distinct user_id) from public.answers where created_at > now() - interval '7 days'),
    'respostas', (select count(*) from public.answers),
    'acerto_geral', (select round(100.0 * avg(case when correct then 1 else 0 end), 1) from public.answers),
    'provas', (select count(*) from public.mock_exams),
    'nota_media_ultima', (select round(avg(score), 1) from ult),
    'aptos_ultima', (select count(*) from ult where score >= 15),
    'com_prova', (select count(*) from ult),
    'leads', (select jsonb_object_agg(status, n) from (select status, count(*) n from public.leads group by status) x),
    'leads_novos', (select count(*) from public.leads where status = 'novo'),
    'funil', jsonb_build_object(
      'contas', (select count(*) from u),
      'perfil', (select count(*) from public.profiles where nome is not null and nacionalidade is not null),
      'respondeu', (select count(distinct user_id) from public.answers),
      'fez_prova', (select count(distinct user_id) from public.mock_exams),
      'apto', (select count(distinct user_id) from public.mock_exams where score >= 15),
      'pediu_ajuda', (select count(distinct user_id) from public.leads where kind = 'ajuda' and user_id is not null)
    ),
    'nacionalidades', (select coalesce(jsonb_agg(jsonb_build_object('nac', nacionalidade, 'n', n) order by n desc), '[]'::jsonb)
                       from (select nacionalidade, count(*) n from public.profiles where nacionalidade is not null group by nacionalidade) x),
    'idiomas', (select jsonb_object_agg(idioma, n) from (select idioma, count(*) n from public.profiles group by idioma) x),
    'notas_ultima', (select coalesce(jsonb_agg(jsonb_build_object('nota', score, 'n', n) order by score), '[]'::jsonb)
                     from (select score, count(*) n from ult group by score) x),
    'serie', (select jsonb_agg(jsonb_build_object('d', d, 'novos', novos, 'ativos', ativos, 'respostas', respostas, 'provas', provas) order by d) from serie),
    'provas_proximas', (select count(*) from public.profiles where data_prova between current_date and current_date + 30)
  ) into r;
  return r;
end $$;

-- Lista de pessoas com o resumo de cada uma
create or replace function public.admin_usuarios(p_busca text default '', p_limite int default 200)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r jsonb; q text := '%' || lower(coalesce(trim(p_busca), '')) || '%';
begin
  if not public.is_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  select coalesce(jsonb_agg(x order by x.ultima_atividade desc nulls last), '[]'::jsonb) into r from (
    select
      u.id, u.email, u.created_at, p.nome, p.nacionalidade, p.idioma, p.data_prova,
      (select count(*) from public.answers a where a.user_id = u.id) respostas,
      (select count(distinct a.question_id) from public.answers a where a.user_id = u.id) vistas,
      (select round(100.0 * avg(case when a.correct then 1 else 0 end)) from public.answers a where a.user_id = u.id) acerto,
      (select count(*) from public.mock_exams m where m.user_id = u.id) provas,
      (select m.score from public.mock_exams m where m.user_id = u.id order by m.created_at desc limit 1) ultima_nota,
      (select max(m.score) from public.mock_exams m where m.user_id = u.id) melhor_nota,
      greatest(u.last_sign_in_at, (select max(a.created_at) from public.answers a where a.user_id = u.id)) ultima_atividade,
      (select l.status from public.leads l where l.user_id = u.id and l.kind = 'ajuda' order by l.created_at desc limit 1) lead_status,
      (select l.whatsapp from public.leads l where l.user_id = u.id order by l.created_at desc limit 1) whatsapp
    from auth.users u
    left join public.profiles p on p.id = u.id
    where q = '%%' or lower(u.email) like q or lower(coalesce(p.nome, '')) like q
    limit greatest(1, least(p_limite, 1000))
  ) x;
  return r;
end $$;

-- Relatório de uma pessoa
create or replace function public.admin_usuario(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r jsonb;
begin
  if not public.is_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  select jsonb_build_object(
    'id', u.id, 'email', u.email, 'criado', u.created_at, 'ultimo_login', u.last_sign_in_at,
    'perfil', (select to_jsonb(p) - 'id' from public.profiles p where p.id = u.id),
    'ultimas', (select coalesce(jsonb_agg(jsonb_build_object('id', question_id, 'ok', correct)), '[]'::jsonb) from (
                  select distinct on (question_id) question_id, correct from public.answers
                  where user_id = u.id order by question_id, created_at desc) x),
    'tentativas', (select count(*) from public.answers where user_id = u.id),
    'provas', (select coalesce(jsonb_agg(jsonb_build_object('s', score, 'em', created_at) order by created_at), '[]'::jsonb)
               from public.mock_exams where user_id = u.id),
    'atividade', (select coalesce(jsonb_agg(jsonb_build_object('d', d, 'n', n) order by d), '[]'::jsonb) from (
                    select (created_at at time zone 'Europe/Madrid')::date d, count(*) n from public.answers
                    where user_id = u.id and created_at > now() - interval '120 days' group by 1) x),
    'recentes', (select coalesce(jsonb_agg(jsonb_build_object('id', question_id, 'ok', correct, 'modo', mode, 'em', created_at) order by created_at desc), '[]'::jsonb)
                 from (select * from public.answers where user_id = u.id order by created_at desc limit 25) x),
    'leads', (select coalesce(jsonb_agg(to_jsonb(l) - 'user_id' order by l.created_at desc), '[]'::jsonb) from public.leads l where l.user_id = u.id)
  ) into r
  from auth.users u where u.id = p_id;
  return r;
end $$;

-- Perguntas que mais derrubam
create or replace function public.admin_perguntas(p_minimo int default 3) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r jsonb;
begin
  if not public.is_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  select coalesce(jsonb_agg(x order by x.acerto, x.tentativas desc), '[]'::jsonb) into r from (
    select question_id id, count(*) tentativas, round(100.0 * avg(case when correct then 1 else 0 end)) acerto
    from public.answers group by question_id having count(*) >= greatest(p_minimo, 1)
  ) x;
  return r;
end $$;

-- Leads
create or replace function public.admin_leads() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r jsonb;
begin
  if not public.is_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  select coalesce(jsonb_agg(to_jsonb(l) || jsonb_build_object('email_conta', u.email) order by l.created_at desc), '[]'::jsonb) into r
  from public.leads l left join auth.users u on u.id = l.user_id;
  return r;
end $$;

create or replace function public.admin_lead_status(p_id bigint, p_status text, p_anotacao text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  if p_status not in ('novo','contatado','cliente','descartado') then raise exception 'situação inválida'; end if;
  update public.leads set status = p_status, anotacao = coalesce(p_anotacao, anotacao), status_em = now() where id = p_id;
end $$;

revoke all on function public.admin_resumo() from public, anon;
revoke all on function public.admin_usuarios(text, int) from public, anon;
revoke all on function public.admin_usuario(uuid) from public, anon;
revoke all on function public.admin_perguntas(int) from public, anon;
revoke all on function public.admin_leads() from public, anon;
revoke all on function public.admin_lead_status(bigint, text, text) from public, anon;
grant execute on function public.admin_resumo() to authenticated;
grant execute on function public.admin_usuarios(text, int) to authenticated;
grant execute on function public.admin_usuario(uuid) to authenticated;
grant execute on function public.admin_perguntas(int) to authenticated;
grant execute on function public.admin_leads() to authenticated;
grant execute on function public.admin_lead_status(bigint, text, text) to authenticated;
