// @ts-nocheck
// (o motor embarcado em _shared é JavaScript puro, gerado a partir de src/)
// Edge Function: submit-run
// Recebe a bancada de uma partida já criada por start-run. O cliente NÃO envia XP,
// dinheiro, estrelas, ranking nem resultado: esses campos são calculados/escritos
// exclusivamente pelo servidor.
//
// Runtime: Supabase Edge Functions (Deno).
// Deploy: supabase functions deploy submit-run
// Segredos esperados: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY.
//
// VERIFICAÇÃO REAL: a bancada é validada com o MESMO motor do jogo, embarcado em
// `supabase/functions/_shared/` por `tools/homologacao/build-edge-engine.mjs`
// (catálogo, fases, soluções de referência e graph.js). Não existe segunda cópia manual
// das regras aqui: o import vem do bundle gerado e conferido por `manifest.json`.
//
// O que esta função grava: `game_runs.status` (`verified` ou `rejected`), `result`,
// `submitted_at`, `verified_at`, `submit_key` e o `payload` da partida. Quando verificada,
// chama a RPC `apply_verified_run` (migration 0004) que aplica XP, dinheiro, cartas,
// progresso de fase e leaderboard uma única vez por `run_id`; a resposta traz
// `rewards_pending` e `rewards`.
//
// Histórico: antes da verificação embarcada esta função devolvia
// `{ verified: false, reason: 'engine_bundle_not_embedded' }` para toda submissão.
// Esse motivo não é mais retornado; partidas antigas com status `submitted` continuam
// sendo respondidas de forma idempotente com `legacy_submission_not_verified`.

import { createClient } from 'jsr:@supabase/supabase-js@2';
import {
  CATALOG,
  ALL_PHASES,
  REFERENCES,
  evaluate,
  bill,
  stars,
  findProblem,
  canConnect,
  BUNDLE_VERSION,
  BUNDLE_SHA256,
  CATALOG_SHA256,
  PHASES_SHA256,
} from '../_shared/index.js';
import { verifySubmission } from '../_shared/verify.js';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });

// Aplica XP/dinheiro/cartas/fase/leaderboard de forma idempotente pela RPC 0004.
// Se a RPC falhar, a partida continua verificada e a resposta marca rewards_pending.
async function applyRewards(admin: ReturnType<typeof createClient>, runId: string) {
  try {
    const { data, error } = await admin.rpc('apply_verified_run', { p_run_id: runId });
    if (error) return { pending: true, reason: 'rewards_rpc_error', rewards: null };
    if (!data || typeof data !== 'object') return { pending: true, reason: 'rewards_empty', rewards: null };
    const result = data as { ok?: boolean; applied?: boolean; reason?: string; rewards?: unknown };
    if (result.ok !== true) return { pending: true, reason: result.reason || 'rewards_not_applied', rewards: null };
    return { pending: false, applied: result.applied === true, rewards: result.rewards ?? null };
  } catch {
    return { pending: true, reason: 'rewards_exception', rewards: null };
  }
}

const RUN_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const VERSION_ID = /^v?[0-9]+\.[0-9]+\.[0-9]+(-[a-zA-Z0-9.]+)?$/;
const IDEMPOTENCY_KEY = /^[A-Za-z0-9._:-]{8,128}$/;
const DIFFICULTIES = new Set(['facil', 'normal', 'profissional']);

// Venue padrão do briefings.js para fases que não declaram `venue`.
// A tabela de fases oficial (ALL_PHASES) é a autoridade; o cliente nunca informa o venue.
const DEFAULT_VENUE = ['local-tomada', 'local-internet'];

// Equipamentos fixos são os do catálogo oficial com `fixed: true`. O jogador pode
// usar apenas os fixos do venue da fase reservada; um fixo extra (ex.: telão numa
// fase que não o prevê) é tentativa de burlar o briefing e deve ser rejeitado
// ANTES da verificação, porque o motor avalia a bancada recebida, não a original.
function validateVenueEquipment(phase, bench) {
  const phaseVenue = Array.isArray(phase?.venue) ? phase.venue : [];
  const allowed = new Set(phaseVenue.length > 0 ? phaseVenue : DEFAULT_VENUE);

  for (const device of bench.devices) {
    const type = (device as { type?: unknown }).type;
    const def = typeof type === 'string' ? CATALOG[type] : null;
    if (def && def.fixed === true && !allowed.has(type)) {
      return {
        error: 'unexpected_venue_equipment',
        phase_id: phase?.id ?? null,
        type,
      };
    }
  }
  return null;
}

