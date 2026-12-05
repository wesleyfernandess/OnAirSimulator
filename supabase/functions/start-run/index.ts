// Edge Function: start-run
// Cria uma partida oficial no servidor para uma fase/versão. O cliente NÃO escreve
// em game_runs: a inserção usa a service role e o usuário é identificado por auth.getUser().
//
// Runtime: Supabase Edge Functions (Deno).
// Deploy: supabase functions deploy start-run
// Segredos esperados: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY.
//
// O que este esqueleto NÃO faz: validar a bancada contra o motor oficial. O start-run
// só reserva a partida; a avaliação completa depende de embarcar o bundle do motor
// (ver submit-run e docs/online/schema.md).

import { createClient } from 'jsr:@supabase/supabase-js@2';
import { CATALOG_SHA256, PHASES_SHA256 } from '../_shared/index.js';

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

const PHASE_ID = /^[a-z0-9][a-z0-9-]{1,63}$/;
const VERSION_ID = /^v?[0-9]+\.[0-9]+\.[0-9]+(-[a-zA-Z0-9.]+)?$/;
const IDEMPOTENCY_KEY = /^[A-Za-z0-9._:-]{8,128}$/;
const MODES = new Set(['campaign', 'sandbox', 'academy', 'sos']);
const DIFFICULTIES = new Set(['facil', 'normal', 'profissional']);
const ALLOWED_FIELDS = new Set(['phase_id', 'game_version', 'mode', 'difficulty', 'idempotency_key']);

type RunRow = {
  id: string;
  phase_id: string;
  game_version_id: string;
  mode: string;
  status: string;
  started_at: string;
  expires_at: string;
  start_nonce: string;
};

function runPayload(run: RunRow, engineVersion: string, idempotent: boolean) {
  return {
    run_id: run.id,
    start_nonce: run.start_nonce,
    phase_id: run.phase_id,
    game_version: run.game_version_id,
    engine_version: engineVersion,
    mode: run.mode,
    status: run.status,
    started_at: run.started_at,
    expires_at: run.expires_at,
    idempotent,
  };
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

  // 1. Autenticação: valida o JWT no servidor, sem confiar em headers do cliente.
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser();
  const user = userData?.user;
  if (userError || !user) {
    return json({ error: 'unauthorized' }, 401);
  }

  // 2. Payload estrito: nada de campos extras (ex.: XP, dinheiro, resultado).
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

  if (Object.keys(body).some((key) => !ALLOWED_FIELDS.has(key))) {
    return json({ error: 'unexpected_fields' }, 400);
  }

  const phaseId = typeof body.phase_id === 'string' ? body.phase_id.trim() : '';
  const gameVersion = typeof body.game_version === 'string' ? body.game_version.trim() : '';
  const mode = typeof body.mode === 'string' ? body.mode : 'campaign';
  const difficulty = typeof body.difficulty === 'string' ? body.difficulty : 'normal';
  const idempotencyKey =
    typeof body.idempotency_key === 'string' ? body.idempotency_key.trim() : '';

  if (!PHASE_ID.test(phaseId)) return json({ error: 'invalid_phase_id' }, 400);
  if (!VERSION_ID.test(gameVersion)) return json({ error: 'invalid_game_version' }, 400);
  if (!MODES.has(mode)) return json({ error: 'invalid_mode' }, 400);
  if (!DIFFICULTIES.has(difficulty)) return json({ error: 'invalid_difficulty' }, 400);
  if (!IDEMPOTENCY_KEY.test(idempotencyKey)) {
    return json({ error: 'invalid_idempotency_key' }, 400);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 3. Versão: precisa existir e estar ativa no catálogo oficial.
  const { data: version, error: versionError } = await admin
    .from('game_versions')
    .select('id, engine_version, is_active, legacy, catalog_hash, phases_hash')
    .eq('id', gameVersion)
    .eq('is_active', true)
    .maybeSingle();

  if (versionError) {
    return json({ error: 'version_lookup_failed' }, 500);
  }
  if (!version) {
    return json({ error: 'unsupported_game_version' }, 409);
  }

  // Hash do conteúdo: se a versão registrar hashes, eles precisam bater com o
  // bundle oficial desta função. Linhas legadas com hashes nulos são aceitas;
  // a checagem definitiva também acontece no submit-run.
  // Versoes novas (legacy=false) exigem hashes completos e iguais ao bundle.
  // Somente linhas marcadas como legadas pela migration 0006 rodam sem hash.
  const partialHash = (version.catalog_hash == null) !== (version.phases_hash == null);
  if (!version.legacy && (partialHash || version.catalog_hash == null || version.phases_hash == null)) {
    return json({ error: 'version_mismatch', reason: 'missing_version_hashes' }, 409);
  }
  if (
    (version.catalog_hash != null && version.catalog_hash !== CATALOG_SHA256) ||
    (version.phases_hash != null && version.phases_hash !== PHASES_SHA256)
  ) {
    return json({ error: 'version_mismatch', reason: 'bundle_hash_mismatch' }, 409);
  }

  // 4. Idempotência: a mesma chave do mesmo usuário devolve a mesma partida.
  const { data: existing, error: existingError } = await admin
    .from('game_runs')
    .select('id, phase_id, game_version_id, mode, status, started_at, expires_at, start_nonce')
    .eq('user_id', user.id)
    .eq('idempotency_key', idempotencyKey)
    .maybeSingle();

  if (existingError) {
    return json({ error: 'idempotency_lookup_failed' }, 500);
  }

  if (existing) {
    if (
      existing.phase_id !== phaseId ||
      existing.game_version_id !== gameVersion ||
      existing.mode !== mode
    ) {
      return json({ error: 'idempotency_key_conflict' }, 409);
    }
    return json(
      runPayload(existing as RunRow, version.engine_version as string, true),
      200,
    );
  }

  // 5. Criação server-side. Timestamps vêm do servidor, não do cliente.
  const startedAt = new Date();
  const expiresAt = new Date(startedAt.getTime() + 2 * 60 * 60 * 1000);

  const { data: run, error: insertError } = await admin
    .from('game_runs')
    .insert({
      user_id: user.id,
      phase_id: phaseId,
      game_version_id: version.id,
      mode,
      difficulty,
      status: 'started',
      idempotency_key: idempotencyKey,
      started_at: startedAt.toISOString(),
      expires_at: expiresAt.toISOString(),
    })
    .select('id, phase_id, game_version_id, mode, status, started_at, expires_at, start_nonce')
    .single();

  if (insertError) {
    // Corrida entre duas requisições com a mesma chave: devolve a vencedora.
    if (insertError.code === '23505') {
      const { data: raced } = await admin
        .from('game_runs')
        .select('id, phase_id, game_version_id, mode, status, started_at, expires_at, start_nonce')
        .eq('user_id', user.id)
        .eq('idempotency_key', idempotencyKey)
        .maybeSingle();
      if (raced) {
        return json(
          runPayload(raced as RunRow, version.engine_version as string, true),
          200,
        );
      }
      return json({ error: 'idempotency_in_progress' }, 409);
    }
    return json({ error: 'run_create_failed' }, 500);
  }

  return json(
    runPayload(run as RunRow, version.engine_version as string, false),
    201,
  );
});
