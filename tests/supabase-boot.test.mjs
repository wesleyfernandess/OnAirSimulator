// Boot da configuração pública do Supabase. Sem rede e sem projeto real.
//
// Cobre: prioridade das fontes, meta tags, localStorage, URL inválida, http
// local, recusa de service_role/sb_secret_, modo visitante, ausência de vazamento
// da chave no retorno, integração com src/config/supabase.js e o --check da
// ferramenta configure-supabase.mjs (execFileSync, sem gravar).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readSupabaseBoot, applySupabaseBoot } from '../src/config/supabase-boot.js';
import { getSupabaseConfig, resetSupabaseConfig } from '../src/config/supabase.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const configureScript = join(root, 'tools', 'online', 'configure-supabase.mjs');
const configFile = join(root, 'supabase-config.js');

const URL_GLOBAL = 'https://global-project.supabase.co';
const URL_META = 'https://meta-project.supabase.co';
const URL_STORAGE = 'https://storage-project.supabase.co';
const PUBLIC_KEY = 'sb_publishable_test_only_123';

function makeWindow({ global = null, storage = {} } = {}) {
  const entries = new Map(Object.entries(storage));
  return {
    ONAIR_SUPABASE: global,
    localStorage: {
      getItem: (key) => (entries.has(key) ? entries.get(key) : null),
      setItem: (key, value) => entries.set(key, String(value)),
      removeItem: (key) => entries.delete(key)
    }
  };
}

function makeDoc(meta = {}) {
  return {
    querySelector(selector) {
      const match = /^meta\[name="([^"]+)"\]$/.exec(selector);
      if (!match) return null;
      const name = match[1];
      if (!(name in meta)) return null;
      return {
        getAttribute: (attribute) => (attribute === 'content' ? meta[name] : null),
        content: meta[name]
      };
    }
  };
}

function base64url(value) {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

function jwt(payload) {
  return `${base64url({ alg: 'HS256', typ: 'JWT' })}.${base64url(payload)}.fake-signature`;
}

function checkCli(env, args = ['--check']) {
  return execFileSync(process.execPath, [configureScript, ...args], {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, ...env }
  });
}

test('boot: configuração global válida aplica no serviço e devolve host sem chave', () => {
  resetSupabaseConfig();
  const win = makeWindow({ global: { url: URL_GLOBAL, anonKey: PUBLIC_KEY } });

  const result = applySupabaseBoot({ win, doc: makeDoc() });

  assert.deepEqual(result, {
    configured: true,
    source: 'global',
    urlHost: 'global-project.supabase.co'
  });
  assert.equal(getSupabaseConfig().url, URL_GLOBAL);
  assert.equal(getSupabaseConfig().anonKey, PUBLIC_KEY);
  assert.equal(JSON.stringify(result).includes(PUBLIC_KEY), false);
});

test('boot: meta tags configuram quando não há global', () => {
  resetSupabaseConfig();
  const doc = makeDoc({
    'onair-supabase-url': URL_META,
    'onair-supabase-anon-key': PUBLIC_KEY
  });

  const result = applySupabaseBoot({ win: makeWindow(), doc });

  assert.equal(result.configured, true);
  assert.equal(result.source, 'meta');
  assert.equal(getSupabaseConfig().url, URL_META);
});

test('boot: localStorage JSON é a última fonte (QA local)', () => {
  resetSupabaseConfig();
  const win = makeWindow({
    storage: {
      'onair-supabase-config': JSON.stringify({ url: URL_STORAGE, anonKey: PUBLIC_KEY })
    }
  });

  const result = applySupabaseBoot({ win, doc: makeDoc() });

  assert.equal(result.configured, true);
  assert.equal(result.source, 'localStorage');
  assert.equal(getSupabaseConfig().url, URL_STORAGE);
});

