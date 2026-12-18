'use strict';
/* =========================================================
   Evolui — fase 4: alimentação
   Base de alimentos (TACO/Unicamp; alguns itens USDA ou média
   de rótulos), refeições, metas de calorias e macros, fibras e
   checklist de micronutrientes.
   ========================================================= */

// [nome, kcal, proteína, carboidrato, gordura, fibra (por 100 g), porções [[nome, g]], fontes de nutrientes]
// fontes: ca cálcio · fe ferro · b12 · d vitamina D · k potássio · mg magnésio · c vitamina C
const ALIM_BASE = [
  // cereais, pães e tubérculos
  ['Arroz branco cozido', 128, 2.5, 28.1, 0.2, 1.6, [['colher de sopa', 25], ['escumadeira cheia', 90]], ''],
  ['Arroz integral cozido', 124, 2.6, 25.8, 1.0, 2.7, [['colher de sopa', 25], ['escumadeira cheia', 90]], 'mg'],
  ['Macarrão cozido', 158, 5.8, 30.9, 0.9, 1.8, [['pegador', 110], ['prato raso', 220]], ''],
  ['Pão francês', 300, 8.0, 58.6, 3.1, 2.3, [['unidade', 50]], ''],
  ['Pão de forma integral', 253, 9.4, 49.9, 3.7, 6.9, [['fatia', 25]], 'mg'],
  ['Tapioca (goma)', 240, 0.2, 59.0, 0.1, 0.5, [['tapioca média', 40]], ''],
  ['Cuscuz de milho cozido', 113, 2.2, 25.3, 0.7, 2.1, [['fatia/porção', 120]], ''],
  ['Aveia em flocos', 394, 13.9, 66.6, 8.5, 9.1, [['colher de sopa', 15]], 'mg fe'],
  ['Batata inglesa cozida', 52, 1.2, 11.9, 0.0, 1.3, [['unidade média', 130]], 'k'],
  ['Batata-doce cozida', 77, 0.6, 18.4, 0.1, 2.2, [['unidade média', 150]], 'k'],
  ['Mandioca cozida', 125, 0.6, 30.1, 0.3, 1.6, [['pedaço', 100]], 'k'],
  ['Milho verde (lata)', 98, 3.2, 17.1, 2.4, 4.6, [['colher de sopa', 25]], ''],
  ['Biscoito cream cracker', 432, 10.1, 68.7, 14.4, 2.5, [['unidade', 6]], ''],
  ['Pão de queijo', 363, 5.1, 34.2, 24.6, 0.6, [['unidade média', 25]], 'ca'],
  // feijões
  ['Feijão carioca cozido', 76, 4.8, 13.6, 0.5, 8.5, [['concha', 100]], 'fe k mg'],
  ['Feijão preto cozido', 77, 4.5, 14.0, 0.5, 8.4, [['concha', 100]], 'fe k mg'],
  ['Lentilha cozida', 93, 6.3, 16.3, 0.5, 7.9, [['concha', 100]], 'fe k mg'],
  ['Grão-de-bico cozido', 164, 8.9, 27.4, 2.6, 7.6, [['colher de sopa', 25]], 'fe mg'],
  // carnes, ovos e peixes
  ['Ovo cozido', 146, 13.3, 0.6, 9.5, 0, [['unidade', 50]], 'b12 d'],
  ['Ovo frito', 240, 15.6, 1.2, 18.6, 0, [['unidade', 50]], 'b12 d'],
  ['Ovo mexido', 182, 12.0, 1.5, 14.0, 0, [['2 ovos', 100]], 'b12 d'],
  ['Peito de frango grelhado', 159, 32.0, 0, 2.5, 0, [['filé médio', 120]], 'b12'],
  ['Frango desfiado (peito cozido)', 163, 31.5, 0, 3.2, 0, [['colher de sopa', 25]], 'b12'],
  ['Coxa de frango assada sem pele', 167, 26.9, 0, 5.8, 0, [['unidade', 80]], 'b12 fe'],
  ['Patinho grelhado', 219, 35.9, 0, 7.3, 0, [['bife médio', 100]], 'fe b12'],
  ['Carne moída refogada', 212, 26.7, 0, 10.9, 0, [['colher de sopa', 25]], 'fe b12'],
  ['Alcatra grelhada', 241, 31.9, 0, 11.6, 0, [['bife médio', 100]], 'fe b12'],
  ['Fígado bovino grelhado', 225, 29.9, 4.2, 9.0, 0, [['bife', 100]], 'fe b12'],
  ['Lombo de porco assado', 210, 35.7, 0, 6.4, 0, [['fatia', 80]], 'b12'],
  ['Tilápia grelhada', 128, 26.2, 0, 2.7, 0, [['filé', 120]], 'b12 d'],
  ['Salmão grelhado', 229, 23.9, 0, 14.0, 0, [['posta', 120]], 'b12 d'],
  ['Sardinha em lata (drenada)', 285, 15.9, 0, 24.0, 0, [['lata drenada', 84]], 'ca d b12'],
  ['Atum em lata em água (drenado)', 116, 25.5, 0, 0.8, 0, [['lata drenada', 120]], 'b12 d'],
  ['Peito de peru fatiado', 100, 18.0, 2.0, 2.0, 0, [['fatia', 15]], ''],
  ['Presunto magro', 94, 14.3, 2.1, 2.7, 0, [['fatia', 15]], ''],
  ['Whey protein', 400, 80.0, 8.0, 6.0, 0, [['dose (scoop)', 30]], 'ca'],
  ['Barra de proteína (média)', 380, 32.0, 33.0, 13.0, 5.0, [['barra', 50]], ''],
  // leite e derivados
  ['Leite integral', 61, 3.2, 4.8, 3.3, 0, [['copo (200 ml)', 200], ['xícara', 160]], 'ca b12'],
  ['Leite desnatado', 35, 3.4, 4.9, 0.1, 0, [['copo (200 ml)', 200], ['xícara', 160]], 'ca b12'],
  ['Iogurte natural integral', 51, 4.1, 1.9, 3.0, 0, [['pote', 170]], 'ca b12'],
  ['Iogurte natural desnatado', 41, 3.8, 5.8, 0.3, 0, [['pote', 170]], 'ca b12'],
  ['Iogurte proteico (média)', 62, 9.4, 5.6, 0.6, 0, [['pote', 160]], 'ca b12'],
  ['Queijo minas frescal', 264, 17.4, 3.2, 20.2, 0, [['fatia', 30]], 'ca'],
  ['Queijo muçarela', 330, 22.6, 3.0, 25.2, 0, [['fatia', 20]], 'ca'],
  ['Queijo cottage', 98, 11.1, 3.4, 4.3, 0, [['colher de sopa', 30]], 'ca'],
  ['Ricota', 140, 12.6, 3.8, 8.1, 0, [['fatia', 30]], 'ca'],
  ['Requeijão cremoso', 257, 9.6, 2.4, 23.4, 0, [['colher de sopa', 30]], 'ca'],
  // gorduras e oleaginosas
  ['Azeite de oliva', 884, 0, 0, 100, 0, [['colher de sopa', 13], ['fio (colher de chá)', 4]], ''],
  ['Manteiga', 726, 0.4, 0.1, 82.4, 0, [['colher de chá', 5]], ''],
  ['Castanha-do-pará', 643, 14.5, 15.1, 63.5, 7.9, [['unidade', 4]], 'mg'],
  ['Castanha de caju', 570, 18.5, 29.1, 46.3, 3.7, [['punhado', 20]], 'mg fe'],
  ['Amendoim torrado', 606, 22.5, 18.7, 54.0, 8.0, [['punhado', 30]], 'mg'],
  ['Pasta de amendoim', 588, 25.0, 20.0, 50.0, 6.0, [['colher de sopa', 15]], 'mg'],
  ['Abacate', 96, 1.2, 6.0, 8.4, 6.3, [['colher de sopa', 30], ['meia unidade', 150]], 'k mg'],
  ['Chia', 486, 16.5, 42.1, 30.7, 34.4, [['colher de sopa', 10]], 'ca mg fe'],
  ['Linhaça', 495, 14.1, 43.3, 32.3, 33.5, [['colher de sopa', 10]], 'mg'],
  // frutas
  ['Banana prata', 98, 1.3, 26.0, 0.1, 2.0, [['unidade', 70]], 'k mg'],
  ['Banana nanica', 92, 1.4, 23.8, 0.1, 1.9, [['unidade', 100]], 'k mg'],
  ['Maçã', 56, 0.3, 15.2, 0, 1.3, [['unidade', 130]], ''],
  ['Pera', 53, 0.6, 14.0, 0.1, 3.0, [['unidade', 130]], ''],
  ['Mamão papaia', 40, 0.5, 10.4, 0.1, 1.0, [['meia unidade', 150]], 'c k'],
  ['Laranja', 37, 1.0, 8.9, 0.1, 0.8, [['unidade', 140]], 'c'],
  ['Morango', 30, 0.9, 6.8, 0.3, 1.7, [['xícara', 150]], 'c'],
  ['Uva', 53, 0.7, 13.6, 0.2, 0.9, [['cacho pequeno', 100]], 'k'],
  ['Abacaxi', 48, 0.9, 12.3, 0.1, 1.0, [['fatia', 75]], 'c'],
  ['Melancia', 33, 0.9, 8.1, 0, 0.1, [['fatia', 200]], 'k'],
  ['Manga', 72, 0.4, 19.4, 0.2, 1.6, [['unidade pequena', 150]], 'c k'],
  ['Kiwi', 51, 1.3, 11.5, 0.6, 2.7, [['unidade', 75]], 'c k'],
  ['Ameixa seca', 240, 2.2, 63.9, 0.4, 7.1, [['unidade', 8]], 'k'],
  // verduras e legumes
  ['Alface', 11, 1.3, 1.7, 0.2, 1.8, [['prato de sobremesa', 40]], ''],
  ['Tomate', 15, 1.1, 3.1, 0.2, 1.2, [['unidade', 100]], 'c k'],
  ['Brócolis cozido', 25, 2.1, 4.4, 0.5, 3.4, [['xícara', 80]], 'ca c'],
  ['Couve refogada', 90, 1.7, 8.7, 6.6, 5.7, [['colher de sopa', 20]], 'ca fe mg c'],
  ['Espinafre refogado', 67, 2.7, 4.2, 5.4, 2.5, [['colher de sopa', 25]], 'fe mg ca'],
  ['Cenoura crua', 34, 1.3, 7.7, 0.2, 3.2, [['unidade média', 80]], 'k'],
  ['Abobrinha cozida', 15, 1.1, 3.0, 0.2, 1.6, [['colher de sopa', 25]], ''],
  ['Abóbora cabotiá cozida', 48, 1.4, 10.8, 0.7, 2.5, [['colher de sopa', 30]], 'k'],
  ['Beterraba cozida', 32, 1.3, 7.2, 0.1, 1.9, [['colher de sopa', 25]], 'k'],
  ['Pepino', 10, 0.9, 2.0, 0, 1.1, [['unidade', 100]], ''],
  ['Chuchu cozido', 19, 0.4, 4.8, 0, 1.0, [['colher de sopa', 25]], ''],
  // outros
  ['Café sem açúcar', 9, 0.7, 1.5, 0.1, 0, [['xícara (50 ml)', 50]], ''],
  ['Açúcar', 387, 0.3, 99.5, 0, 0, [['colher de chá', 5]], ''],
  ['Mel', 309, 0, 84.0, 0, 0, [['colher de sopa', 20]], ''],
  ['Suco de laranja natural', 33, 0.7, 7.6, 0.1, 0, [['copo (200 ml)', 200]], 'c k'],
  ['Refrigerante', 42, 0, 10.6, 0, 0, [['lata (350 ml)', 350], ['copo (200 ml)', 200]], ''],
  ['Chocolate ao leite', 540, 7.2, 59.6, 30.3, 2.2, [['barra pequena', 25]], ''],
  ['Batata frita', 267, 5.0, 35.6, 13.1, 3.5, [['porção pequena', 100]], ''],
  ['Coxinha de frango', 283, 9.6, 34.5, 11.8, 1.3, [['unidade', 80]], ''],
];
const ALIM = Object.fromEntries(ALIM_BASE.map(([nome, kcal, p, c, g, fi, por, tags]) =>
  [nome, { id: nome, nome, kcal, p, c, g, fi, por: [...por, ['gramas', 1]], tags: tags ? tags.split(' ') : [] }]));
