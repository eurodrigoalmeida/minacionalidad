-- Mi Nacionalidad: base do treino CCSE (perfis, respostas, provas de treino, leads, chaves de função)

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text check (char_length(nome) <= 120),
  nacionalidade text check (nacionalidade ~ '^[A-Z]{2}$'),
  idioma text not null default 'pt' check (idioma in ('pt','en','es')),
  data_prova date,
  meta_diaria int not null default 20 check (meta_diaria in (10,20,30)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.answers (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  question_id int not null check (question_id between 1001 and 5999),
  correct boolean not null,
  mode text not null check (mode in ('treino','simulado','erros','dia','assunto')),
  created_at timestamptz not null default now()
);
create index answers_user_idx on public.answers (user_id, created_at);

create table public.mock_exams (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  score int not null check (score between 0 and 25),
  total int not null default 25 check (total = 25),
  created_at timestamptz not null default now()
);
create index mock_exams_user_idx on public.mock_exams (user_id, created_at);

create table public.leads (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  kind text not null check (kind in ('cadastro','ajuda')),
  nome text check (char_length(nome) <= 120),
  whatsapp text check (char_length(whatsapp) between 6 and 30),
  email text check (char_length(email) <= 200),
  nacionalidade text check (nacionalidade ~ '^[A-Z]{2}$'),
  tempo_espanha text check (char_length(tempo_espanha) <= 60),
  dele text check (char_length(dele) <= 60),
  nota int check (nota between 0 and 25),
  idioma text check (idioma in ('pt','en','es')),
  consentimento boolean not null default false,
  source text not null default 'web',
  enviado_portal_em timestamptz,
  created_at timestamptz not null default now()
);
create index leads_created_idx on public.leads (created_at);
create index leads_user_idx on public.leads (user_id);

create table public.feature_flags (
  key text primary key,
  enabled boolean not null default true,
  descricao text
);
insert into public.feature_flags (key, descricao) values
  ('estudar', 'Estudar 10 perguntas com explicação'),
  ('prova', 'Prova de treino de 25 perguntas'),
  ('assuntos', 'Estudar por assunto'),
  ('erros', 'Meus erros'),
  ('evolucao', 'Minha evolução'),
  ('ajuda', 'Quero ajuda com a nacionalidade');

-- updated_at automático
create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- RLS
alter table public.profiles enable row level security;
alter table public.answers enable row level security;
alter table public.mock_exams enable row level security;
alter table public.leads enable row level security;
alter table public.feature_flags enable row level security;

create policy profiles_select_own on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profiles_insert_own on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy profiles_update_own on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy answers_select_own on public.answers for select to authenticated using (user_id = (select auth.uid()));
create policy answers_insert_own on public.answers for insert to authenticated with check (user_id = (select auth.uid()));
create policy answers_delete_own on public.answers for delete to authenticated using (user_id = (select auth.uid()));

create policy mock_select_own on public.mock_exams for select to authenticated using (user_id = (select auth.uid()));
create policy mock_insert_own on public.mock_exams for insert to authenticated with check (user_id = (select auth.uid()));
create policy mock_delete_own on public.mock_exams for delete to authenticated using (user_id = (select auth.uid()));

-- leads: ninguém lê nem escreve direto; só pela função submit_lead
create policy flags_read on public.feature_flags for select to anon, authenticated using (true);

-- Recebe leads (visitante ou logado), com validação e limite de envios
create or replace function public.submit_lead(
  p_kind text, p_nome text, p_whatsapp text, p_email text, p_nacionalidade text,
  p_tempo_espanha text, p_dele text, p_nota int, p_idioma text, p_consentimento boolean
) returns bigint
language plpgsql security definer set search_path = '' as $$
declare v_id bigint; v_recent int; v_wa text;
begin
  if p_kind not in ('cadastro','ajuda') then raise exception 'tipo inválido'; end if;
  if coalesce(p_consentimento,false) is not true then raise exception 'consentimento obrigatório'; end if;
  v_wa := regexp_replace(coalesce(p_whatsapp,''), '[^0-9+]', '', 'g');
  if char_length(v_wa) < 6 or char_length(v_wa) > 30 then raise exception 'WhatsApp inválido'; end if;
  select count(*) into v_recent from public.leads
    where whatsapp = v_wa and created_at > now() - interval '1 day';
  if v_recent >= 5 then raise exception 'muitos envios, tente amanhã'; end if;
  insert into public.leads (user_id, kind, nome, whatsapp, email, nacionalidade, tempo_espanha, dele, nota, idioma, consentimento)
  values (auth.uid(), p_kind, left(nullif(trim(p_nome),''),120), v_wa, left(nullif(trim(p_email),''),200),
          nullif(p_nacionalidade,''), left(p_tempo_espanha,60), left(p_dele,60), p_nota, p_idioma, true)
  returning id into v_id;
  return v_id;
end $$;
revoke all on function public.submit_lead(text,text,text,text,text,text,text,int,text,boolean) from public, anon, authenticated;
grant execute on function public.submit_lead(text,text,text,text,text,text,text,int,text,boolean) to anon, authenticated;
revoke all on function public.touch_updated_at() from public, anon, authenticated;
