-- OnAirSimulator - fundação local do Supabase
-- Migration 0001: tabelas centrais, constraints, índices, validação JSONB e timestamps.
-- Nenhum dado pessoal, credencial ou projeto hospedado é criado aqui.
--
-- Modelo de autoridade:
--   * O cliente lê os próprios dados.
--   * Conteúdo editável pelo jogador (bancadas, designs) pode ser escrito pelo cliente.
--   * Progressão oficial (XP, dinheiro, resultado de partida, ranking) só é escrita
--     pelo servidor (service role / Edge Functions). As políticas de RLS ficam em 0002.

begin;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Valida a forma da bancada serializada pelo motor:
--   { devices: [{ uid, type, x?, y? }], cables: [{ from:{uid,port}, to:{uid,port}, type }] }
-- O conteúdo semântico (portas válidas, sinal, etc.) é responsabilidade do motor.
-- Esta função só impede JSON arbitrário, tamanho absurdo e tipos errados.
create or replace function public.is_valid_bench(p_bench jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    jsonb_typeof(p_bench) = 'object'
    and jsonb_typeof(p_bench->'devices') = 'array'
    and jsonb_typeof(p_bench->'cables') = 'array'
    and pg_column_size(p_bench) <= 262144
    and jsonb_array_length(
      case when jsonb_typeof(p_bench->'devices') = 'array' then p_bench->'devices' else '[]'::jsonb end
    ) between 0 and 200
    and jsonb_array_length(
      case when jsonb_typeof(p_bench->'cables') = 'array' then p_bench->'cables' else '[]'::jsonb end
    ) between 0 and 600
    and not exists (
      select 1
      from jsonb_array_elements(
        case when jsonb_typeof(p_bench->'devices') = 'array' then p_bench->'devices' else '[]'::jsonb end
      ) as d
      where not coalesce(
        jsonb_typeof(d) = 'object'
        and jsonb_typeof(d->'uid') = 'string'
        and char_length(d->>'uid') between 1 and 64
        and jsonb_typeof(d->'type') = 'string'
        and char_length(d->>'type') between 1 and 64
      , false)
    )
    and not exists (
      select 1
      from jsonb_array_elements(
        case when jsonb_typeof(p_bench->'cables') = 'array' then p_bench->'cables' else '[]'::jsonb end
      ) as c
      where not coalesce(
        jsonb_typeof(c) = 'object'
        and jsonb_typeof(c->'from') = 'object'
        and jsonb_typeof(c->'from'->'uid') = 'string'
        and char_length(c->'from'->>'uid') between 1 and 64
        and jsonb_typeof(c->'from'->'port') = 'string'
        and char_length(c->'from'->>'port') between 1 and 64
        and jsonb_typeof(c->'to') = 'object'
        and jsonb_typeof(c->'to'->'uid') = 'string'
        and char_length(c->'to'->>'uid') between 1 and 64
        and jsonb_typeof(c->'to'->'port') = 'string'
        and char_length(c->'to'->>'port') between 1 and 64
        and jsonb_typeof(c->'type') = 'string'
        and char_length(c->>'type') between 1 and 32
      , false)
    )
  , false);
$$;

-- Estado opaco de modos (sandbox/academia/SOS): objeto JSON limitado.
create or replace function public.is_valid_state(p_state jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    jsonb_typeof(p_state) = 'object'
    and pg_column_size(p_state) <= 262144
  , false);
$$;

-- ---------------------------------------------------------------------------
-- Identidade e progressão
-- ---------------------------------------------------------------------------

