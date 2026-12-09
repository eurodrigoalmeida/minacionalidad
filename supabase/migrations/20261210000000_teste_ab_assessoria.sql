-- Teste A/B da página de assessoria (antiga "Quero ajuda").
-- Versão A: a pessoa deixa só o WhatsApp e a assessoria chama.
-- Versão B: botão verde "Falar no WhatsApp" abre o WhatsApp da assessoria com mensagem pronta.
-- O sorteio é fixo por conta (feito no app a partir do id da pessoa), então ela vê sempre a mesma versão.

-- 1. Configurações de texto do site (número do WhatsApp da assessoria e qual versão mostrar)
create table if not exists public.config_site (
  key text primary key,
  value text not null default '',
  descricao text,
  updated_at timestamptz not null default now()
);
alter table public.config_site enable row level security;
drop policy if exists config_site_leitura on public.config_site;
create policy config_site_leitura on public.config_site for select to anon, authenticated using (true);
grant select on public.config_site to anon, authenticated;

insert into public.config_site (key, value, descricao) values
  ('whatsapp_assessoria', '', 'Número do WhatsApp da assessoria, com código do país. Sem número, todo mundo vê a versão A.'),
  ('ajuda_versao', 'teste', 'Página de assessoria: teste (sorteio 50/50), a ou b')
on conflict (key) do nothing;

create or replace function public.admin_definir_config(p_key text, p_value text) returns void
language plpgsql security definer set search_path = '' as $$
declare v text := trim(coalesce(p_value, ''));
begin
  if not public.is_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  if p_key = 'ajuda_versao' and v not in ('teste', 'a', 'b') then raise exception 'versão inválida'; end if;
  if p_key = 'whatsapp_assessoria' then
    v := regexp_replace(v, '[^0-9]', '', 'g');
    if v <> '' and (char_length(v) < 8 or char_length(v) > 15) then raise exception 'número inválido'; end if;
  end if;
  update public.config_site set value = v, updated_at = now() where key = p_key;
  if not found then raise exception 'configuração desconhecida'; end if;
end $$;
revoke all on function public.admin_definir_config(text, text) from public, anon;
grant execute on function public.admin_definir_config(text, text) to authenticated;

-- 2. Leads guardam a versão; novo tipo "whatsapp" = tocou em "Falar no WhatsApp" (versão B)
alter table public.leads add column if not exists variante text check (variante in ('a', 'b'));
alter table public.leads drop constraint if exists leads_kind_check;
alter table public.leads add constraint leads_kind_check check (kind in ('cadastro', 'ajuda', 'whatsapp'));

-- 3. Quem abriu a página (uma linha por pessoa, na primeira vez)
create table if not exists public.ajuda_visitas (
  user_id uuid primary key references auth.users(id) on delete cascade,
  variante text not null check (variante in ('a', 'b')),
  created_at timestamptz not null default now()
);
alter table public.ajuda_visitas enable row level security;

create or replace function public.registrar_visita_ajuda(p_variante text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or p_variante not in ('a', 'b') then return; end if;
  insert into public.ajuda_visitas (user_id, variante) values (auth.uid(), p_variante) on conflict (user_id) do nothing;
end $$;
revoke all on function public.registrar_visita_ajuda(text) from public, anon;
grant execute on function public.registrar_visita_ajuda(text) to authenticated;

-- 4. Contato pela página de assessoria (A com WhatsApp, B sem)
create or replace function public.contato_assessoria(
  p_variante text, p_nome text, p_whatsapp text, p_email text, p_nacionalidade text, p_nota int, p_idioma text
) returns bigint
language plpgsql security definer set search_path = '' as $$
declare v_id bigint; v_wa text; v_kind text;
begin
  if auth.uid() is null then raise exception 'entre na sua conta'; end if;
  if p_variante not in ('a', 'b') then raise exception 'versão inválida'; end if;
  v_kind := case when p_variante = 'a' then 'ajuda' else 'whatsapp' end;
  if p_variante = 'a' then
    v_wa := regexp_replace(coalesce(p_whatsapp, ''), '[^0-9+]', '', 'g');
    if char_length(regexp_replace(v_wa, '[^0-9]', '', 'g')) < 8 or char_length(v_wa) > 30 then raise exception 'WhatsApp inválido'; end if;
  end if;
  -- no máximo um contato por pessoa por dia em cada versão (tocar de novo não duplica)
  select id into v_id from public.leads
    where user_id = auth.uid() and kind = v_kind and created_at > now() - interval '1 day'
    order by created_at desc limit 1;
  if v_id is not null then
    if v_wa is not null then update public.leads set whatsapp = v_wa where id = v_id; end if;
    return v_id;
  end if;
  insert into public.leads (user_id, kind, nome, whatsapp, email, nacionalidade, nota, idioma, consentimento, variante)
  values (auth.uid(), v_kind, left(nullif(trim(p_nome), ''), 120), v_wa, left(nullif(trim(p_email), ''), 200),
          nullif(p_nacionalidade, ''), p_nota, p_idioma, true, p_variante)
  returning id into v_id;
  insert into public.ajuda_visitas (user_id, variante) values (auth.uid(), p_variante) on conflict (user_id) do nothing;
  return v_id;
end $$;
revoke all on function public.contato_assessoria(text, text, text, text, text, int, text) from public, anon;
grant execute on function public.contato_assessoria(text, text, text, text, text, int, text) to authenticated;

-- 5. Resultado do teste para o painel
create or replace function public.admin_teste_ab_ajuda()
returns table (variante text, abriram int, contatos int, clientes int)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  return query
  select v.x,
    (select count(*)::int from public.ajuda_visitas a where a.variante = v.x),
    (select count(distinct l.user_id)::int from public.leads l where l.variante = v.x),
    (select count(distinct l.user_id)::int from public.leads l where l.variante = v.x and l.status = 'cliente')
  from (values ('a'), ('b')) as v(x);
end $$;
revoke all on function public.admin_teste_ab_ajuda() from public, anon;
grant execute on function public.admin_teste_ab_ajuda() to authenticated;
