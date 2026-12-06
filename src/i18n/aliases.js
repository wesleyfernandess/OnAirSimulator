// Aliases gerados da equivalência exata de traduções entre o contrato da main
// (PR #38) e o dicionário da homologação. Fonte: docs/auditoria/i18n-equivalencias.json.
// Não duplica textos: apenas redireciona chaves para a entrada canônica local.
export const MAIN_TO_LOCAL = Object.freeze({
  "eng.busy": "erro.ocupada",
  "app.brief": "ui.actions.briefing",
  "act.close": "ui.actions.close",
  "diff.label": "ui.actions.difficulty",
  "lang.label": "ui.language.label",
  "app.report": "ui.actions.report",
  "app.test.short": "ui.actions.test",
  "cat.title": "ui.nav.catalog",
  "eng.noBattery": "ui.status.missingBattery",
  "eng.noLens": "ui.status.missingLens",
  "eng.noPower": "ui.status.missingPower"
});
export function resolveKey(key) {
  return MAIN_TO_LOCAL[key] || key;
}
