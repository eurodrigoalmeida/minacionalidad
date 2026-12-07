-- "by HolaNomad" embaixo do nome: liga e desliga no painel. Começa desligado.
insert into public.feature_flags (key, enabled, descricao)
values ('assinatura', false, 'Assinatura "by HolaNomad"')
on conflict (key) do nothing;
