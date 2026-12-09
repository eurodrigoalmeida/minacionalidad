-- Notificação escrita no painel (Painel > Notificações). A função enviar-notificacao (só admin) envia.
create table if not exists public.push_envios (
  id bigint generated always as identity primary key,
  criado_em timestamptz not null default now(),
  por uuid references auth.users(id) on delete set null,
  publico text not null,
  textos jsonb not null,
  total int not null default 0,
  enviados int not null default 0
);
alter table public.push_envios enable row level security;
drop policy if exists "admin le envios" on public.push_envios;
create policy "admin le envios" on public.push_envios for select using (public.is_admin());
