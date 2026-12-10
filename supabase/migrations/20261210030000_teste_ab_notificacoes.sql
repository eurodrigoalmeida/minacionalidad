-- Teste A/B da tela que pede para ativar as notificações (app, depois de completar o perfil).
-- Versão A: notificação de exemplo + pergunta do dia em destaque.
-- Versão B: novidades da nacionalidade em destaque (topo vermelho com sino).
-- O sorteio é fixo por conta (feito no app a partir do id da pessoa), separado do sorteio da assessoria.

-- 1. Qual versão mostrar (teste = sorteio 50/50)
insert into public.config_site (key, value, descricao) values
  ('notif_versao', 'teste', 'Tela de pedir notificações no app: teste (sorteio 50/50), a ou b')
on conflict (key) do nothing;

create or replace function public.admin_definir_config(p_key text, p_value text) returns void
language plpgsql security definer set search_path = '' as $$
declare v text := trim(coalesce(p_value, ''));
begin
  if not public.is_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  if p_key in ('ajuda_versao', 'notif_versao') and v not in ('teste', 'a', 'b') then raise exception 'versão inválida'; end if;
  if p_key = 'whatsapp_assessoria' then
    v := regexp_replace(v, '[^0-9]', '', 'g');
    if v <> '' and (char_length(v) < 8 or char_length(v) > 15) then raise exception 'número inválido'; end if;
  end if;
  update public.config_site set value = v, updated_at = now() where key = p_key;
  if not found then raise exception 'configuração desconhecida'; end if;
end $$;
revoke all on function public.admin_definir_config(text, text) from public, anon;
grant execute on function public.admin_definir_config(text, text) to authenticated;

-- 2. Quem viu a tela e o que respondeu (uma linha por pessoa e plataforma; vale a primeira resposta)
create table if not exists public.notif_pedidos (
  user_id uuid not null references auth.users(id) on delete cascade,
  plataforma text not null check (plataforma in ('android', 'ios')),
  variante text not null check (variante in ('a', 'b')),
  viu_em timestamptz not null default now(),
  resposta text check (resposta in ('ativou', 'negou', 'agora_nao')),
  respondeu_em timestamptz,
  primary key (user_id, plataforma)
);
alter table public.notif_pedidos enable row level security;

-- p_resposta nulo = só viu a tela. ativou/negou = resposta do celular depois de tocar em Ativar. agora_nao = tocou em Agora não.
create or replace function public.registrar_pedido_notif(p_variante text, p_plataforma text, p_resposta text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or p_variante not in ('a', 'b') or p_plataforma not in ('android', 'ios') then return; end if;
  if p_resposta is not null and p_resposta not in ('ativou', 'negou', 'agora_nao') then return; end if;
  insert into public.notif_pedidos (user_id, plataforma, variante, resposta, respondeu_em)
  values (auth.uid(), p_plataforma, p_variante, p_resposta, case when p_resposta is null then null else now() end)
  on conflict (user_id, plataforma) do update
    set resposta = excluded.resposta, respondeu_em = excluded.respondeu_em
    where public.notif_pedidos.resposta is null and excluded.resposta is not null;
end $$;
revoke all on function public.registrar_pedido_notif(text, text, text) from public, anon;
grant execute on function public.registrar_pedido_notif(text, text, text) to authenticated;

-- 3. Resultado do teste para o painel
create or replace function public.admin_teste_ab_notif()
returns table (variante text, viram int, ativaram int, negaram int, agora_nao int)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  return query
  select v.x,
    (select count(*)::int from public.notif_pedidos n where n.variante = v.x),
    (select count(*)::int from public.notif_pedidos n where n.variante = v.x and n.resposta = 'ativou'),
    (select count(*)::int from public.notif_pedidos n where n.variante = v.x and n.resposta = 'negou'),
    (select count(*)::int from public.notif_pedidos n where n.variante = v.x and n.resposta = 'agora_nao')
  from (values ('a'), ('b')) as v(x);
end $$;
revoke all on function public.admin_teste_ab_notif() from public, anon;
grant execute on function public.admin_teste_ab_notif() to authenticated;
