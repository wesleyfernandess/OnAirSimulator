// Edge Function: submit-run
// Recebe a bancada de uma partida já criada por start-run. O cliente NÃO envia XP,
// dinheiro, estrelas, ranking nem resultado: esses campos são calculados/escritos
// exclusivamente pelo servidor.
//
// Runtime: Supabase Edge Functions (Deno).
// Deploy: supabase functions deploy submit-run
// Segredos esperados: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY.
//
// LIMITAÇÃO ATUAL E EXPLÍCITA: o bundle do motor oficial ainda não está embarcado
// nesta Edge Function. Por isso a submissão é aceita e marcada como "submitted",
// mas NÃO é verificada e NÃO grava XP/dinheiro/leaderboard. A resposta retorna
// verified:false com reason "engine_bundle_not_embedded". Quando o motor for
// embarcado, a verificação deve substituir o bloco `verifySubmission` abaixo e
// só então atualizar career_progress, phase_progress e leaderboard_entries.

import { createClient } from 'jsr:@supabase/supabase-js@2';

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

const RUN_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const VERSION_ID = /^v?[0-9]+\.[0-9]+\.[0-9]+(-[a-zA-Z0-9.]+)?$/;
const IDEMPOTENCY_KEY = /^[A-Za-z0-9._:-]{8,128}$/;
const DIFFICULTIES = new Set(['facil', 'normal', 'profissional']);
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

// Ponto único de verificação futura. Hoje não há motor oficial embarcado.
// Não escrever progressão aqui antes de uma verificação real da bancada.
function verifySubmission(): { verified: false; reason: string } {
  return { verified: false, reason: 'engine_bundle_not_embedded' };
}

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
    .select('id, user_id, phase_id, game_version_id, status, started_at, expires_at, submitted_at, submit_key, result')
    .eq('id', runId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (runError) {
    return json({ error: 'run_lookup_failed' }, 500);
  }
  if (!run || run.user_id !== user.id) {
    return json({ error: 'run_not_found' }, 404);
  }

  // 4. Versão: a submissão precisa ser da mesma versão reservada no start-run.
  if (run.game_version_id !== gameVersion) {
    return json({ error: 'game_version_mismatch' }, 409);
  }

  // 5. Idempotência: repetição devolve o estado já registrado.
  if (run.status === 'verified' || run.status === 'rejected') {
    return json(
      {
        run_id: run.id,
        status: run.status,
        verified: run.status === 'verified',
        result: run.result,
        idempotent: true,
      },
      200,
    );
  }
  if (run.status === 'submitted') {
    if (run.submit_key && run.submit_key !== idempotencyKey) {
      return json({ error: 'already_submitted' }, 409);
    }
    return json(
      {
        run_id: run.id,
        status: run.status,
        verified: false,
        reason: 'engine_bundle_not_embedded',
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

  // 7. Verificação real fica pendente até o bundle do motor ser embarcado.
  const verdict = verifySubmission();

  const submittedAt = new Date().toISOString();
  const { data: updated, error: updateError } = await admin
    .from('game_runs')
    .update({
      status: 'submitted',
      submitted_at: submittedAt,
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
    if (current?.status === 'submitted') {
      return json(
        {
          run_id: current.id,
          status: 'submitted',
          verified: false,
          reason: 'engine_bundle_not_embedded',
          idempotent: true,
        },
        202,
      );
    }
    return json({ error: 'run_not_submittable' }, 409);
  }

  return json(
    {
      run_id: updated.id,
      status: updated.status,
      submitted_at: updated.submitted_at,
      verified: verdict.verified,
      reason: verdict.reason,
      note: 'Submissão registrada. A verificação e a progressão oficial dependem do bundle do motor.',
    },
    202,
  );
});