test('boot: prioridade global > meta > localStorage', () => {
  resetSupabaseConfig();
  const win = makeWindow({
    global: { url: URL_GLOBAL, anonKey: PUBLIC_KEY },
    storage: {
      'onair-supabase-config': JSON.stringify({ url: URL_STORAGE, anonKey: PUBLIC_KEY })
    }
  });
  const doc = makeDoc({
    'onair-supabase-url': URL_META,
    'onair-supabase-anon-key': PUBLIC_KEY
  });

  const globalResult = applySupabaseBoot({ win, doc });
  assert.equal(globalResult.source, 'global');
  assert.equal(getSupabaseConfig().url, URL_GLOBAL);

  resetSupabaseConfig();
  const metaWin = makeWindow({
    storage: {
      'onair-supabase-config': JSON.stringify({ url: URL_STORAGE, anonKey: PUBLIC_KEY })
    }
  });
  const metaResult = applySupabaseBoot({ win: metaWin, doc });
  assert.equal(metaResult.source, 'meta');
  assert.equal(getSupabaseConfig().url, URL_META);
});

test('boot: global vazio/parcial não bloqueia a meta tag', () => {
  resetSupabaseConfig();
  const win = makeWindow({ global: { url: URL_GLOBAL, anonKey: '' } });
  const doc = makeDoc({
    'onair-supabase-url': URL_META,
    'onair-supabase-anon-key': PUBLIC_KEY
  });

  const result = applySupabaseBoot({ win, doc });

  assert.equal(result.configured, true);
  assert.equal(result.source, 'meta');
  assert.equal(getSupabaseConfig().url, URL_META);
});

test('boot: URL inválida não configura, não lança e mantém visitante', () => {
  resetSupabaseConfig();
  const win = makeWindow({
    global: { url: 'https://exemplo.com', anonKey: PUBLIC_KEY }
  });

  // https em outro host é aceito; o inválido é o protocolo/esquema.
  const valid = applySupabaseBoot({ win, doc: makeDoc() });
  assert.equal(valid.configured, true);
  resetSupabaseConfig();

  const invalid = applySupabaseBoot({
    win: makeWindow({ global: { url: 'http://exemplo.com', anonKey: PUBLIC_KEY } }),
    doc: makeDoc()
  });
  assert.equal(invalid.configured, false);
  assert.equal(invalid.source, 'global');
  assert.match(invalid.error, /https|URL/i);
  assert.equal(getSupabaseConfig().url, '');

  const malformed = applySupabaseBoot({
    win: makeWindow({ global: { url: 'nao-e-url', anonKey: PUBLIC_KEY } }),
    doc: makeDoc()
  });
  assert.equal(malformed.configured, false);
  assert.match(malformed.error, /inválida/i);
});

test('boot: http local é aceito para desenvolvimento, inclusive com porta', () => {
  for (const url of ['http://localhost:54321', 'http://127.0.0.1:54321']) {
    resetSupabaseConfig();
    const result = applySupabaseBoot({
      win: makeWindow({ global: { url, anonKey: PUBLIC_KEY } }),
      doc: makeDoc()
    });
    assert.equal(result.configured, true);
    assert.equal(getSupabaseConfig().url, url);
  }
});

test('boot: JWT com claim service_role é recusado', () => {
  resetSupabaseConfig();
  const serviceKey = jwt({ role: 'service_role' });

  const result = applySupabaseBoot({
    win: makeWindow({ global: { url: URL_GLOBAL, anonKey: serviceKey } }),
    doc: makeDoc()
  });

  assert.equal(result.configured, false);
  assert.match(result.error, /administrativa|service_role/i);
  assert.equal(getSupabaseConfig().anonKey, '');
  assert.equal(JSON.stringify(result).includes(serviceKey), false);
});

test('boot: chave sb_secret_ é recusada', () => {
  resetSupabaseConfig();

  const result = applySupabaseBoot({
    win: makeWindow({
      global: { url: URL_GLOBAL, anonKey: 'sb_secret_teste_nao_use' }
    }),
    doc: makeDoc()
  });

  assert.equal(result.configured, false);
  assert.match(result.error, /administrativa|pública/i);
  assert.equal(getSupabaseConfig().url, '');
});

