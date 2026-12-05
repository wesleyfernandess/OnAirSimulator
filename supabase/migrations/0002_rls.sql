-- OnAirSimulator - Migration 0002: RLS, grants e projeção pública de ranking.
-- Regra: o cliente só lê/edita os próprios dados. XP, dinheiro, resultado de partida
-- e ranking são escritos exclusivamente pelo servidor (service role / Edge Functions).

begin;

-- ---------------------------------------------------------------------------
-- Helpers de turma (security definer para evitar recursão entre classes e members)
-- ---------------------------------------------------------------------------

create or replace function public.is_class_owner(p_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.classes c
    where c.id = p_class_id
      and c.owner_id = (select auth.uid())
  );
$$;

create or replace function public.is_class_member(p_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.class_members m
    where m.class_id = p_class_id
      and m.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_class_owner(uuid) from PUBLIC, anon, authenticated;
revoke all on function public.is_class_member(uuid) from PUBLIC, anon, authenticated;
grant execute on function public.is_class_owner(uuid) to authenticated;
grant execute on function public.is_class_member(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- RLS em todas as tabelas expostas
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.career_progress enable row level security;
alter table public.phase_progress enable row level security;
alter table public.game_versions enable row level security;
alter table public.seasons enable row level security;
alter table public.bench_saves enable row level security;
alter table public.mode_progress enable row level security;
alter table public.saved_designs enable row level security;
alter table public.game_runs enable row level security;
alter table public.leaderboard_entries enable row level security;
alter table public.achievements enable row level security;
alter table public.player_achievements enable row level security;
alter table public.daily_challenges enable row level security;
alter table public.classes enable row level security;
alter table public.class_members enable row level security;
alter table public.reports enable row level security;

-- ---------------------------------------------------------------------------
-- Perfis: leitura e edição apenas do próprio perfil.
-- XP/dinheiro não ficam aqui; handle é imutável pelo cliente.
-- ---------------------------------------------------------------------------

create policy profiles_select_own
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy profiles_update_own
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- ---------------------------------------------------------------------------
-- Progressão oficial: somente leitura para o dono. Escrita = servidor.
-- ---------------------------------------------------------------------------

create policy career_progress_select_own
  on public.career_progress for select to authenticated
  using ((select auth.uid()) = user_id);

create policy phase_progress_select_own
  on public.phase_progress for select to authenticated
  using ((select auth.uid()) = user_id);

create policy mode_progress_select_own
  on public.mode_progress for select to authenticated
  using ((select auth.uid()) = user_id);

create policy player_achievements_select_own
  on public.player_achievements for select to authenticated
  using ((select auth.uid()) = user_id);

create policy game_runs_select_own
  on public.game_runs for select to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Conteúdo editável pelo jogador
-- ---------------------------------------------------------------------------

create policy bench_saves_select_own
  on public.bench_saves for select to authenticated
  using ((select auth.uid()) = user_id);

create policy bench_saves_insert_own
  on public.bench_saves for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy bench_saves_update_own
  on public.bench_saves for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy bench_saves_delete_own
  on public.bench_saves for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy saved_designs_select_own
  on public.saved_designs for select to authenticated
  using ((select auth.uid()) = user_id);

create policy saved_designs_insert_own
  on public.saved_designs for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy saved_designs_update_own
  on public.saved_designs for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy saved_designs_delete_own
  on public.saved_designs for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Catálogo público (somente leitura): versões, temporadas, conquistas e desafios.
-- ---------------------------------------------------------------------------

create policy game_versions_select_active
  on public.game_versions for select to anon, authenticated
  using (is_active = true);

create policy seasons_select_public
  on public.seasons for select to anon, authenticated
  using (true);

create policy achievements_select_active
  on public.achievements for select to anon, authenticated
  using (is_active = true);

create policy daily_challenges_select_active
  on public.daily_challenges for select to anon, authenticated
  using (is_active = true);

-- ---------------------------------------------------------------------------
-- Turmas: dono administra; aluno vê a própria turma e a própria matrícula.
-- Entrar por join_code depende de RPC/Edge Function futura com service role.
-- ---------------------------------------------------------------------------

create policy classes_select_owner_or_member
  on public.classes for select to authenticated
  using (
    owner_id = (select auth.uid())
    or public.is_class_member(id)
  );

create policy classes_insert_owner
  on public.classes for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy classes_update_owner
  on public.classes for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy classes_delete_owner
  on public.classes for delete to authenticated
  using (owner_id = (select auth.uid()));

create policy class_members_select_self_or_owner
  on public.class_members for select to authenticated
  using (
    user_id = (select auth.uid())
    or public.is_class_owner(class_id)
  );

create policy class_members_insert_owner
  on public.class_members for insert to authenticated
  with check (public.is_class_owner(class_id));

create policy class_members_update_owner
  on public.class_members for update to authenticated
  using (public.is_class_owner(class_id))
  with check (public.is_class_owner(class_id));

create policy class_members_delete_self_or_owner
  on public.class_members for delete to authenticated
  using (
    user_id = (select auth.uid())
    or public.is_class_owner(class_id)
  );

-- ---------------------------------------------------------------------------
-- Denúncias: o autor lê e cria apenas as suas. Triagem = servidor.
-- ---------------------------------------------------------------------------

create policy reports_select_own
  on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()));

