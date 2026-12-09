-- "Esqueci minha senha": desligado até o e-mail do site (SMTP próprio, ex. Postmark) estar ligado no Supabase.
-- Sem SMTP próprio o Supabase só manda e-mail para quem é da equipe do projeto.
insert into public.feature_flags (key, enabled, descricao) values
  ('recuperar_senha', false, 'Esqueci minha senha (precisa do SMTP próprio no Supabase)')
on conflict (key) do nothing;
