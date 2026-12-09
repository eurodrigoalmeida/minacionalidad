-- Excluir a própria conta (exigência das lojas Google Play e App Store).
-- Apaga perfil, respostas, provas e o login. Pedidos de ajuda (leads) ficam sem vínculo com a conta
-- (a chave estrangeira já faz "on delete set null"), porque a pessoa pediu contato antes.
create or replace function public.excluir_minha_conta()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare v uuid := auth.uid();
begin
  if v is null then
    raise exception 'sem login' using errcode = '42501';
  end if;
  delete from public.answers where user_id = v;
  delete from public.mock_exams where user_id = v;
  delete from public.profiles where id = v;
  delete from auth.users where id = v;
end;
$$;
revoke all on function public.excluir_minha_conta() from public, anon;
grant execute on function public.excluir_minha_conta() to authenticated;