create policy reports_insert_own
  on public.reports for insert to authenticated
  with check (
    reporter_id = (select auth.uid())
    and status = 'open'
    and resolved_at is null
    and resolution_note is null
  );

-- leaderboard_entries: RLS habilitado e nenhuma policy de cliente.
-- A leitura pública passa exclusivamente pela view abaixo.

-- ---------------------------------------------------------------------------
-- Ranking público sem dados privados
-- ---------------------------------------------------------------------------

create or replace view public.leaderboard
with (security_invoker = false)
as
select
  se.id                as season_id,
  se.name              as season_name,
  le.phase_id          as phase_id,
  p.handle             as handle,
  p.display_name       as display_name,
  p.avatar_key         as avatar_key,
  le.best_stars        as best_stars,
  le.best_profit       as best_profit,
  le.score             as score,
  rank() over (
    partition by le.season_id, le.phase_id
    order by le.score desc, le.best_stars desc, le.achieved_at asc, p.handle asc
  )                    as position,
  le.achieved_at       as achieved_at
from public.leaderboard_entries le
join public.profiles p on p.id = le.user_id
join public.seasons se on se.id = le.season_id;

comment on view public.leaderboard is
  'Ranking público e seguro: apenas handle, nome de exibição, avatar e métricas do jogo.';

-- ---------------------------------------------------------------------------
-- Grants explícitos (o default do Supabase concede demais; aqui é mínimo)
-- ---------------------------------------------------------------------------

revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (display_name, avatar_key, locale) on table public.profiles to authenticated;

revoke all on table public.career_progress from anon, authenticated;
grant select on table public.career_progress to authenticated;

revoke all on table public.phase_progress from anon, authenticated;
grant select on table public.phase_progress to authenticated;

revoke all on table public.mode_progress from anon, authenticated;
grant select on table public.mode_progress to authenticated;

revoke all on table public.game_runs from anon, authenticated;
grant select on table public.game_runs to authenticated;

revoke all on table public.player_achievements from anon, authenticated;
grant select on table public.player_achievements to authenticated;

revoke all on table public.bench_saves from anon, authenticated;
grant select, insert, update, delete on table public.bench_saves to authenticated;

revoke all on table public.saved_designs from anon, authenticated;
grant select, insert, update, delete on table public.saved_designs to authenticated;

revoke all on table public.game_versions from anon, authenticated;
grant select on table public.game_versions to anon, authenticated;

revoke all on table public.seasons from anon, authenticated;
grant select on table public.seasons to anon, authenticated;

revoke all on table public.achievements from anon, authenticated;
grant select on table public.achievements to anon, authenticated;

revoke all on table public.daily_challenges from anon, authenticated;
grant select on table public.daily_challenges to anon, authenticated;

revoke all on table public.classes from anon, authenticated;
grant select, insert, update, delete on table public.classes to authenticated;

revoke all on table public.class_members from anon, authenticated;
grant select, insert, update, delete on table public.class_members to authenticated;

revoke all on table public.reports from anon, authenticated;
grant select, insert on table public.reports to authenticated;

-- Ranking: a tabela-base não é legível pelo cliente; só a projeção é pública.
revoke all on table public.leaderboard_entries from anon, authenticated;
revoke all on table public.leaderboard from anon, authenticated;
grant select on table public.leaderboard to anon, authenticated;

commit;
