-- Chaves do painel por plataforma: cada recurso pode ficar ligado ou desligado
-- separado no site (web), no app Android (android) e no app iPhone (ios).
-- Compatível com o que já existe: a coluna "enabled" continua e espelha o valor do site,
-- e quem muda só "enabled" (SQL antigo) muda as três plataformas juntas.

alter table public.feature_flags
  add column if not exists web boolean,
  add column if not exists android boolean,
  add column if not exists ios boolean;

-- Hoje tudo vale igual nas três: copia o valor atual
update public.feature_flags
  set web = coalesce(web, enabled), android = coalesce(android, enabled), ios = coalesce(ios, enabled);

create or replace function public.feature_flags_plataformas() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.web := coalesce(new.web, new.enabled);
    new.android := coalesce(new.android, new.enabled);
    new.ios := coalesce(new.ios, new.enabled);
  elsif new.enabled is distinct from old.enabled
        and new.web is not distinct from old.web
        and new.android is not distinct from old.android
        and new.ios is not distinct from old.ios then
    -- mudou só o valor geral: vale para todas as plataformas
    new.web := new.enabled; new.android := new.enabled; new.ios := new.enabled;
  end if;
  new.enabled := new.web;
  return new;
end $$;

drop trigger if exists feature_flags_plataformas on public.feature_flags;
create trigger feature_flags_plataformas before insert or update on public.feature_flags
  for each row execute function public.feature_flags_plataformas();

alter table public.feature_flags
  alter column web set not null,
  alter column android set not null,
  alter column ios set not null;

-- Painel: liga ou desliga um recurso numa plataforma
create or replace function public.admin_definir_recurso_plataforma(p_key text, p_plataforma text, p_ligado boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'acesso negado' using errcode = '42501';
  end if;
  if p_plataforma = 'web' then
    update public.feature_flags set web = p_ligado where key = p_key;
  elsif p_plataforma = 'android' then
    update public.feature_flags set android = p_ligado where key = p_key;
  elsif p_plataforma = 'ios' then
    update public.feature_flags set ios = p_ligado where key = p_key;
  else
    raise exception 'plataforma inválida' using errcode = '22023';
  end if;
  if not found then
    raise exception 'recurso inexistente' using errcode = 'P0002';
  end if;
end;
$$;
revoke all on function public.admin_definir_recurso_plataforma(text, text, boolean) from public, anon;
grant execute on function public.admin_definir_recurso_plataforma(text, text, boolean) to authenticated;

-- A função antiga (um botão só) continua funcionando: muda as três plataformas juntas
create or replace function public.admin_definir_recurso(p_key text, p_ligado boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'acesso negado' using errcode = '42501';
  end if;
  update public.feature_flags set web = p_ligado, android = p_ligado, ios = p_ligado where key = p_key;
  if not found then
    raise exception 'recurso inexistente' using errcode = 'P0002';
  end if;
end;
$$;
