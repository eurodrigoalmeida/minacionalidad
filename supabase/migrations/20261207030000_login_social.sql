-- Botões "Entrar com Google" e "Entrar com Apple": aparecem só quando ligados no painel.
insert into public.feature_flags (key, enabled, descricao) values
  ('login_google', false, 'Entrar com Google'),
  ('login_apple', false, 'Entrar com Apple')
on conflict (key) do nothing;
