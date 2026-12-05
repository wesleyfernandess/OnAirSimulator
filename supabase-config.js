// Configuração pública do Supabase (GitHub Pages, site estático).
//
// Este arquivo é versionado com null de propósito: sem projeto externo, o jogo
// segue no modo visitante e nenhuma chamada de rede é feita.
//
// Para configurar, rode `node tools/online/configure-supabase.mjs` ou preencha
// window.ONAIR_SUPABASE com { url, anonKey } do projeto externo.
//
// A chave anon/publishable é pública por design: ela vai para o navegador de
// todo visitante e só permite o que a RLS autoriza. NUNCA coloque aqui a
// service_role nem uma chave sb_secret_*: elas ignoram a RLS.
//
// O workflow manual `.github/workflows/pages-supabase.yml` gera este arquivo no
// runner a partir de vars.SUPABASE_URL + secrets.SUPABASE_ANON_KEY. O conteúdo
// do repositório continua null.
window.ONAIR_SUPABASE = null;