// tabela TACO completa (taco.js) entra depois dos itens com porção caseira
const TAGS_GRUPO = { 4: 'b12 d', 5: 'b12 fe', 6: 'ca b12', 8: 'b12 d', 13: 'fe k mg', 14: 'mg' };
if (typeof TACO !== 'undefined') for (const [nome, kcal, p, c, g, fi, gr] of TACO) {
  if (!ALIM[nome]) ALIM[nome] = { id: nome, nome, kcal, p, c, g, fi, taco: true, por: [['100 g', 100], ['gramas', 1]], tags: TAGS_GRUPO[gr] ? TAGS_GRUPO[gr].split(' ') : [] };
}

const REFEICOES = [['cafe', '☕ Café da manhã'], ['almoco', '🍛 Almoço'], ['lanche', '🍎 Lanche'], ['jantar', '🍽️ Jantar'], ['ceia', '🌙 Ceia']];
const NUTRIENTES = {
  ca: ['Cálcio', 'leite, iogurte, queijo, sardinha, couve'],
  fe: ['Ferro', 'carne vermelha, fígado, feijão, lentilha, espinafre'],
  b12: ['B12', 'carnes, ovos, peixes, leite'],
  d: ['Vitamina D', 'sol de manhã, ovos, salmão, sardinha, atum'],
  k: ['Potássio', 'feijão, banana, batata, abacate, tomate'],
  mg: ['Magnésio', 'castanhas, aveia, feijão, folhas escuras'],
  c: ['Vitamina C', 'laranja, kiwi, morango, mamão, brócolis'],
};
const ATIVIDADE = [[1.2, 'Sedentário'], [1.375, 'Leve (1 a 3 treinos/semana)'], [1.55, 'Moderado (3 a 5 treinos/semana)'], [1.725, 'Intenso (6 ou mais)']];
const OBJETIVO = [['perder', 'Perder gordura', 0.8], ['perderRapido', 'Perder rápido', 0.7], ['manter', 'Manter', 1], ['ganhar', 'Ganhar massa', 1.1]];

