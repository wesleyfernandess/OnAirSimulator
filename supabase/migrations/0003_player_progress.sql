-- Armazenamento genérico de progresso por jogador, usado pela camada src/services/sync.js.
-- É um documento chave/valor com revisão otimista; as tabelas normalizadas continuam existindo
-- para relatórios e para a evolução futura. RLS: cada usuário só acessa as próprias linhas.
create table public.player_progress (
  user_id    uuid not null references auth.users(id) on delete cascade,
  key        text not null check (length(key) between 1 and 120),
  payload    jsonb not null check (pg_column_size(payload) <= 262144),
  revision   integer not null default 1 check (revision > 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

create index player_progress_user_updated_idx
  on public.player_progress (user_id, updated_at desc);

alter table public.player_progress enable row level security;

create policy player_progress_select_own
  on public.player_progress for select to authenticated
  using ((select auth.uid()) = user_id);

create policy player_progress_insert_own
  on public.player_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy player_progress_update_own
  on public.player_progress for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy player_progress_delete_own
  on public.player_progress for delete to authenticated
  using ((select auth.uid()) = user_id);

create trigger trg_player_progress_updated
  before update on public.player_progress
  for each row execute function public.set_updated_at();

comment on table public.player_progress is
'Progresso por jogador em documentos JSONB com revisão otimista. O cliente autenticado só lê/escreve as próprias linhas; XP, dinheiro e ranking oficiais não são gravados aqui sem validação no servidor.';
