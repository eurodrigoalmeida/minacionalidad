-- Admin liga e desliga recursos do site (feature_flags) pelo painel.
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
  update public.feature_flags set enabled = p_ligado where key = p_key;
  if not found then
    raise exception 'recurso inexistente' using errcode = 'P0002';
  end if;
end;
$$;
revoke all on function public.admin_definir_recurso(text, boolean) from public, anon;
grant execute on function public.admin_definir_recurso(text, boolean) to authenticated;

-- Por enquanto o site fica totalmente isento: sem a chamada de ajuda com a nacionalidade.
update public.feature_flags set enabled = false where key = 'ajuda';