const semAcento = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const alimPorId = id => ALIM[id] || (db.alimCustom || []).find(a => a.id === id);
const todosAlim = () => [...(db.alimCustom || []), ...Object.values(ALIM)];

// ---------- metas ----------
function metasDieta() {
  const p = db.perfil, kg = pesoAtual() || 80, alt = p.altura || 170, idade = p.idade || 30;
  const ultAv = typeof avalsOrd === 'function' ? avalsOrd().at(-1) : null;
  const mm = ultAv ? calcular(ultAv).mm : null;
  // Katch-McArdle se houver massa magra da avaliação; senão Mifflin-St Jeor
  const tmb = mm ? 370 + 21.6 * mm : 10 * kg + 6.25 * alt - 5 * idade + (p.sexo === 'F' ? -161 : 5);
  const get = tmb * (p.atividade || 1.375);
  const obj = OBJETIVO.find(o => o[0] === (p.objetivo || 'perder'));
  const piso = Math.max(p.sexo === 'F' ? 1200 : 1500, Math.round(tmb / 50) * 50);
  const fator = obj[0] === 'perderRapido' && freioRapido() ? 0.8 : obj[2]; // freio automático volta ao déficit normal
  const kcal = Math.max(piso, Math.round(get * fator / 50) * 50);
  const prot = metaProt(), gord = Math.round(kcal * 0.28 / 9);
  const carb = Math.max(80, Math.round((kcal - prot * 4 - gord * 9) / 4));
  return { tmb: Math.round(tmb), get: Math.round(get), kcal, piso, prot, gord, carb, fibra: p.sexo === 'F' ? 25 : 30, katch: !!mm };
}

