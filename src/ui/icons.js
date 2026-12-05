// Ícones genéricos (traço, 24×24). Um por "família" de equipamento.
const I = {
  camera:   '<rect x="2" y="7" width="13" height="10" rx="2"/><path d="M15 10.5l6-3v9l-6-3"/><circle cx="8.5" cy="12" r="2.5"/>',
  lens:     '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.5"/>',
  conv:     '<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 12h8m-3-3 3 3-3 3"/>',
  card:     '<rect x="2" y="6" width="18" height="10" rx="1"/><path d="M5 16v3m3-3v3m3-3v3m3-3v3M20 9h2v4h-2"/><rect x="6" y="9" width="5" height="4"/>',
  switcher: '<rect x="2" y="7" width="20" height="10" rx="2"/><rect x="5" y="10" width="2.5" height="2.5"/><rect x="9" y="10" width="2.5" height="2.5"/><rect x="13" y="10" width="2.5" height="2.5"/><path d="M18 9.5v5"/>',
  monitor:  '<rect x="2" y="4" width="20" height="13" rx="1.5"/><path d="M8 21h8m-4-4v4"/><path d="M2 10.5h20M12 4v13"/>',
  pc:       '<rect x="6" y="2" width="12" height="20" rx="1.5"/><path d="M9 6h6M9 9h6"/><circle cx="12" cy="17" r="1.5"/>',
  laptop:   '<rect x="4" y="5" width="16" height="11" rx="1"/><path d="M2 19h20l-2-3H4z"/>',
  mic:      '<rect x="9" y="2" width="6" height="10" rx="3"/><path d="M12 12v10m-3 0h6"/>',
  receiver: '<rect x="3" y="11" width="18" height="8" rx="1.5"/><path d="M7 11 5 3m12 8 2-8"/><circle cx="16" cy="15" r="1.3"/>',
  iface:    '<rect x="2" y="7" width="20" height="10" rx="2"/><circle cx="7" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="17" cy="12" r="2"/>',
  mixer:    '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M7 7v10m5-10v10m5-10v10"/><rect x="5.5" y="9" width="3" height="2"/><rect x="10.5" y="13" width="3" height="2"/><rect x="15.5" y="10" width="3" height="2"/>',
  battery:  '<rect x="3" y="8" width="16" height="8" rx="1.5"/><path d="M19 11h2v2h-2M6 12h4m-2-2v4"/>',
  router:   '<rect x="2" y="12" width="20" height="7" rx="1.5"/><path d="M6 12 4 5m14 7 2-7"/><circle cx="7" cy="15.5" r="1"/><circle cx="11" cy="15.5" r="1"/>',
  strip:    '<rect x="2" y="9" width="20" height="7" rx="1.5"/><path d="M6 11.5v2m2-2v2m4-2v2m2-2v2M22 12.5h0"/>',
  tripod:   '<rect x="8" y="2" width="8" height="5" rx="1"/><path d="M12 7v4m0 0-7 11m7-11 7 11m-7-11v11"/>',
  person:   '<circle cx="12" cy="7" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>',
  outlet:   '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M9.5 9v3m5-3v3"/><path d="M10 16h4"/>',
  globe:    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  lock:     '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/><path d="M12 15v2"/>',
  check:    '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  // Painel lateral: recolher (seta para o painel) e abrir (seta para fora). Espelhado via CSS no lado direito.
  panelClose: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/><path d="M16 9l-3 3 3 3"/>',
  panelOpen:  '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/><path d="M13 9l3 3-3 3"/>',
  // Mapa de fases: degraus subindo (progressão de nível).
  phases:   '<path d="M3 20h18"/><path d="M4 20v-4h5v4M9.5 20v-8h5v8M15 20V8h5v12"/><path d="M17.5 3.5v2"/>',
  // Carta de ajuda: carta com ponto de interrogação.
  helpCard: '<rect x="5" y="2.5" width="14" height="19" rx="2"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.6"/><path d="M12 16.8v.01"/>',
  // Reportar: balão de conversa com exclamação.
  report:   '<path d="M4 4.5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H10l-4.5 3.5V16.5H4a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1z"/><path d="M12 7.5v4.5"/><path d="M12 14.6v.01"/>',
  // Enciclopédia: livro aberto com marcador.
  book:     '<path d="M12 6.5C10 4.9 7.6 4.5 4 4.5v13c3.6 0 6 .4 8 2 2-1.6 4.4-2 8-2v-13c-3.6 0-6 .4-8 2z"/><path d="M12 6.5v13"/><path d="M18 4.5v6l-2-1.4-2 1.4v-6"/>',
  // Academia: capelo de formatura (modo treino).
  academy:  '<path d="M2.5 9 12 4.5 21.5 9 12 13.5z"/><path d="M6.5 11.2V16c0 1.7 2.5 3 5.5 3s5.5-1.3 5.5-3v-4.8"/><path d="M21.5 9v5"/>',
  // Sandbox: caixa de ferramentas aberta (modo livre).
  sandbox:  '<path d="M3 8.5 5 4h14l2 4.5"/><rect x="3" y="8.5" width="18" height="11" rx="2"/><path d="M9.5 8.5V6h5v2.5"/><path d="M3 13h18"/>',
  // Plantão SOS: sirene de emergência com ondas de alerta.
  sos:      '<path d="M4 18h16M5 21h14"/><path d="M7 18v-4a5 5 0 0 1 10 0v4"/><path d="M12 3v2M4.8 7.2l1.4 1.4M19.2 7.2l-1.4 1.4"/>',
  mail:     '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5 12 13l8.5-6.5"/>',
  // GitHub genérico: chave de código (sem logotipo de marca).
  code:     '<path d="M8.5 7 3.5 12l5 5M15.5 7l5 5-5 5M13.5 5l-3 14"/>',
  copy:     '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h2"/>',
  star:     '<path d="M12 2.8l2.8 5.7 6.3.9-4.55 4.45 1.07 6.27L12 17.2l-5.62 2.95 1.07-6.27L2.9 9.4l6.3-.9z"/>',
  // P2-006: chaves usadas pelo catálogo que não existiam no mapa e caíam no fallback (conv).
  // Caixa de som / subwoofer / monitor de palco (role pa-speaker).
  speaker:  '<rect x="5" y="3" width="14" height="17" rx="2"/><circle cx="12" cy="9" r="2.6"/><circle cx="12" cy="15.5" r="1.6"/>',
  // Retorno de fone / in-ear (role headphone).
  headphone: '<path d="M4 14v-3a8 8 0 0 1 16 0v3"/><rect x="2.5" y="13.5" width="4" height="6" rx="1.6"/><rect x="17.5" y="13.5" width="4" height="6" rx="1.6"/>',
  // Switcher/chaveador HDMI (distinto do conversor: seta de troca entrando na caixa).
  switch:   '<rect x="2" y="7" width="20" height="10" rx="2"/><path d="M5 12h6m0 0-2-2m2 2-2 2M15 12h4"/>'
};
// Mapa de ícones exposto para auditoria (tests/catalog-icons.test.mjs) e uso no app.
export const ICONS = I;
export const icon = (name, size = 22) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[name] || I.conv}</svg>`;

// Estrela de nota: preenchida (conquistada) ou só contorno (vazia). A cor vem do CSS (currentColor).
export const starIcon = (filled, size = 22) =>
  `<svg class="star${filled ? ' on' : ''}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true">${I.star}</svg>`;