// Verifica a integridade do conteúdo oficial reservado. Linhas legadas com
// catalog_hash/phases_hash nulos são aceitas (compatibilidade histórica): elas
// foram gravadas antes do manifest existir. Se qualquer hash estiver presente,
// ele precisa bater com o bundle importado por esta função; falha fecha a porta.
function checkVersionHashes(versionRow) {
  const catalogHash = versionRow?.catalog_hash ?? null;
  const phasesHash = versionRow?.phases_hash ?? null;
  const partial = (catalogHash == null) !== (phasesHash == null);
  const missing = !versionRow?.legacy && (catalogHash == null || phasesHash == null || partial);
  const mismatch =
    partial ||
    (catalogHash != null && catalogHash !== CATALOG_SHA256) ||
    (phasesHash != null && phasesHash !== PHASES_SHA256);
  return {
    ok: !mismatch && !missing,
    missing,
    legacy: catalogHash == null && phasesHash == null,
    catalog_hash: catalogHash,
    phases_hash: phasesHash,
  };
}

const ALLOWED_FIELDS = new Set([
  'run_id',
  'game_version',
  'idempotency_key',
  'bench',
  'difficulty',
  'metrics',
]);
const MAX_PAYLOAD_BYTES = 262144;

type BenchShape = { devices: unknown[]; cables: unknown[] };

function validateBench(value: unknown): string | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return 'invalid_bench_object';
  }
  const bench = value as Partial<BenchShape>;
  if (!Array.isArray(bench.devices)) return 'invalid_bench_devices';
  if (!Array.isArray(bench.cables)) return 'invalid_bench_cables';
  if (bench.devices.length > 200) return 'too_many_devices';
  if (bench.cables.length > 600) return 'too_many_cables';

  const isShortString = (v: unknown, max: number) =>
    typeof v === 'string' && v.length >= 1 && v.length <= max;

  for (const device of bench.devices) {
    if (!device || typeof device !== 'object' || Array.isArray(device)) {
      return 'invalid_device';
    }
    const d = device as Record<string, unknown>;
    if (!isShortString(d.uid, 64) || !isShortString(d.type, 64)) {
      return 'invalid_device_fields';
    }
  }

  for (const cable of bench.cables) {
    if (!cable || typeof cable !== 'object' || Array.isArray(cable)) {
      return 'invalid_cable';
    }
    const c = cable as Record<string, unknown>;
    const from = c.from;
    const to = c.to;
    if (!from || typeof from !== 'object' || Array.isArray(from)) return 'invalid_cable_from';
    if (!to || typeof to !== 'object' || Array.isArray(to)) return 'invalid_cable_to';
    const f = from as Record<string, unknown>;
    const t = to as Record<string, unknown>;
    if (!isShortString(f.uid, 64) || !isShortString(f.port, 64)) {
      return 'invalid_cable_from_fields';
    }
    if (!isShortString(t.uid, 64) || !isShortString(t.port, 64)) {
      return 'invalid_cable_to_fields';
    }
    if (!isShortString(c.type, 32)) return 'invalid_cable_type';
  }

  return null;
}

function validateMetrics(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'object' || Array.isArray(value)) return 'invalid_metrics';
  const allowed = new Set(['mistakes', 'duration_ms', 'errors']);
  const metrics = value as Record<string, unknown>;
  if (Object.keys(metrics).some((key) => !allowed.has(key))) {
    return 'unexpected_metric_fields';
  }
  for (const key of allowed) {
    const metric = metrics[key];
    if (metric === undefined) continue;
    if (typeof metric !== 'number' || !Number.isFinite(metric) || metric < 0) {
      return `invalid_metric_${key}`;
    }
  }
  return null;
}

// Confere que o bundle gerado está íntegro e com os símbolos que a verificação usa.
// Não recalcula regras: só garante que o motor oficial foi embarcado.
function engineBundleReady(): boolean {
  return Boolean(
    CATALOG &&
      typeof CATALOG === 'object' &&
      Array.isArray(ALL_PHASES) &&
      ALL_PHASES.length > 0 &&
      REFERENCES &&
      typeof REFERENCES === 'object' &&
      typeof evaluate === 'function' &&
      typeof bill === 'function' &&
      typeof stars === 'function' &&
      typeof findProblem === 'function' &&
      typeof canConnect === 'function',
  );
}