// ---------- totais do dia ----------
function itensDia(d = hoje()) { const r = db.dias[d]?.ref || {}; return Object.values(r).flat(); }
function totaisDia(d = hoje()) {
  const t = { kcal: 0, p: 0, c: 0, g: 0, fi: 0, tags: new Set() };
  for (const i of itensDia(d)) { t.kcal += i.kcal; t.p += i.p; t.c += i.c; t.g += i.g; t.fi += i.fi; i.tags.forEach(x => t.tags.add(x)); }
  // atalhos de proteína da tela Hoje
  for (const i of db.dias[d]?.prot || []) t.p += i.g;
  return t;
}
function recentes() {
  const vistos = new Set(), out = [];
  for (const d of Object.keys(db.dias).sort().reverse()) {
    for (const i of itensDia(d)) if (!vistos.has(i.id) && alimPorId(i.id)) { vistos.add(i.id); out.push(alimPorId(i.id)); }
    if (out.length >= 10) break;
  }
  return out;
}

// ---------- estado da tela ----------
let refAberta = null, alimSel = null, buscaTxt = '';

function listaBusca(q) {
  const t = semAcento(q.trim());
  let lista;
  if (!t) { const r = recentes(); lista = r.length ? r : todosAlim().filter(a => a.p >= 15).slice(0, 10); }
  else lista = todosAlim().filter(a => t.split(/\s+/).every(w => semAcento(a.nome).includes(w))).slice(0, 25);
  if (!lista.length) return `<p class="suave">Nada encontrado. Cadastre o alimento lá embaixo (dá para usar os dados do rótulo).</p>`;
  return `${!t ? `<p class="suave">${recentes().length ? 'Usados recentemente' : 'Boas fontes de proteína'}</p>` : ''}
    <ul class="lista">${lista.map(a => `<li class="clic" data-acao="alSel" data-id="${esc(a.id)}">${esc(a.nome)}<span class="suave">${num(a.p)} g prot · ${Math.round(a.kcal)} kcal /100 g</span></li>`).join('')}</ul>`;
}