test('boot: sem nenhuma fonte fica em modo visitante', () => {
  resetSupabaseConfig();
  const boot = readSupabaseBoot({ win: makeWindow(), doc: makeDoc() });
  assert.deepEqual(boot, { url: '', anonKey: '', source: 'none' });

  const result = applySupabaseBoot({ win: makeWindow(), doc: makeDoc() });
  assert.equal(result.configured, false);
  assert.equal(result.source, 'none');
  assert.match(result.error, /não configurado|visitante/i);
  assert.equal(getSupabaseConfig().url, '');
});

test('boot: localStorage corrompido é ignorado sem lançar', () => {
  resetSupabaseConfig();
  const win = makeWindow({ storage: { 'onair-supabase-config': '{quebrado' } });

  const result = applySupabaseBoot({ win, doc: makeDoc() });

  assert.equal(result.configured, false);
  assert.equal(result.source, 'none');
});

test('boot: integração preserva os demais campos de src/config/supabase.js', () => {
  resetSupabaseConfig();
  const before = getSupabaseConfig();

  applySupabaseBoot({
    win: makeWindow({ global: { url: URL_GLOBAL, anonKey: PUBLIC_KEY } }),
    doc: makeDoc()
  });

  const after = getSupabaseConfig();
  assert.equal(after.url, URL_GLOBAL);
  assert.equal(after.sdkUrl, before.sdkUrl);
  assert.deepEqual(after.tables, before.tables);
  assert.equal(after.progressSlot, before.progressSlot);
});

test('configure --check: aceita env fake, não grava e não imprime a chave', () => {
  const before = readFileSync(configFile, 'utf8');
  const output = checkCli({
    SUPABASE_URL: URL_GLOBAL,
    SUPABASE_ANON_KEY: PUBLIC_KEY
  });

  assert.match(output, /OK/);
  assert.equal(output.includes(PUBLIC_KEY), false);
  assert.equal(readFileSync(configFile, 'utf8'), before);
});

test('configure --check: recusa service_role e não vaza a chave no erro', () => {
  const serviceKey = jwt({ role: 'service_role' });

  assert.throws(
    () => checkCli({ SUPABASE_URL: URL_GLOBAL, SUPABASE_ANON_KEY: serviceKey }),
    (error) => {
      assert.equal(error.status, 1);
      const stderr = String(error.stderr || '');
      assert.match(stderr, /ERRO|administrativa|service_role/i);
      assert.equal(stderr.includes(serviceKey), false);
      return true;
    }
  );
});

test('integração: index carrega a config antes do app e o app faz boot antes do sync', () => {
  const index = readFileSync(join(root, 'index.html'), 'utf8');
  const app = readFileSync(join(root, 'src', 'ui', 'app.js'), 'utf8');

  const configTag = index.indexOf('<script src="supabase-config.js"></script>');
  const appTag = index.indexOf('<script type="module" src="src/ui/app.js"></script>');
  assert.ok(configTag >= 0, 'index.html precisa carregar supabase-config.js');
  assert.ok(appTag >= 0, 'index.html precisa carregar src/ui/app.js');
  assert.ok(configTag < appTag, 'supabase-config.js precisa vir antes do módulo do app');

  const bootCall = app.indexOf('applySupabaseBoot();');
  const syncCall = app.indexOf('getSyncEngine()');
  assert.ok(bootCall >= 0, 'app.js precisa chamar applySupabaseBoot()');
  assert.ok(syncCall >= 0, 'app.js precisa criar o sync engine');
  assert.ok(bootCall < syncCall, 'o boot do Supabase precisa acontecer antes do sync engine');
});

test('configure --check: aceita argumentos --url/--anon-key e recusa http remoto', () => {
  const output = checkCli({}, ['--check', `--url=${URL_GLOBAL}`, `--anon-key=${PUBLIC_KEY}`]);
  assert.match(output, /OK/);

  assert.throws(
    () => checkCli({ SUPABASE_URL: 'http://exemplo.com', SUPABASE_ANON_KEY: PUBLIC_KEY }),
    (error) => {
      assert.equal(error.status, 1);
      assert.match(String(error.stderr || ''), /ERRO|https/i);
      return true;
    }
  );
});