const engineBundle = { version: BUNDLE_VERSION, sha256: BUNDLE_SHA256 };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS });
  }
  if (req.method !== 'POST') {
    return json({ error: 'method_not_allowed' }, 405);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return json({ error: 'missing_bearer_token' }, 401);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return json({ error: 'server_misconfigured' }, 500);
  }

  // 1. Autenticação validada no servidor.
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser();
  const user = userData?.user;
  if (userError || !user) {
    return json({ error: 'unauthorized' }, 401);
  }

  // 2. Payload estrito. Campos de resultado são rejeitados por não estarem na lista.
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await req.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return json({ error: 'invalid_json_object' }, 400);
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return json({ error: 'invalid_json' }, 400);
  }

  if (JSON.stringify(body).length > MAX_PAYLOAD_BYTES) {
    return json({ error: 'payload_too_large' }, 413);
  }
  if (Object.keys(body).some((key) => !ALLOWED_FIELDS.has(key))) {
    return json({ error: 'unexpected_fields' }, 400);
  }

  const runId = typeof body.run_id === 'string' ? body.run_id.trim() : '';
  const gameVersion = typeof body.game_version === 'string' ? body.game_version.trim() : '';
  const idempotencyKey =
    typeof body.idempotency_key === 'string' ? body.idempotency_key.trim() : '';
  const difficulty = typeof body.difficulty === 'string' ? body.difficulty : 'normal';

  if (!RUN_ID.test(runId)) return json({ error: 'invalid_run_id' }, 400);
  if (!VERSION_ID.test(gameVersion)) return json({ error: 'invalid_game_version' }, 400);
  if (!IDEMPOTENCY_KEY.test(idempotencyKey)) {
    return json({ error: 'invalid_idempotency_key' }, 400);
  }
  if (!DIFFICULTIES.has(difficulty)) {
    return json({ error: 'invalid_difficulty' }, 400);
  }

  const benchError = validateBench(body.bench);
  if (benchError) return json({ error: benchError }, 400);

  const metricsError = validateMetrics(body.metrics);
  if (metricsError) return json({ error: metricsError }, 400);

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 3. Propriedade: a partida precisa pertencer ao usuário autenticado.
  const { data: run, error: runError } = await admin
    .from('game_runs')
    .select('id, user_id, phase_id, game_version_id, mode, difficulty, status, started_at, expires_at, submitted_at, submit_key, result')
    .eq('id', runId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (runError) {
    return json({ error: 'run_lookup_failed' }, 500);
  }
  if (!run || run.user_id !== user.id) {
    return json({ error: 'run_not_found' }, 404);
  }

  // Somente campanha e a dificuldade reservada no inicio podem pontuar.
  if (run.mode !== 'campaign') {
    return json({ error: 'non_competitive_mode', mode: run.mode }, 403);
  }
  if (run.difficulty && run.difficulty !== difficulty) {
    return json({ error: 'difficulty_mismatch', reserved: run.difficulty }, 409);
  }

  // 4. Versão: a submissão precisa ser da mesma versão reservada no start-run.
  if (run.game_version_id !== gameVersion) {
    return json({ error: 'game_version_mismatch' }, 409);
  }

  // 4b. Hash do conteúdo: a versão reservada precisa apontar para o MESMO catálogo
  // e tabela de fases do bundle importado. Linhas legadas sem hash são aceitas.
  const { data: versionRow, error: versionRowError } = await admin
    .from('game_versions')
    .select('catalog_hash, phases_hash, is_active, legacy')
    .eq('id', run.game_version_id)
    .maybeSingle();

  if (versionRowError) {
    return json({ error: 'version_lookup_failed' }, 500);
  }
  if (!versionRow || versionRow.is_active !== true) {
    return json({ error: 'version_mismatch', reason: 'version_not_active' }, 409);
  }
  const hashes = checkVersionHashes(versionRow);
  if (!hashes.ok) {
    // Não ecoa hashes do banco: o erro é suficiente para o cliente atualizar.
    return json({ error: 'version_mismatch', reason: 'bundle_hash_mismatch' }, 409);
  }

  // 4c. Venue: nenhum equipamento fixo fora do venue oficial da fase reservada.
  const phase = ALL_PHASES.find((item) => item.id === run.phase_id);
  if (!phase) {
    return json({ error: 'phase_not_found', phase_id: run.phase_id }, 404);
  }
  const venueError = validateVenueEquipment(phase, body.bench);
  if (venueError) {
    return json(venueError, 400);
  }

  // 5. Idempotência: repetição devolve o estado já registrado sem duplicar recompensa.
  if (run.status === 'verified' || run.status === 'rejected') {
    const reward = run.status === 'verified'
      ? await applyRewards(admin, run.id)
      : { pending: true, rewards: null, reason: 'rejected' };
    return json(
      {
        run_id: run.id,
        status: run.status,
        verified: run.status === 'verified',
        result: run.result,
        rewards_pending: reward.pending,
        rewards: reward.rewards ?? null,
        rewards_reason: reward.reason ?? null,
        engine_bundle: engineBundle,
        idempotent: true,
      },
      200,
    );
  }
  if (run.status === 'submitted') {
    // Submissões gravadas antes de a verificação existir. Não há como reavaliar com
    // segurança sem o payload original e sem uma rotina de reprocessamento.
    if (run.submit_key && run.submit_key !== idempotencyKey) {
      return json({ error: 'already_submitted' }, 409);
    }
    return json(
      {
        run_id: run.id,
        status: 'submitted',
        verified: false,
        reason: 'legacy_submission_not_verified',
        rewards_pending: true,
        engine_bundle: engineBundle,
        idempotent: true,
      },
      202,
    );
  }

  // 6. Expiração verificada no relógio do servidor.
  if (run.status === 'expired' || Date.parse(run.expires_at) <= Date.now()) {
    await admin
      .from('game_runs')
      .update({ status: 'expired' })
      .eq('id', run.id)
      .eq('user_id', user.id)
      .eq('status', 'started');
    return json({ error: 'run_expired' }, 410);
  }

  if (run.status !== 'started') {
    return json({ error: 'run_not_submittable' }, 409);
  }

  // 7. Verificação real com o motor oficial embarcado.
  if (!engineBundleReady()) {
    return json({ error: 'engine_bundle_invalid' }, 500);
  }

  const verdict = verifySubmission(
    { ...run, metrics: body.metrics ?? {} },
    body.bench,
    difficulty,
  );
  const verified = verdict.verified === true;
  const result = {
    ...verdict.result,
    engine_bundle: engineBundle,
  };

  const submittedAt = new Date().toISOString();
  const { data: updated, error: updateError } = await admin
    .from('game_runs')
    .update({
      status: verified ? 'verified' : 'rejected',
      result,
      submitted_at: submittedAt,
      verified_at: verified ? submittedAt : null,
      submit_key: idempotencyKey,
      payload: {
        phase_id: run.phase_id,
        game_version: gameVersion,
        difficulty,
        metrics: body.metrics ?? {},
        bench: body.bench,
      },
    })
    .eq('id', run.id)
    .eq('user_id', user.id)
    .eq('status', 'started')
    .select('id, status, submitted_at')
    .maybeSingle();

  if (updateError) {
    if (updateError.code === '23505') {
      return json({ error: 'submission_key_conflict' }, 409);
    }
    return json({ error: 'run_update_failed' }, 500);
  }

  if (!updated) {
    // Outra requisição submeteu a mesma partida entre a leitura e a escrita.
    const { data: current } = await admin
      .from('game_runs')
      .select('id, status, result')
      .eq('id', run.id)
      .eq('user_id', user.id)
      .maybeSingle();
    if (current?.status === 'verified' || current?.status === 'rejected') {
      const reward = current.status === 'verified'
        ? await applyRewards(admin, current.id)
        : { pending: true, rewards: null, reason: 'rejected' };
      return json(
        {
          run_id: current.id,
          status: current.status,
          verified: current.status === 'verified',
          result: current.result,
          rewards_pending: reward.pending,
          rewards: reward.rewards ?? null,
          rewards_reason: reward.reason ?? null,
          engine_bundle: engineBundle,
          idempotent: true,
        },
        200,
      );
    }
    if (current?.status === 'submitted') {
      return json(
        {
          run_id: current.id,
          status: 'submitted',
          verified: false,
          reason: 'legacy_submission_not_verified',
          rewards_pending: true,
          engine_bundle: engineBundle,
          idempotent: true,
        },
        202,
      );
    }
    return json({ error: 'run_not_submittable' }, 409);
  }

  const reward = verified
    ? await applyRewards(admin, updated.id)
    : { pending: true, rewards: null, reason: 'rejected' };

  return json(
    {
      run_id: updated.id,
      status: updated.status,
      submitted_at: updated.submitted_at,
      verified,
      reason: verdict.reason ?? null,
      result,
      rewards_pending: reward.pending,
      rewards: reward.rewards ?? null,
      rewards_reason: reward.reason ?? null,
      engine_bundle: engineBundle,
      note: verified
        ? reward.pending
          ? 'Bancada verificada pelo motor oficial. As recompensas ficaram pendentes; a rotina idempotente pode ser repetida sem duplicar.'
          : 'Bancada verificada e recompensas aplicadas uma única vez no servidor.'
        : 'Bancada rejeitada pelo motor oficial. Nenhuma progressão foi gravada.',
      idempotent: false,
    },
    200,
  );
});
