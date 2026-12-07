-- Convite para adicionar o site à tela de início do celular (liga e desliga no painel).
insert into public.feature_flags (key, enabled, descricao) values
  ('instalar_app', true, 'Convite para pôr na tela de início')
on conflict (key) do nothing;