function painelPorcao() {
  const a = alimPorId(alimSel);
  return `<div class="porcao">
    <b>${esc(a.nome)}</b>
    <div class="chips" style="margin:8px 0">${a.por.map(([n, g], i) => `<button class="chip ${i === 0 ? 'on' : ''}" data-acao="alPor" data-i="${i}">${n}${g > 1 ? ` (${g} g)` : ''}</button>`).join('')}</div>
    <div class="linha">
      <label>Quantidade<input id="alQtd" type="number" inputmode="decimal" step="0.5" value="1"></label>
      <button class="btn fixo" data-acao="alAdd">Adicionar</button>
    </div>
    <p class="suave" id="alPrev"></p>
    <button class="btn fantasma" data-acao="alVoltar">← Voltar</button>
  </div>`;
}
let porSel = 0;
function previa() {
  const a = alimPorId(alimSel); if (!a || !$('#alPrev')) return;
  const g = (parseFloat($('#alQtd').value.replace(',', '.')) || 0) * a.por[porSel][1], f = g / 100;
  $('#alPrev').innerHTML = `${num(g, 0)} g → <b>${Math.round(a.kcal * f)} kcal</b> · ${num(a.p * f)} g prot · ${num(a.c * f)} g carb · ${num(a.g * f)} g gord · ${num(a.fi * f)} g fibra`;
}

// ---------- telas ----------
function anel(v, meta, cor, rotulo, un = 'g') {
  const pct = meta ? clamp(v / meta, 0, 1) : 0, r = 30, C = 2 * Math.PI * r;
  return `<div class="anel"><svg viewBox="0 0 76 76"><circle cx="38" cy="38" r="${r}" stroke="#20242d" stroke-width="8" fill="none"/>
    <circle cx="38" cy="38" r="${r}" stroke="${cor}" stroke-width="8" fill="none" stroke-linecap="round" stroke-dasharray="${C * pct} ${C}" transform="rotate(-90 38 38)"/></svg>
    <b>${num(v, 0)}</b><span>${rotulo}<br>${num(meta, 0)} ${un}</span></div>`;
}

