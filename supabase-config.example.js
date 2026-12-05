// Exemplo de configuração pública do Supabase.
//
// Copie para supabase-config.js e preencha, ou (preferível) rode:
//   node tools/online/configure-supabase.mjs --url https://SEU-PROJETO.supabase.co --anon-key SUA_CHAVE_PUBLICA
//
// A chave anon/publishable é pública: todo visitante pode lê-la. Quem protege os
// dados é a RLS do banco. NUNCA use aqui service_role, sb_secret_* ou um personal
// access token (sbp_*): essas credenciais dão acesso administrativo.
window.ONAIR_SUPABASE = {
  url: '',
  anonKey: ''
};
