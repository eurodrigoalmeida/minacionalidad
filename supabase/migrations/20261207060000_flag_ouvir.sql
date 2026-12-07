-- Botão "Ouvir" da pergunta: desligado no lançamento, liga na versão 2 (painel > Ligar e desligar).
insert into public.feature_flags (key, enabled, descricao) values
  ('ouvir', false, 'Ouvir a pergunta (voz)')
on conflict (key) do nothing;
