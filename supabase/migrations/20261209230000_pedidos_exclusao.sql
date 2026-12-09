-- Pedidos de exclusão de conta feitos pela página pública minacionalidad.es/eliminar-cuenta
-- (exigência do Google Play: dar um jeito de pedir a exclusão fora do app).
-- Qualquer pessoa pode CRIAR um pedido (função pedir_exclusao), ninguém de fora consegue LER.
-- O painel admin lista os pedidos e pode excluir a conta daquele e-mail.

create table if not exists public.pedidos_exclusao (
  id bigint generated always as identity primary key,
  email text not null check (char_length(email) between 5 and 200 and email = lower(email)),
  motivo text check (char_length(motivo) <= 1000),
  idioma text check (idioma in ('pt','en','es')),
  status text not null default 'novo' check (status in ('novo','feito','descartado')),
  resolvido_em timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists pedidos_exclusao_created_idx on public.pedidos_exclusao (created_at);
create index if not exists pedidos_exclusao_email_idx on public.pedidos_exclusao (email);
-- RLS ligado e sem nenhuma policy: a tabela só é acessada pelas funções abaixo
alter table public.pedidos_exclusao enable row level security;

-- Público (sem login): registra o pedido. Repetir o mesmo e-mail no mesmo dia não cria outro.
create or replace function public.pedir_exclusao(p_email text, p_motivo text default null, p_idioma text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare e text := lower(trim(coalesce(p_email, '')));
begin
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(e) > 200 then
    raise exception 'email_invalido' using errcode = '22023';
  end if;
  if exists (select 1 from public.pedidos_exclusao where email = e and status = 'novo' and created_at > now() - interval '1 day') then
    return;
  end if;
  -- trava simples contra robô: no máximo 200 pedidos por hora no total
  if (select count(*) from public.pedidos_exclusao where created_at > now() - interval '1 hour') >= 200 then
    raise exception 'muitos_pedidos' using errcode = '54000';
  end if;
  insert into public.pedidos_exclusao (email, motivo, idioma)
  values (e, nullif(left(trim(coalesce(p_motivo, '')), 1000), ''), case when p_idioma in ('pt','en','es') then p_idioma end);
end;
$$;
revoke all on function public.pedir_exclusao(text, text, text) from public;
grant execute on function public.pedir_exclusao(text, text, text) to anon, authenticated;

-- Painel: lista os pedidos e diz se o e-mail ainda tem conta e pedidos de ajuda
create or replace function public.admin_pedidos_exclusao()
returns table (id bigint, email text, motivo text, idioma text, status text, created_at timestamptz, resolvido_em timestamptz, tem_conta boolean, leads int)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  return query
    select p.id, p.email, p.motivo, p.idioma, p.status, p.created_at, p.resolvido_em,
      exists (select 1 from auth.users u where lower(u.email) = p.email),
      (select count(*)::int from public.leads l where lower(l.email) = p.email)
    from public.pedidos_exclusao p
    order by (p.status = 'novo') desc, p.created_at desc;
end;
$$;
revoke all on function public.admin_pedidos_exclusao() from public, anon;
grant execute on function public.admin_pedidos_exclusao() to authenticated;

-- Painel: marca como descartado (ex.: pedido falso) ou reabre
create or replace function public.admin_pedido_exclusao_status(p_id bigint, p_status text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  if p_status not in ('novo','feito','descartado') then raise exception 'status inválido'; end if;
  update public.pedidos_exclusao
     set status = p_status, resolvido_em = case when p_status = 'novo' then null else now() end
   where id = p_id;
end;
$$;
revoke all on function public.admin_pedido_exclusao_status(bigint, text) from public, anon;
grant execute on function public.admin_pedido_exclusao_status(bigint, text) to authenticated;

-- Painel: exclui a conta do e-mail do pedido (perfil, respostas, provas, login e pedidos de ajuda)
-- e marca o pedido como feito. Administradores não podem ser excluídos por aqui.
create or replace function public.admin_executar_exclusao(p_id bigint)
returns void language plpgsql security definer set search_path = '' as $$
declare e text; v uuid;
begin
  if not public.is_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  select email into e from public.pedidos_exclusao where id = p_id;
  if e is null then raise exception 'pedido não encontrado'; end if;
  if exists (select 1 from public.admin_emails where email = e) then raise exception 'e-mail de administrador'; end if;
  for v in select id from auth.users where lower(email) = e loop
    delete from public.answers where user_id = v;
    delete from public.mock_exams where user_id = v;
    delete from public.leads where user_id = v;
    delete from public.profiles where id = v;
    delete from auth.users where id = v;
  end loop;
  delete from public.leads where lower(email) = e;
  update public.pedidos_exclusao set status = 'feito', resolvido_em = now() where email = e and status = 'novo';
end;
$$;
revoke all on function public.admin_executar_exclusao(bigint) from public, anon;
grant execute on function public.admin_executar_exclusao(bigint) to authenticated;