create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  handle       text not null unique check (handle ~ '^[a-z0-9_]{3,24}$'),
  display_name text not null check (char_length(display_name) between 1 and 40),
  avatar_key   text check (avatar_key is null or avatar_key ~ '^[a-z0-9-]{1,40}$'),
  locale       text not null default 'pt-BR' check (locale in ('pt-BR', 'en', 'es')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

comment on table public.profiles is
  'Perfil público mínimo. Não contém e-mail nem dados de autenticação.';

create table public.career_progress (
  user_id     uuid primary key references public.profiles (id) on delete cascade,
  version     smallint not null default 2 check (version >= 1),
  xp          bigint not null default 0 check (xp >= 0),
  money       bigint not null default 0 check (money >= 0),
  cards       smallint not null default 1 check (cards between 0 and 3),
  role        text not null default 'Assistente de montagem'
              check (char_length(role) between 1 and 60),
  level       integer generated always as (((xp / 250)::integer) + 1) stored,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.career_progress is
  'Progressão oficial. XP, dinheiro, cartas e cargo só podem ser alterados pelo servidor.';

create table public.phase_progress (
  user_id        uuid not null references public.profiles (id) on delete cascade,
  phase_id       text not null check (phase_id ~ '^[a-z0-9][a-z0-9-]{1,63}$'),
  best_stars     smallint not null default 0 check (best_stars between 0 and 3),
  best_profit    bigint not null default 0,
  plays          integer not null default 0 check (plays >= 0),
  first_cleared_at timestamptz,
  last_played_at timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  primary key (user_id, phase_id)
);

create table public.game_versions (
  id             text primary key check (id ~ '^v?[0-9]+\.[0-9]+\.[0-9]+(-[a-zA-Z0-9.]+)?$'),
  engine_version text not null check (char_length(engine_version) between 1 and 40),
  catalog_hash   text check (catalog_hash is null or catalog_hash ~ '^[a-f0-9]{64}$'),
  phases_hash    text check (phases_hash is null or phases_hash ~ '^[a-f0-9]{64}$'),
  notes          text check (notes is null or char_length(notes) <= 2000),
  is_active      boolean not null default true,
  released_at    timestamptz,
  created_at     timestamptz not null default now()
);

comment on table public.game_versions is
  'Versões oficiais do motor/fases. O servidor valida a versão enviada pelo cliente.';

create table public.seasons (
  id         text primary key check (id ~ '^[a-z0-9][a-z0-9-]{1,31}$'),
  name       text not null check (char_length(name) between 1 and 80),
  starts_at  timestamptz not null default now(),
  ends_at    timestamptz,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  constraint seasons_window check (ends_at is null or ends_at > starts_at)
);

insert into public.seasons (id, name, starts_at, is_active)
values ('s1', 'Temporada 1', now(), true)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Conteúdo do jogador
-- ---------------------------------------------------------------------------

create table public.bench_saves (
  user_id        uuid not null references public.profiles (id) on delete cascade,
  phase_id       text not null check (phase_id ~ '^[a-z0-9][a-z0-9-]{1,63}$'),
  bench          jsonb not null check (public.is_valid_bench(bench)),
  schema_version smallint not null default 1 check (schema_version >= 1),
  is_public      boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  primary key (user_id, phase_id)
);

create table public.mode_progress (
  user_id      uuid not null references public.profiles (id) on delete cascade,
  mode         text not null check (mode in ('campaign', 'sandbox', 'academy', 'sos')),
  item_id      text not null check (item_id ~ '^[a-z0-9][a-z0-9_-]{0,63}$'),
  best_stars   smallint not null default 0 check (best_stars between 0 and 3),
  best_profit  bigint not null default 0,
  attempts     integer not null default 0 check (attempts >= 0),
  state        jsonb check (state is null or public.is_valid_state(state)),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  primary key (user_id, mode, item_id)
);

create table public.saved_designs (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.profiles (id) on delete cascade,
  name           text not null check (char_length(name) between 1 and 80),
  phase_id       text check (phase_id is null or phase_id ~ '^[a-z0-9][a-z0-9-]{1,63}$'),
  bench          jsonb not null check (public.is_valid_bench(bench)),
  schema_version smallint not null default 1 check (schema_version >= 1),
  is_public      boolean not null default false,
  share_slug     text not null unique default lower(substr(replace(gen_random_uuid()::text, '-', ''), 1, 16))
                 check (share_slug ~ '^[a-z0-9]{8,32}$'),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Partidas e ranking (escrita exclusiva do servidor)
-- ---------------------------------------------------------------------------

create table public.game_runs (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.profiles (id) on delete cascade,
  phase_id         text not null check (phase_id ~ '^[a-z0-9][a-z0-9-]{1,63}$'),
  game_version_id  text not null references public.game_versions (id),
  mode             text not null default 'campaign'
                   check (mode in ('campaign', 'sandbox', 'academy', 'sos')),
  status           text not null default 'started'
                   check (status in ('started', 'submitted', 'verified', 'rejected', 'expired')),
  idempotency_key  text not null check (idempotency_key ~ '^[A-Za-z0-9._:-]{8,128}$'),
  submit_key       text check (submit_key is null or submit_key ~ '^[A-Za-z0-9._:-]{8,128}$'),
  start_nonce      uuid not null default gen_random_uuid(),
  payload          jsonb check (payload is null or (
                     jsonb_typeof(payload) = 'object' and pg_column_size(payload) <= 524288
                   )),
  result           jsonb check (result is null or (
                     jsonb_typeof(result) = 'object' and pg_column_size(result) <= 65536
                   )),
  started_at       timestamptz not null default now(),
  expires_at       timestamptz not null default (now() + interval '2 hours'),
  submitted_at     timestamptz,
  verified_at      timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (user_id, idempotency_key),
  constraint game_runs_expiry check (expires_at > started_at)
);

create unique index game_runs_submit_key_idx
  on public.game_runs (user_id, submit_key)
  where submit_key is not null;

create table public.leaderboard_entries (
  season_id   text not null references public.seasons (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  phase_id    text not null check (phase_id ~ '^[a-z0-9][a-z0-9-]{1,63}$'),
  run_id      uuid references public.game_runs (id) on delete set null,
  best_stars  smallint not null default 0 check (best_stars between 0 and 3),
  best_profit bigint not null default 0,
  score       bigint not null check (score >= 0),
  achieved_at timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (season_id, user_id, phase_id)
);

comment on table public.leaderboard_entries is
  'Projeção oficial de ranking. Escrita somente pelo servidor; leitura pública via view.';

-- ---------------------------------------------------------------------------
-- Metas, conquistas e desafios
-- ---------------------------------------------------------------------------

create table public.achievements (
  id          text primary key check (id ~ '^[a-z0-9][a-z0-9-]{1,63}$'),
  title       text not null check (char_length(title) between 1 and 80),
  description text not null default '' check (char_length(description) <= 500),
  criteria    jsonb not null default '{}'::jsonb check (
                jsonb_typeof(criteria) = 'object' and pg_column_size(criteria) <= 8192
              ),
  points      integer not null default 0 check (points >= 0),
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

create table public.player_achievements (
  user_id        uuid not null references public.profiles (id) on delete cascade,
  achievement_id text not null references public.achievements (id) on delete cascade,
  run_id         uuid references public.game_runs (id) on delete set null,
  unlocked_at    timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

create table public.daily_challenges (
  id             uuid primary key default gen_random_uuid(),
  season_id      text not null references public.seasons (id) on delete cascade,
  challenge_date date not null default current_date,
  phase_id       text not null check (phase_id ~ '^[a-z0-9][a-z0-9-]{1,63}$'),
  modifier       jsonb not null default '{}'::jsonb check (
                   jsonb_typeof(modifier) = 'object' and pg_column_size(modifier) <= 8192
                 ),
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  unique (challenge_date)
);

-- ---------------------------------------------------------------------------
-- Turmas (modo professor) e denúncias
-- ---------------------------------------------------------------------------

create table public.classes (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references public.profiles (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 80),
  join_code  text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))
             check (join_code ~ '^[A-Z0-9]{6,12}$'),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.class_members (
  class_id  uuid not null references public.classes (id) on delete cascade,
  user_id   uuid not null references public.profiles (id) on delete cascade,
  role      text not null default 'student' check (role in ('teacher', 'student')),
  joined_at timestamptz not null default now(),
  primary key (class_id, user_id)
);

-- O dono da turma entra automaticamente como professor.
create or replace function public.add_class_owner_membership()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.class_members (class_id, user_id, role)
  values (new.id, new.owner_id, 'teacher')
  on conflict (class_id, user_id) do update set role = 'teacher';
  return new;
end;
$$;

create trigger trg_classes_owner_membership
  after insert on public.classes
  for each row execute function public.add_class_owner_membership();

create table public.reports (
  id              uuid primary key default gen_random_uuid(),
  reporter_id     uuid not null references public.profiles (id) on delete cascade,
  target_type     text not null check (target_type in ('profile', 'design', 'run', 'leaderboard')),
  target_id       text not null check (char_length(target_id) between 1 and 128),
  reason          text not null check (reason in (
                    'spam', 'abuse', 'cheating', 'inappropriate_name', 'bug', 'other'
                  )),
  details         text check (details is null or char_length(details) <= 2000),
  status          text not null default 'open'
                  check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  resolution_note text check (resolution_note is null or char_length(resolution_note) <= 2000),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  resolved_at     timestamptz
);

-- ---------------------------------------------------------------------------
-- Índices
-- ---------------------------------------------------------------------------

create index career_progress_xp_idx on public.career_progress (xp desc);
create index phase_progress_user_idx on public.phase_progress (user_id);
create index game_runs_user_status_idx on public.game_runs (user_id, status);
create index game_runs_phase_idx on public.game_runs (phase_id);
create index leaderboard_entries_score_idx
  on public.leaderboard_entries (season_id, phase_id, score desc);
create index daily_challenges_date_idx
  on public.daily_challenges (challenge_date)
  where is_active;
create index class_members_user_idx on public.class_members (user_id);
create index reports_status_idx on public.reports (status, created_at);

-- ---------------------------------------------------------------------------
-- updated_at
-- ---------------------------------------------------------------------------

create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger trg_career_progress_updated before update on public.career_progress
  for each row execute function public.set_updated_at();
create trigger trg_phase_progress_updated before update on public.phase_progress
  for each row execute function public.set_updated_at();
create trigger trg_bench_saves_updated before update on public.bench_saves
  for each row execute function public.set_updated_at();
create trigger trg_mode_progress_updated before update on public.mode_progress
  for each row execute function public.set_updated_at();
create trigger trg_saved_designs_updated before update on public.saved_designs
  for each row execute function public.set_updated_at();
create trigger trg_game_runs_updated before update on public.game_runs
  for each row execute function public.set_updated_at();
create trigger trg_leaderboard_entries_updated before update on public.leaderboard_entries
  for each row execute function public.set_updated_at();
create trigger trg_classes_updated before update on public.classes
  for each row execute function public.set_updated_at();
create trigger trg_reports_updated before update on public.reports
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Provisionamento de perfil e carreira no primeiro login
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, handle, display_name)
  values (
    new.id,
    'player_' || substr(replace(new.id::text, '-', ''), 1, 16),
    'Jogador'
  )
  on conflict (id) do nothing;

  insert into public.career_progress (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

-- Backfill para usuários que já existiam antes desta migration.
insert into public.profiles (id, handle, display_name)
select
  u.id,
  'player_' || substr(replace(u.id::text, '-', ''), 1, 16),
  'Jogador'
from auth.users u
on conflict (id) do nothing;

insert into public.career_progress (user_id)
select u.id
from auth.users u
on conflict (user_id) do nothing;

drop trigger if exists onair_handle_new_user on auth.users;
create trigger onair_handle_new_user
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Funções internas não são chamáveis pelo cliente.
revoke all on function public.set_updated_at() from PUBLIC, anon, authenticated;
revoke all on function public.handle_new_user() from PUBLIC, anon, authenticated;
revoke all on function public.add_class_owner_membership() from PUBLIC, anon, authenticated;
revoke all on function public.is_valid_bench(jsonb) from PUBLIC, anon, authenticated;
revoke all on function public.is_valid_state(jsonb) from PUBLIC, anon, authenticated;

commit;