function cardResumoDieta(ds = dSel()) {
  const m = metasDieta(), t = totaisDia(ds);
  return `<section class="card"><h2>🍽️ Calorias <small>meta ${m.kcal} kcal</small></h2>
    <div class="num">${Math.round(t.kcal)} <small>/ ${m.kcal} kcal</small></div>
    ${barra(t.kcal, m.kcal, t.kcal > m.kcal * 1.1 ? 'var(--laranja)' : 'var(--verde)')}
    <div class="aneis">
      ${anel(t.p, m.prot, 'var(--verde)', 'Proteína')}
      ${anel(t.c, m.carb, 'var(--azul)', 'Carbo')}
      ${anel(t.g, m.gord, 'var(--laranja)', 'Gordura')}
      ${anel(t.fi, m.fibra, 'var(--roxo)', 'Fibra')}
    </div></section>`;
}

function dicasDieta() {
  const m = metasDieta(), t = totaisDia(), h = new Date().getHours(), out = [];
  const falta = m.prot - t.p;
  if (falta > 15) {
    const ops = [['Atum em lata em água (drenado)', 0], ['Iogurte proteico (média)', 0], ['Whey protein', 0], ['Ovo cozido', 0], ['Peito de frango grelhado', 0], ['Queijo cottage', 0]]
      .map(([id]) => { const a = ALIM[id], [pn, g] = a.por[0]; return `${pn} de ${a.nome.toLowerCase()} (+${Math.round(a.p * g / 100)} g)`; });
    out.push(['info', `🍗 Faltam <b>${Math.round(falta)} g de proteína</b>. Ideias leves: ${ops.slice(0, 4).join('; ')}.`]);
  }
  if (h >= 19 && t.kcal > 0 && t.kcal < m.piso * 0.75) out.push(['aviso', `⚠️ Você comeu ${Math.round(t.kcal)} kcal hoje, bem abaixo do mínimo (~${m.piso}). Com o Mounjaro a fome some, mas comer pouco demais faz perder músculo. Tente um lanche com proteína.`]);
  if (h >= 18 && t.fi < m.fibra * 0.5) out.push(['info', '🥦 Pouca fibra hoje. Ajuda no intestino preso: feijão, aveia, chia, frutas com casca, verduras e ameixa seca, sempre com bastante água.']);
  return out.map(([c, m]) => `<div class="alerta ${c}">${m}</div>`).join('');
}

