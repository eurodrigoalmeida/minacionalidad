-- Lembrete diário por notificação (apps). O Firebase (FCM) só entrega; aqui guardamos os celulares
-- e decidimos quem recebe. A função lembrete-diario (edge) é chamada todo dia pelo pg_cron.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Celulares que aceitaram notificação
create table if not exists public.push_tokens (
  token text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  plataforma text not null default 'android' check (plataforma in ('android', 'ios')),
  idioma text not null default 'es',
  fuso text not null default 'Europe/Madrid',
  atualizado_em timestamptz not null default now()
);
create index if not exists push_tokens_user on public.push_tokens(user_id);
alter table public.push_tokens enable row level security;
-- Sem políticas: ninguém lê/escreve direto; só pelas funções abaixo.

-- O app chama ao entrar e quando troca o idioma
create or replace function public.registrar_push(p_token text, p_idioma text default 'es', p_plataforma text default 'android', p_fuso text default 'Europe/Madrid')
returns void language plpgsql security definer set search_path = public as $$
declare v uuid := auth.uid();
begin
  if v is null or coalesce(length(p_token), 0) < 20 or length(p_token) > 4096 then return; end if;
  insert into public.push_tokens(token, user_id, plataforma, idioma, fuso, atualizado_em)
  values (p_token, v,
          case when p_plataforma = 'ios' then 'ios' else 'android' end,
          case when p_idioma in ('pt', 'es', 'en') then p_idioma else 'es' end,
          case when p_fuso in (select name from pg_timezone_names) then p_fuso else 'Europe/Madrid' end,
          now())
  on conflict (token) do update set user_id = excluded.user_id, plataforma = excluded.plataforma,
    idioma = excluded.idioma, fuso = excluded.fuso, atualizado_em = now();
end $$;

-- O app chama ao sair da conta
create or replace function public.remover_push(p_token text)
returns void language sql security definer set search_path = public as $$
  delete from public.push_tokens where token = p_token and user_id = auth.uid();
$$;

revoke all on function public.registrar_push(text, text, text, text) from public, anon;
revoke all on function public.remover_push(text) from public, anon;
grant execute on function public.registrar_push(text, text, text, text) to authenticated;
grant execute on function public.remover_push(text) to authenticated;

-- Chave liga/desliga (painel > Ligar e desligar). Começa desligada em tudo.
insert into public.feature_flags(key, enabled, descricao)
values ('lembrete', false, 'Lembrete diário por notificação nos apps')
on conflict (key) do nothing;

-- Quem recebe hoje: tem celular, a chave está ligada na plataforma, e ainda não bateu a meta do dia
-- (dia contado no fuso do celular). Só a função lembrete-diario (service_role) chama.
create or replace function public.alvos_lembrete()
returns table(token text, plataforma text, idioma text, nome text, meta int, feitas_hoje int, dias_seguidos int)
language sql stable security definer set search_path = public as $$
  with t as (
    select pt.*, (now() at time zone pt.fuso)::date as hoje
    from push_tokens pt
    join feature_flags f on f.key = 'lembrete'
    where (pt.plataforma = 'android' and f.android) or (pt.plataforma = 'ios' and f.ios)
  ),
  dias as (
    select distinct t.token, (a.created_at at time zone t.fuso)::date as d
    from t join answers a on a.user_id = t.user_id
    where a.created_at > now() - interval '400 days'
  ),
  -- dias seguidos terminando hoje (ou ontem, se hoje ainda não estudou)
  seq as (
    select d.token, count(*)::int as n
    from (
      select dias.token, dias.d,
             dias.d + (row_number() over (partition by dias.token order by dias.d desc))::int as grupo
      from dias
    ) d
    join t on t.token = d.token
    where d.grupo = (select max(x.d) from dias x where x.token = d.token) + 1
      and (select max(x.d) from dias x where x.token = d.token) >= t.hoje - 1
    group by d.token
  )
  select t.token, t.plataforma, coalesce(p.idioma, t.idioma), coalesce(p.nome, ''),
         coalesce(nullif(p.meta_diaria, 0), 20),
         (select count(*)::int from answers a where a.user_id = t.user_id
            and (a.created_at at time zone t.fuso)::date = t.hoje),
         coalesce(s.n, 0)
  from t
  left join profiles p on p.id = t.user_id
  left join seq s on s.token = t.token
  where (select count(*) from answers a where a.user_id = t.user_id
           and (a.created_at at time zone t.fuso)::date = t.hoje) < coalesce(nullif(p.meta_diaria, 0), 20);
$$;
revoke all on function public.alvos_lembrete() from public, anon, authenticated;
grant execute on function public.alvos_lembrete() to service_role;

-- Celular que o Firebase diz que não existe mais
create or replace function public.apagar_push(p_tokens text[])
returns void language sql security definer set search_path = public as $$
  delete from public.push_tokens where token = any(p_tokens);
$$;
revoke all on function public.apagar_push(text[]) from public, anon, authenticated;
grant execute on function public.apagar_push(text[]) to service_role;

-- Senha que o pg_cron manda para a função (fica no Vault; ninguém de fora lê)
do $$ begin
  if not exists (select 1 from vault.secrets where name = 'lembrete_cron') then
    perform vault.create_secret(encode(gen_random_bytes(24), 'hex'), 'lembrete_cron');
  end if;
end $$;

create or replace function public.lembrete_cron_ok(p text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from vault.decrypted_secrets where name = 'lembrete_cron' and decrypted_secret = p);
$$;
revoke all on function public.lembrete_cron_ok(text) from public, anon, authenticated;
grant execute on function public.lembrete_cron_ok(text) to service_role;

-- Todo dia às 18:00 UTC (19:00 em Madri no inverno, 20:00 no verão)
select cron.unschedule('lembrete-diario') where exists (select 1 from cron.job where jobname = 'lembrete-diario');
select cron.schedule('lembrete-diario', '0 18 * * *', $$
  select net.http_post(
    url := 'https://qfnmjoxzxuojgqgqslxo.supabase.co/functions/v1/lembrete-diario',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron', (select decrypted_secret from vault.decrypted_secrets where name = 'lembrete_cron')),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
$$);