function telaComida() {
  const ds = dSel(), h = ehHoje(), d = dia(ds), t = totaisDia(ds), m = metasDieta(), p = db.perfil;
  d.ref ??= {};
  const ontem = db.dias[addDias(ds, -1)]?.ref || {};
  return `
  ${navDia()}
  ${cardResumoDieta(ds)}
  ${h ? dicasDieta() : ''}
  ${TELAS.coach ? `<section class="card"><h2>🤖 Contar o que comi</h2><p class="suave">Escreva do seu jeito ou mande foto do prato: o Coach separa os alimentos, calcula pela tabela TACO e você confirma.</p><button class="btn" data-ir="coach">Falar com o Coach</button></section>` : ''}

  ${REFEICOES.map(([k, nome]) => {
    const itens = d.ref[k] || [], kc = itens.reduce((s, i) => s + i.kcal, 0), pr = itens.reduce((s, i) => s + i.p, 0);
    const aberta = refAberta === k;
    return `<section class="card"><h2>${nome} <small>${itens.length ? `${Math.round(kc)} kcal · ${num(pr, 0)} g prot` : ''}</small></h2>
      ${itens.length ? `<ul class="lista">${itens.map((i, n) => `<li><span>${esc(i.nome)} <span class="suave">${esc(i.desc)}</span></span><span>${Math.round(i.kcal)} kcal <button data-acao="alDel" data-r="${k}" data-i="${n}" aria-label="remover">✕</button></span></li>`).join('')}</ul>` : ''}
      ${itens.length && typeof linhaHora === 'function' ? linhaHora(k, ds) : ''}
      ${aberta ? `<div class="busca">
          ${alimSel ? painelPorcao() : `<input id="buscaAlim" placeholder="🔎 Buscar alimento (ex.: frango, arroz)" value="${esc(buscaTxt)}" autocomplete="off">
          <div id="resBusca">${listaBusca(buscaTxt)}</div>
          <button class="btn fantasma" data-acao="alFechar">Fechar</button>`}
        </div>`
        : `<div class="chips" style="margin-top:8px"><button class="chip" data-acao="alAbrir" data-r="${k}">+ Adicionar</button>
          ${(ontem[k] || []).length && !itens.length ? `<button class="chip" data-acao="alCopiar" data-r="${k}">↺ Repetir ${h ? 'de ontem' : 'do dia anterior'}</button>` : ''}</div>`}
    </section>`;
  }).join('')}

  <section class="card"><h2>🧩 Nutrientes ${h ? 'de hoje' : 'do dia'}</h2>
    <div class="chips">${Object.entries(NUTRIENTES).map(([k, [n]]) => `<span class="chip ${t.tags.has(k) ? 'on' : ''}">${t.tags.has(k) ? '✅' : '⬜'} ${n}</span>`).join('')}</div>
    ${Object.entries(NUTRIENTES).filter(([k]) => !t.tags.has(k)).length ? `<details style="margin-top:8px"><summary>Onde encontrar o que falta</summary><ul>${Object.entries(NUTRIENTES).filter(([k]) => !t.tags.has(k)).map(([, [n, f]]) => `<li><b>${n}:</b> ${f}</li>`).join('')}</ul></details>` : `<p class="suave">Todos os grupos cobertos ${h ? 'hoje' : 'no dia'}. 👏</p>`}
    <p class="suave">Marca ✅ quando você comeu pelo menos uma boa fonte do nutriente. Não substitui exame de sangue: peça para o médico checar B12, ferro e vitamina D de tempos em tempos.</p>
  </section>

  <section class="card"><h2>🎯 Minhas metas</h2>
    <div class="grade2">
      <label>Objetivo<select data-campo="objetivo">${OBJETIVO.map(([v, n]) => `<option value="${v}" ${(p.objetivo || 'perder') === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label>Atividade<select data-campo="atividade">${ATIVIDADE.map(([v, n]) => `<option value="${v}" ${(p.atividade || 1.375) === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    </div>
    <div class="stats" style="margin-top:10px">
      <div><b>${m.tmb}</b><span>metabolismo basal</span></div>
      <div><b>${m.get}</b><span>gasto do dia</span></div>
      <div><b>${m.kcal}</b><span>meta kcal</span></div>
    </div>
    <p class="suave">Basal calculado por ${m.katch ? 'Katch-McArdle (usa sua massa magra da avaliação)' : 'Mifflin-St Jeor (peso, altura e idade)'}. Meta = ${m.prot} g proteína · ${m.carb} g carbo · ${m.gord} g gordura · ${m.fibra} g fibra. Mínimo recomendado: ~${m.piso} kcal.${!p.idade || !p.altura ? ' <b>Preencha idade e altura no ⚙️ Perfil para ficar mais preciso.</b>' : ''}</p>
  </section>

  <section class="card"><details><summary>➕ Cadastrar alimento (rótulo)</summary>
    <div class="grade2" style="margin-top:8px">
      <label style="grid-column:1/-1">Nome<input id="cNome" placeholder="ex.: Iogurte YoPRO morango"></label>
      <label>Porção (g ou ml)<input id="cPor" type="number" inputmode="decimal" placeholder="160"></label>
      <label>Calorias (kcal)<input id="cKcal" type="number" inputmode="decimal"></label>
      <label>Proteína (g)<input id="cP" type="number" inputmode="decimal"></label>
      <label>Carboidrato (g)<input id="cC" type="number" inputmode="decimal"></label>
      <label>Gordura total (g)<input id="cG" type="number" inputmode="decimal"></label>
      <label>Fibra (g)<input id="cFi" type="number" inputmode="decimal"></label>
    </div>
    <p class="suave">Preencha com os números da tabela do rótulo, <b>por porção</b>.</p>
    <button class="btn largo" data-acao="alCadastrar">Salvar alimento</button>
    ${(db.alimCustom || []).length ? `<ul class="lista">${db.alimCustom.map(a => `<li>${esc(a.nome)}<button data-acao="alDelCustom" data-id="${esc(a.id)}" aria-label="remover">✕</button></li>`).join('')}</ul>` : ''}
  </details></section>`;
}

TELAS.comida = ['Comida', telaComida];

// ---------- ações ----------
Object.assign(ACOES, {
  alAbrir: el => { refAberta = el.dataset.r; alimSel = null; buscaTxt = ''; render(); setTimeout(() => $('#buscaAlim')?.focus(), 50); },
  alFechar: () => { refAberta = null; alimSel = null; render(); },
  alSel: el => { alimSel = el.dataset.id; porSel = 0; render(); previa(); },
  alVoltar: () => { alimSel = null; render(); },
  alPor: el => { porSel = +el.dataset.i; document.querySelectorAll('[data-acao=alPor]').forEach(b => b.classList.toggle('on', b === el)); previa(); },
  alAdd: () => {
    const a = alimPorId(alimSel), qtd = parseFloat($('#alQtd').value.replace(',', '.'));
    if (!(qtd > 0)) return toast('Informe a quantidade');
    const [pn, pg] = a.por[porSel], g = qtd * pg, f = g / 100;
    const d = dia(dSel()); d.ref ??= {};
    (d.ref[refAberta] ??= []).push({
      id: a.id, nome: a.nome, g, desc: pg === 1 ? `${num(g, 0)} g` : qtd === 1 ? `1 ${pn}` : `${num(qtd)}× ${pn}`,
      kcal: a.kcal * f, p: a.p * f, c: a.c * f, g: a.g * f, fi: a.fi * f, tags: a.tags, ...(ehHoje() ? { ts: Date.now() } : {}),
    });
    alimSel = null; buscaTxt = ''; salvar(); render(); toast(`+${Math.round(a.kcal * f)} kcal · ${num(a.p * f)} g prot`);
  },
  alDel: el => { dia(dSel()).ref[el.dataset.r].splice(+el.dataset.i, 1); salvar(); render(); },
  alCopiar: el => {
    const k = el.dataset.r, src = db.dias[addDias(dSel(), -1)]?.ref?.[k] || [], d = dia(dSel());
    d.ref ??= {}; d.ref[k] = JSON.parse(JSON.stringify(src)); salvar(); render(); toast('Refeição repetida');
  },
  alCadastrar: () => {
    const v = id => parseFloat(($(id).value || '0').replace(',', '.')) || 0;
    const nome = $('#cNome').value.trim(), por = v('#cPor');
    if (!nome || !(por > 0)) return toast('Preencha nome e porção');
    const f = 100 / por;
    db.alimCustom ??= [];
    db.alimCustom.push({ id: `c:${Date.now()}`, nome, kcal: v('#cKcal') * f, p: v('#cP') * f, c: v('#cC') * f, g: v('#cG') * f, fi: v('#cFi') * f, por: [['porção', por], ['gramas', 1]], tags: [] });
    salvar(); render(); toast('Alimento salvo');
  },
  alDelCustom: el => { if (confirm('Remover este alimento?')) { db.alimCustom = db.alimCustom.filter(a => a.id !== el.dataset.id); salvar(); render(); } },
});

document.addEventListener('input', e => {
  if (e.target.id === 'buscaAlim') { buscaTxt = e.target.value; $('#resBusca').innerHTML = listaBusca(buscaTxt); }
  if (e.target.id === 'alQtd') previa();
});
