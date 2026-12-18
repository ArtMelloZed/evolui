'use strict';
/* =========================================================
   Evolui — Cardápio do dia
   2 opções de prato/lanche para cada horário, com porções
   calculadas pela meta (calorias e proteína), sintomas do
   Mounjaro, treino, dores e restrições. Ficha de confirmação:
   comi / comi metade / comi outra coisa / não comi. O que não
   foi comido é redistribuído nos próximos horários.
   ========================================================= */

// [alimento (nome da base), gramas base, 1 = porção fixa (não escala)]
const PRATOS = {
  cafe: [
    { n: 'Ovos mexidos com pão', i: [['Ovo mexido', 100], ['Pão francês', 50], ['Café sem açúcar', 50, 1]] },
    { n: 'Iogurte com aveia e banana', i: [['Iogurte proteico (média)', 160], ['Aveia em flocos', 20], ['Banana prata', 70]], t: 'leve frio' },
    { n: 'Tapioca de frango com queijo', i: [['Tapioca (goma)', 40], ['Frango desfiado (peito cozido)', 50], ['Queijo minas frescal', 30]] },
    { n: 'Pão integral, ovo e mamão', i: [['Pão de forma integral', 50], ['Ovo cozido', 100], ['Mamão papaia', 150]], t: 'fibra' },
    { n: 'Cuscuz com ovo', i: [['Cuscuz de milho cozido', 120], ['Ovo cozido', 100], ['Café sem açúcar', 50, 1]] },
    { n: 'Vitamina proteica', i: [['Leite desnatado', 200], ['Whey protein', 30], ['Banana nanica', 100], ['Aveia em flocos', 15]], t: 'leve frio' },
    { n: 'Pão com cottage e morango', i: [['Pão de forma integral', 50], ['Queijo cottage', 60], ['Morango', 150]], t: 'leve frio fibra' },
    { n: 'Pão com peito de peru e queijo', i: [['Pão francês', 50], ['Peito de peru fatiado', 30], ['Queijo minas frescal', 30], ['Café sem açúcar', 50, 1]] },
  ],
  almoco: [
    { n: 'Prato feito com frango', i: [['Arroz branco cozido', 100], ['Feijão carioca cozido', 100], ['Peito de frango grelhado', 120], ['Alface', 40, 1], ['Tomate', 60, 1], ['Azeite de oliva', 4, 1]], t: 'fibra' },
    { n: 'Integral com lentilha e patinho', i: [['Arroz integral cozido', 90], ['Lentilha cozida', 100], ['Patinho grelhado', 100], ['Brócolis cozido', 80, 1]], t: 'fibra' },
    { n: 'Batata-doce com tilápia', i: [['Batata-doce cozida', 150], ['Tilápia grelhada', 130], ['Abobrinha cozida', 75, 1], ['Alface', 40, 1], ['Azeite de oliva', 4, 1]], t: 'leve' },
    { n: 'Macarrão à bolonhesa', i: [['Macarrão cozido', 140], ['Carne moída refogada', 100], ['Tomate', 60, 1], ['Alface', 40, 1]] },
    { n: 'Arroz, feijão preto, ovo e couve', i: [['Arroz branco cozido', 100], ['Feijão preto cozido', 100], ['Ovo cozido', 100], ['Couve refogada', 40, 1]], t: 'fibra' },
    { n: 'Mandioca com lombo e beterraba', i: [['Mandioca cozida', 120], ['Lombo de porco assado', 110], ['Beterraba cozida', 50, 1], ['Alface', 40, 1]] },
    { n: 'Batata com salmão e brócolis', i: [['Batata inglesa cozida', 160], ['Salmão grelhado', 110], ['Brócolis cozido', 80, 1]] },
    { n: 'Arroz com atum e salada', i: [['Arroz branco cozido', 110], ['Atum em lata em água (drenado)', 120], ['Pepino', 80, 1], ['Tomate', 60, 1], ['Azeite de oliva', 4, 1]], t: 'leve' },
    { n: 'Frango, purê de abóbora e feijão', i: [['Frango desfiado (peito cozido)', 120], ['Abóbora cabotiá cozida', 120], ['Feijão carioca cozido', 80], ['Chuchu cozido', 50, 1]], t: 'leve fibra' },
  ],
  lanche: [
    { n: 'Iogurte com morango e chia', i: [['Iogurte natural desnatado', 170], ['Morango', 100], ['Chia', 10]], t: 'leve frio fibra' },
    { n: 'Sanduíche de peito de peru', i: [['Pão de forma integral', 50], ['Peito de peru fatiado', 45], ['Queijo minas frescal', 30]], t: 'fibra' },
    { n: 'Whey com banana', i: [['Whey protein', 30], ['Leite desnatado', 200], ['Banana prata', 70]], t: 'leve frio' },
    { n: 'Ovos cozidos e pera', i: [['Ovo cozido', 100], ['Pera', 130]], t: 'fibra' },
    { n: 'Cottage com bolacha', i: [['Queijo cottage', 90], ['Biscoito cream cracker', 24]], t: 'leve' },
    { n: 'Iogurte proteico e castanhas', i: [['Iogurte proteico (média)', 160], ['Castanha-do-pará', 8]], t: 'leve frio' },
    { n: 'Barra de proteína e fruta', i: [['Barra de proteína (média)', 50], ['Maçã', 130]] },
    { n: 'Tapioca com frango', i: [['Tapioca (goma)', 30], ['Frango desfiado (peito cozido)', 50]] },
  ],
  ceia: [
    { n: 'Iogurte proteico', i: [['Iogurte proteico (média)', 160]], t: 'leve frio' },
    { n: 'Cottage com kiwi', i: [['Queijo cottage', 90], ['Kiwi', 75]], t: 'leve frio' },
    { n: 'Leite com aveia', i: [['Leite desnatado', 200], ['Aveia em flocos', 15]], t: 'leve' },
    { n: 'Ovo cozido com tomate', i: [['Ovo cozido', 100], ['Tomate', 60]], t: 'leve' },
  ],
};
// jantar: os pratos do almoço + opções mais leves
PRATOS.jantar = [
  ...PRATOS.almoco,
  { n: 'Omelete com salada', i: [['Ovo mexido', 150], ['Pão de forma integral', 25], ['Tomate', 80, 1], ['Alface', 40, 1]], t: 'leve' },
  { n: 'Sopa de frango com legumes', i: [['Frango desfiado (peito cozido)', 100], ['Batata inglesa cozida', 100], ['Cenoura crua', 60, 1], ['Abobrinha cozida', 60, 1], ['Chuchu cozido', 60, 1]], t: 'leve quente' },
  { n: 'Crepioca de frango', i: [['Tapioca (goma)', 30], ['Ovo mexido', 100], ['Frango desfiado (peito cozido)', 75], ['Tomate', 60, 1]], t: 'leve' },
];
for (const [k, lista] of Object.entries(PRATOS)) lista.forEach((p, i) => { p.id = `${k}${i}`; p.tags = (p.t || '').split(' ').filter(Boolean); });

const PESOS_REF = { cafe: 0.25, almoco: 0.32, lanche: 0.13, jantar: 0.25, ceia: 0.05 };
const HORARIOS_PADRAO = { cafe: '07:30', almoco: '12:30', lanche: '16:00', jantar: '19:30', ceia: '22:00' };
const RESTRICOES = [
  ['lactose', '🥛 Leite/lactose', /leite|iogurte|queijo|requeij|ricota|whey|cottage|manteiga/],
  ['gluten', '🌾 Glúten', /^pao|macarrao|biscoito|aveia|barra de proteina/],
  ['peixe', '🐟 Peixe', /tilapia|salmao|sardinha|atum/],
  ['porco', '🐖 Porco', /lombo|presunto|porco/],
  ['ovo', '🥚 Ovo', /^ovo/],
  ['carne', '🥩 Carne (vegetariano)', /patinho|alcatra|carne|figado|lombo|frango|peru|presunto|coxa|tilapia|salmao|sardinha|atum/],
];
const ACIDOS = /tomate|laranja|cafe|abacaxi|morango|kiwi/;

// ---------- ajustes do perfil ----------
const refsAtivas = () => REFEICOES.map(([k]) => k).filter(k => k !== 'ceia' || db.perfil.comCeia);
const horario = k => db.perfil.horarios?.[k] || HORARIOS_PADRAO[k];
const nomeRef = k => (REFEICOES.find(r => r[0] === k)?.[1] || k);
const nomeRefCurto = k => nomeRef(k).replace(/^\S+\s/, '');
const minutos = hm => { const [h, m] = hm.split(':').map(Number); return h * 60 + m; };

// ---------- prato → itens com porção ----------
const FRACAO = { 0.5: '½', 1.5: '1½', 2.5: '2½', 3.5: '3½' };
// plural só da primeira palavra: colher → colheres, fatia → fatias
const plural = pn => pn.replace(/^(\S+)/, w => /[rz]$/.test(w) ? w + 'es' : /l$/.test(w) ? w.slice(0, -1) + 'is' : /[aeiouéó]$/.test(w) ? w + 's' : w);
const fmtQ = q => FRACAO[q] || num(q, 1);
function porcaoItem(nome, g) {
  const a = ALIM[nome];
  const [pn, pg] = a.por[0];
  if (pn === 'gramas' || pg <= 1) return { g: Math.round(g / 5) * 5, txt: `${Math.round(g / 5) * 5} g` };
  const mlt = pn.match(/^(\d+)\s+(.+)/); // ex.: "2 ovos"
  if (mlt) { const n = Math.max(1, Math.round(g / pg * +mlt[1])); return { g: n * pg / +mlt[1], txt: `${n} ${n === 1 ? mlt[2].replace(/s$/, '') : mlt[2]}` }; }
  const q = Math.max(0.5, Math.round(g / pg * 2) / 2);
  if (q > 4 && /colher/.test(pn)) return { g: Math.round(g / 5) * 5, txt: `${Math.round(g / 5) * 5} g` };
  return { g: q * pg, txt: `${fmtQ(q)} ${q > 1 ? plural(pn) : pn}` };
}
function montarPrato(p, fator) {
  const itens = p.i.map(([nome, g, fixo]) => {
    const a = ALIM[nome], por = porcaoItem(nome, fixo ? g : g * fator), f = por.g / 100;
    return { id: a.id, nome: a.nome, gr: por.g, porcao: por.txt, kcal: a.kcal * f, p: a.p * f, c: a.c * f, g: a.g * f, fi: a.fi * f, tags: a.tags };
  });
  const tot = itens.reduce((s, i) => ({ kcal: s.kcal + i.kcal, p: s.p + i.p, c: s.c + i.c, g: s.g + i.g, fi: s.fi + i.fi }), { kcal: 0, p: 0, c: 0, g: 0, fi: 0 });
  return { ...p, itens, tot };
}
const pratoBase = p => montarPrato(p, 1).tot;

// ---------- contexto do dia (sintomas, Mounjaro, treino, dores) ----------
function enjooMedioNoDia(off) {
  const ds = dosesOrd(), v = [];
  for (const [data, reg] of Object.entries(db.dias)) {
    if (reg.sint?.enjoo == null) continue;
    const dose = [...ds].reverse().find(x => x.data <= data);
    if (dose && diffDias(dose.data, data) === off) v.push(reg.sint.enjoo);
  }
  return v.length >= 2 ? v.reduce((a, b) => a + b, 0) / v.length : 0;
}
function ctxCardapio(ds = dSel()) {
  const x = db.dias[ds] || {}, s = x.sint || {}, u = [...dosesOrd()].reverse().find(d => d.data <= ds);
  const off = u ? diffDias(u.data, ds) : null;
  const c = {
    enjoo: (s.enjoo || 0) >= 3 || (s.vomito || 0) >= 2,
    enjooPrevisto: false,
    intestino: (s.intestino || 0) >= 2,
    diarreia: (s.diarreia || 0) >= 2,
    azia: (s.azia || 0) >= 2,
    fome: (s.fome || 0) >= 3,
    treinou: db.treinos.some(t => t.data === ds),
    dor: (x.dor?.n || 0) >= 2,
    evitar: db.perfil.evitar || [],
    obj: db.perfil.objetivo || 'perder',
    off,
  };
  if (!c.enjoo && off != null && off <= 2 && enjooMedioNoDia(off) >= 2) c.enjooPrevisto = true;
  c.leve = c.enjoo || c.enjooPrevisto || c.diarreia;
  return c;
}
function motivosCardapio(c) {
  const m = [];
  if (c.enjoo) m.push('🤢 Você marcou enjoo/vômito: opções <b>leves e frias</b>, porções menores. Coma devagar e pare quando sentir satisfação.');
  else if (c.enjooPrevisto) m.push(`💉 Dia ${c.off} depois da aplicação: no seu histórico o enjoo costuma aparecer agora, então priorizei opções leves.`);
  if (c.diarreia) m.push('🚽 Diarreia: menos fibra e gordura, mais líquido.');
  if (c.intestino) m.push('🥦 Intestino preso: opções com <b>mais fibra</b> (beba bastante água junto).');
  if (c.azia) m.push('🔥 Azia: evitei gordura e alimentos ácidos.');
  if (c.fome) m.push('🍽️ Muita fome: pratos com mais proteína e fibra, que seguram mais.');
  if (c.treinou) m.push('🏋️ Treinou hoje: carboidrato + proteína para recuperar.');
  if (c.dor) m.push('💪 Dor muscular: um pouco mais de proteína para a recuperação.');
  if (c.evitar.length) m.push(`🚫 Sem: ${c.evitar.map(k => RESTRICOES.find(r => r[0] === k)?.[1].replace(/^\S+\s/, '')).join(', ')}.`);
  m.push(`🎯 Porções calculadas pela sua meta de ${metasDieta().kcal} kcal e ${metasDieta().prot} g de proteína (${OBJETIVO.find(o => o[0] === c.obj)[1].toLowerCase()}).`);
  return m;
}

const hashTxt = s => { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h); };
function pontuar(p, k, c, ds) {
  const t = pratoBase(p), gPct = t.g * 9 / t.kcal, nomes = p.i.map(([n]) => semAcento(n)).join(' ');
  let s = t.p * 4 / t.kcal * 10; // densidade de proteína (prioridade com Mounjaro)
  if (c.leve) s += (p.tags.includes('leve') ? 3 : 0) - (gPct > 0.35 ? 3 : 0) + (p.tags.includes('frio') ? 1 : 0);
  if (c.intestino) s += t.fi / 3 + (p.tags.includes('fibra') ? 1 : 0);
  if (c.diarreia) s -= (t.fi > 6 ? 3 : 0) + (gPct > 0.3 ? 2 : 0);
  if (c.azia) s -= (ACIDOS.test(nomes) ? 2 : 0) + (gPct > 0.35 ? 2 : 0);
  if (c.treinou && k !== 'ceia' && t.c >= 25 && t.p >= 20) s += 1.5;
  if (c.fome) s += t.fi / 4;
  if (c.dor) s += t.p * 4 / t.kcal * 4;
  // evita repetir o que comeu nos últimos 3 dias
  for (let i = 1; i <= 3; i++) if (db.dias[addDias(ds, -i)]?.card?.[k]?.pid === p.id) s -= 2;
  return s + (hashTxt(ds + p.id) % 100) / 60; // variedade de um dia para o outro
}
function permitido(p, evitar) {
  return !evitar.some(r => { const re = RESTRICOES.find(x => x[0] === r)?.[2]; return re && p.i.some(([n]) => re.test(semAcento(n))); });
}
function opcoesRef(k, ds, c) {
  const lista = PRATOS[k].filter(p => permitido(p, c.evitar)).sort((a, b) => pontuar(b, k, c, ds) - pontuar(a, k, c, ds));
  if (!lista.length) return [];
  const troca = db.dias[ds]?.troca?.[k] || 0, n = Math.min(2, lista.length), ini = (troca * 2) % lista.length;
  return Array.from({ length: n }, (_, i) => lista[(ini + i) % lista.length]);
}

// ---------- metas por refeição (redistribui o que não foi comido) ----------
function refFeita(k, ds) { const d = db.dias[ds] || {}; return !!d.card?.[k] || (d.ref?.[k] || []).length > 0; }
function alvosRefeicoes(ds = dSel()) {
  const m = metasDieta(), t = totaisDia(ds), ativas = refsAtivas(), c = ctxCardapio(ds);
  const wTot = ativas.reduce((s, k) => s + PESOS_REF[k], 0);
  const pend = ativas.filter(k => !refFeita(k, ds)), wPend = pend.reduce((s, k) => s + PESOS_REF[k], 0);
  const restK = m.kcal - t.kcal, restP = m.prot - t.p;
  const out = {}; let somaK = 0, somaP = 0;
  for (const k of ativas) {
    const base = m.kcal * PESOS_REF[k] / wTot, baseP = m.prot * PESOS_REF[k] / wTot;
    if (!pend.includes(k)) { out[k] = { base, baseP, feita: true }; continue; }
    const teto = c.leve ? 1 : 1.5; // com enjoo não aumenta o prato: o que falta vira lanche de proteína
    const alvo = clamp(restK > 0 ? restK * PESOS_REF[k] / wPend : 0, base * 0.6, base * teto);
    const alvoP = clamp(restP > 0 ? restP * PESOS_REF[k] / wPend : 0, baseP * 0.6, baseP * teto);
    out[k] = { base, baseP, alvo, alvoP, feita: false };
    somaK += alvo; somaP += alvoP;
  }
  const pulou = ativas.filter(k => db.dias[ds]?.card?.[k]?.s === 'pulei');
  return { m, refs: out, pend, pulou, sobraK: pend.length ? restK - somaK : restK, sobraP: pend.length ? restP - somaP : restP };
}
function opcoesComPorcao(k, ds, alvo, c) {
  return opcoesRef(k, ds, c).map(p => {
    const b = pratoBase(p), f = clamp(alvo.alvo / b.kcal, c.leve ? 0.5 : 0.6, c.leve ? 1.3 : 1.6);
    return montarPrato(p, f);
  });
}

// ---------- horário em que comeu ----------
const hm = min => `${z(Math.floor(((min % 1440) + 1440) % 1440 / 60))}:${z(((min % 60) + 60) % 60)}`;
const minAgora = () => { const a = new Date(); return a.getHours() * 60 + a.getMinutes(); };
// ao confirmar: se for agora (ou perto do horário), usa a hora atual; se confirmou bem depois, fica o horário previsto como aproximado
function horaAoConfirmar(k, ds) {
  if (ds !== hoje()) return { hora: horario(k), aprox: true };
  const m = minAgora(), prev = minutos(horario(k));
  return m - prev > 120 ? { hora: horario(k), aprox: true } : { hora: hm(m), aprox: false };
}
// quando comeu a refeição k no dia ds → {hora, min, aprox} ou null (não comeu)
function horaRefeicao(k, ds) {
  const d = db.dias[ds] || {}, st = d.card?.[k], itens = d.ref?.[k] || [];
  if (!itens.length && (!st || st.s === 'pulei')) return null;
  if (!itens.length && st?.s === 'outro' && !st.hora) return null;
  if (st?.hora) return { hora: st.hora, min: minutos(st.hora), aprox: !!st.aprox };
  const ts = itens.map(i => i.ts).filter(t => t && iso(new Date(t)) === ds);
  if (ts.length) { const a = new Date(Math.min(...ts)), m = a.getHours() * 60 + a.getMinutes(); return { hora: hm(m), min: m, aprox: false }; }
  return { hora: horario(k), min: minutos(horario(k)), aprox: true };
}
const refeicoesComHora = ds => REFEICOES.map(([k]) => ({ k, ...horaRefeicao(k, ds) })).filter(r => r.hora).sort((a, b) => a.min - b.min);

function linhaHora(k, ds) {
  const h = horaRefeicao(k, ds);
  if (!h) return '';
  return `<div class="linhahora">🕐 Comi às <input type="time" data-horaref="${k}" value="${h.hora}" aria-label="hora que comeu">
    ${h.aprox ? '<span class="selo">≈ aproximado</span>' : ''}
    <button class="chip" data-acao="cdNaoLembro" data-k="${k}">Não lembro a hora</button></div>`;
}

// ---------- jejum ----------
// horas desde a última refeição (hoje ou ontem à noite)
function jejumAgora() {
  const m = minAgora(), hj = refeicoesComHora(hoje()).filter(r => r.min <= m);
  if (hj.length) { const u = hj.at(-1); return { horas: (m - u.min) / 60, desde: 'hoje', hora: u.hora, k: u.k }; }
  const on = refeicoesComHora(addDias(hoje(), -1));
  if (!on.length) return null;
  const u = on.at(-1);
  return { horas: (m + 1440 - u.min) / 60, desde: 'ontem', hora: u.hora, k: u.k };
}
// maiores intervalos do dia ds (para o relatório)
function analisarJejum(ds) {
  const lista = refeicoesComHora(ds), ontem = refeicoesComHora(addDias(ds, -1));
  let maior = null;
  for (let i = 1; i < lista.length; i++) {
    const h = (lista[i].min - lista[i - 1].min) / 60;
    if (!maior || h > maior.horas) maior = { horas: h, de: lista[i - 1], ate: lista[i] };
  }
  const noturno = lista.length && ontem.length ? (lista[0].min + 1440 - ontem.at(-1).min) / 60 : null;
  return { lista, maior, noturno, primeira: lista[0] || null, ultima: lista.at(-1) || null, aprox: lista.filter(r => r.aprox).length };
}
function alertaJejum() {
  const j = jejumAgora(), h = new Date().getHours();
  if (!j || h < 8 || h >= 22) return null;
  const pend = REFEICOES.map(([k]) => k).filter(k => !refFeita(k, hoje()) && minutos(horario(k)) <= minAgora());
  if (j.desde === 'hoje' && j.horas >= 5)
    return [j.horas >= 7 ? 'aviso' : 'info', `⏳ Você está há <b>${num(Math.floor(j.horas))} h sem comer</b> (última refeição às ${j.hora}). Com o Mounjaro a fome some, mas ficar muito tempo em jejum aumenta a perda de músculo, a tontura e o enjoo quando volta a comer. Faça um lanche pequeno com proteína.${pend.length ? ` <a href="#" data-ir="cardapio">Se já comeu, confirme no Cardápio →</a>` : ''}`];
  if (j.desde === 'ontem' && j.horas >= 14)
    return ['aviso', `⏳ <b>${num(Math.floor(j.horas))} h sem comer</b> desde ontem às ${j.hora}. Quebre o jejum com algo leve e com proteína (iogurte, ovo, whey).${pend.length ? ` <a href="#" data-ir="cardapio">Se já comeu, confirme no Cardápio →</a>` : ''}`];
  return null;
}

// ---------- registrar ----------
function registrarPrato(k, op, fr = 1) {
  const ds = dSel(), d = dia(ds); d.ref ??= {}; d.card ??= {};
  for (const it of op.itens) {
    (d.ref[k] ??= []).push({ id: it.id, nome: it.nome, desc: `${fr === 1 ? it.porcao : `metade de ${it.porcao}`} · ${Math.round(it.gr * fr)} g`, kcal: it.kcal * fr, p: it.p * fr, c: it.c * fr, g: it.g * fr, fi: it.fi * fr, tags: it.tags, cr: k });
  }
  d.card[k] = { s: fr === 1 ? 'comi' : 'metade', pid: op.id, nome: op.n, ...horaAoConfirmar(k, ds) };
  salvar(); render();
  toast(`✅ ${nomeRefCurto(k)}: +${Math.round(op.tot.kcal * fr)} kcal · ${num(op.tot.p * fr, 0)} g prot`);
}

// ---------- telas ----------
const passouHora = (k, ds) => ds < hoje() || (ds === hoje() && minutos(`${z(new Date().getHours())}:${z(new Date().getMinutes())}`) > minutos(horario(k)) + 60);

function blocoOpcao(k, op, j) {
  return `<div class="opcao">
    <div class="opcao-tit"><b>Opção ${j + 1} · ${esc(op.n)}</b>${op.tags.includes('leve') ? '<span class="selo">leve</span>' : ''}${op.tags.includes('fibra') ? '<span class="selo fibra">fibra</span>' : ''}</div>
    <ul>${op.itens.map(i => `<li>${esc(i.porcao)} <span class="suave">de ${esc(i.nome.toLowerCase())}</span></li>`).join('')}</ul>
    <p class="suave"><b>${Math.round(op.tot.kcal)} kcal</b> · ${num(op.tot.p, 0)} g prot · ${num(op.tot.c, 0)} g carbo · ${num(op.tot.g, 0)} g gord · ${num(op.tot.fi, 0)} g fibra</p>
    <div class="linha">
      <button class="btn" data-acao="cdComi" data-k="${k}" data-j="${j}">✅ Comi esta</button>
      <button class="btn fantasma fixo" data-acao="cdMetade" data-k="${k}" data-j="${j}">½ Metade</button>
    </div>
  </div>`;
}

function cardRefeicao(k, ds, A, c) {
  const a = A.refs[k], d = db.dias[ds] || {}, st = d.card?.[k], itens = d.ref?.[k] || [];
  const kc = itens.reduce((s, i) => s + i.kcal, 0), pr = itens.reduce((s, i) => s + i.p, 0);
  const cab = `<h2>${nomeRef(k)} <small>${horario(k)}</small></h2>`;
  if (a.feita) {
    const txt = !st || st.s === 'registro' ? `🍽️ Registrado na aba Comida: <b>${Math.round(kc)} kcal</b> · ${num(pr, 0)} g prot`
      : st.s === 'pulei' ? '❌ Não comi'
      : st.s === 'outro' ? `🍽️ Comi outra coisa${itens.length ? `: <b>${Math.round(kc)} kcal</b> · ${num(pr, 0)} g prot` : ' (registre na aba Comida)'}`
      : `✅ ${st.s === 'metade' ? 'Comi metade de' : 'Comi'} <b>${esc(st.nome)}</b> · ${Math.round(kc)} kcal · ${num(pr, 0)} g prot`;
    return `<section class="card refcard feita">${cab}<p>${txt}</p>${linhaHora(k, ds)}
      <div class="chips">${st && st.s !== 'registro' ? `<button class="chip" data-acao="cdDesfazer" data-k="${k}">↩ Desfazer</button>` : ''}
        ${st?.s === 'outro' ? `<button class="chip" data-acao="cdOutro" data-k="${k}">+ Registrar o que comi</button>` : ''}</div></section>`;
  }
  const ops = opcoesComPorcao(k, ds, a, c), atrasada = passouHora(k, ds);
  const reforco = a.alvo > a.base * 1.12 ? `<span class="selo azul">⬆️ reforçado +${Math.round(a.alvo - a.base)} kcal</span>`
    : a.alvo < a.base * 0.88 ? '<span class="selo">⬇️ mais leve</span>' : '';
  return `<section class="card refcard ${atrasada ? 'atrasada' : ''}">${cab}
    <p class="suave">Alvo: ~${Math.round(a.alvo)} kcal · ${Math.round(a.alvoP)} g de proteína ${reforco}</p>
    ${atrasada ? `<div class="alerta aviso">⏰ Já passou do horário. Você comeu o ${nomeRefCurto(k).toLowerCase()}?</div>` : ''}
    ${ops.map((op, j) => blocoOpcao(k, op, j)).join('') || '<p class="suave">Nenhuma opção com as suas restrições. Use “Comi outra coisa”.</p>'}
    <div class="chips" style="margin-top:8px">
      <button class="chip" data-acao="cdOutro" data-k="${k}">🍽️ Comi outra coisa</button>
      <button class="chip" data-acao="cdPulei" data-k="${k}">❌ Não comi</button>
      <button class="chip" data-acao="cdTrocar" data-k="${k}">🔄 Outras opções</button>
    </div>
  </section>`;
}

const EXTRAS = [
  { id: 'x0', n: 'Whey com leite', i: [['Whey protein', 30, 1], ['Leite desnatado', 200, 1]], tags: ['leve'] },
  { id: 'x1', n: 'Iogurte proteico', i: [['Iogurte proteico (média)', 160, 1]], tags: ['leve'] },
  { id: 'x2', n: '2 ovos cozidos', i: [['Ovo cozido', 100, 1]], tags: [] },
];
function cardRedistribuicao(A, ds) {
  const out = [];
  if (A.pulou.length && A.pend.length) out.push(`<div class="alerta info">🔁 Você não comeu: <b>${A.pulou.map(nomeRefCurto).join(', ')}</b>. Somei o que faltou nos próximos horários (${A.pend.map(nomeRefCurto).join(', ')}).</div>`);
  const precisaExtra = A.sobraP > 15 && (A.pulou.length || !A.pend.length || ctxCardapio(ds).leve);
  if (precisaExtra) {
    const destino = A.pend[0] || 'lanche', ev = db.perfil.evitar || [];
    const ops = EXTRAS.filter(p => permitido(p, ev)).map(p => montarPrato(p, 1));
    out.push(`<section class="card destaque"><h2>🥤 Reforço de proteína <small>faltam ~${Math.round(A.sobraP)} g</small></h2>
      <p class="suave">${A.pend.length ? (ctxCardapio(ds).leve ? 'Com enjoo é melhor não aumentar os pratos, então completei com um lanche pequeno.' : 'Mesmo reforçando as próximas refeições, a proteína não fecha.') : 'Não há mais refeições no dia e a proteína ficou baixa.'} Com o Mounjaro a fome some, então um lanche pequeno e rico em proteína ajuda a não perder músculo.</p>
      <div class="chips">${ops.map((op, j) => `<button class="chip" data-acao="cdExtra" data-j="${j}" data-k="${destino}">${esc(op.n)} <span class="suave">+${num(op.tot.p, 0)} g</span></button>`).join('')}</div>
    </section>`);
  }
  if (A.sobraK < -250 && ds === hoje()) out.push(`<div class="alerta aviso">🍽️ Você já passou ${Math.round(-A.sobraK)} kcal da meta. As próximas opções estão nas porções mínimas: priorize a proteína e as verduras.</div>`);
  return out.join('');
}

function telaCardapio() {
  const ds = dSel(), c = ctxCardapio(ds), A = alvosRefeicoes(ds), p = db.perfil, t = totaisDia(ds);
  const hor = { ...HORARIOS_PADRAO, ...(p.horarios || {}) };
  return `
  ${navDia()}
  <section class="card"><h2>🥗 Cardápio ${ehHoje() ? 'de hoje' : 'do dia'}</h2>
    <div class="num">${Math.round(t.kcal)} <small>/ ${A.m.kcal} kcal</small></div>
    ${barra(t.kcal, A.m.kcal, 'var(--verde)')}
    <p class="suave" style="margin-top:6px">Proteína: <b>${Math.round(t.p)}</b> de ${A.m.prot} g</p>
    ${barra(t.p, A.m.prot, 'var(--azul)')}
    <details style="margin-top:8px"><summary>Por que essas opções?</summary><ul>${motivosCardapio(c).map(m => `<li>${m}</li>`).join('')}</ul></details>
  </section>
  ${cardRedistribuicao(A, ds)}
  ${refsAtivas().map(k => cardRefeicao(k, ds, A, c)).join('')}

  <section class="card"><details><summary>⚙️ Horários e restrições</summary>
    <div class="grade2" style="margin-top:8px">
      ${REFEICOES.map(([k, n]) => `<label>${n}<input type="time" data-hor="${k}" value="${hor[k]}"></label>`).join('')}
    </div>
    <div class="chips" style="margin-top:8px">
      <button class="chip ${p.comCeia ? 'on' : ''}" data-acao="toggle" data-k="comCeia">🌙 Incluir ceia</button>
      <button class="chip ${p.lembRef !== false ? 'on' : ''}" data-acao="cdLemb">🔔 Perguntar se comi</button>
    </div>
    <h3 class="grupo">Não como</h3>
    <div class="chips">${RESTRICOES.map(([k, n]) => `<button class="chip ${(p.evitar || []).includes(k) ? 'on' : ''}" data-acao="cdEvitar" data-r="${k}">${n}</button>`).join('')}</div>
    <p class="suave">As opções mudam sozinhas pelo seu peso, meta, objetivo, sintomas do Mounjaro, treino e dores. Uma hora depois de cada horário o app pergunta se você comeu.</p>
  </details></section>`;
}

TELAS.cardapio = ['Cardápio', telaCardapio];

// ---------- card na tela Hoje ----------
function cardCardapioHoje() {
  const ds = hoje(), A = alvosRefeicoes(ds), c = ctxCardapio(ds);
  if (!A.pend.length) return '';
  const atrasadas = A.pend.filter(k => passouHora(k, ds));
  const prox = A.pend.find(k => !passouHora(k, ds)) || A.pend.at(-1);
  const ops = opcoesComPorcao(prox, ds, A.refs[prox], c);
  return `<section class="card"><h2>🥗 Próxima refeição <small>${nomeRefCurto(prox)} · ${horario(prox)}</small></h2>
    ${atrasadas.filter(k => k !== prox).length ? `<div class="alerta aviso">⏰ Falta confirmar: ${atrasadas.filter(k => k !== prox).map(k => `<b>${nomeRefCurto(k)}</b>`).join(', ')}. <a href="#" data-ir="cardapio">Confirmar →</a></div>` : ''}
    ${ops.map((op, j) => `<div class="opcao mini"><b>${j + 1}. ${esc(op.n)}</b> <span class="suave">${Math.round(op.tot.kcal)} kcal · ${num(op.tot.p, 0)} g prot</span>
      <p class="suave">${op.itens.map(i => `${esc(i.porcao)} de ${esc(i.nome.toLowerCase())}`).join(' · ')}</p>
      <button class="btn" data-acao="cdComi" data-k="${prox}" data-j="${j}" data-hoje="1">✅ Comi esta</button></div>`).join('')}
    <button class="btn fantasma largo" data-ir="cardapio">Ver o cardápio do dia →</button>
  </section>`;
}

// ---------- texto para o Coach ----------
function cardapioParaCoach() {
  const ds = hoje(), A = alvosRefeicoes(ds), c = ctxCardapio(ds), d = db.dias[ds] || {};
  const feitas = refsAtivas().filter(k => d.card?.[k]).map(k => `${nomeRefCurto(k)}: ${d.card[k].s === 'pulei' ? 'não comeu' : d.card[k].s === 'outro' ? 'comeu outra coisa' : `${d.card[k].s === 'metade' ? 'metade de ' : ''}${d.card[k].nome}`}`);
  const pend = A.pend.map(k => `${nomeRefCurto(k)} ${horario(k)} (~${Math.round(A.refs[k].alvo)} kcal, ${Math.round(A.refs[k].alvoP)} g prot; sugestões: ${opcoesRef(k, ds, c).map(p => p.n).join(' ou ')})`);
  return `CARDÁPIO DO APP HOJE: ${feitas.length ? `confirmado → ${feitas.join('; ')}` : 'nada confirmado'}. ${pend.length ? `Próximas → ${pend.join('; ')}` : ''}${(db.perfil.evitar || []).length ? ` Não come: ${db.perfil.evitar.join(', ')}.` : ''}`;
}

// ---------- ações ----------
function opcaoClicada(el) {
  const k = el.dataset.k, ds = dSel(), c = ctxCardapio(ds), A = alvosRefeicoes(ds);
  return opcoesComPorcao(k, ds, A.refs[k], c)[+el.dataset.j];
}
Object.assign(ACOES, {
  cdComi: el => { if (el.dataset.hoje) diaSel = null; const op = opcaoClicada(el); if (op) registrarPrato(el.dataset.k, op, 1); },
  cdMetade: el => { const op = opcaoClicada(el); if (op) registrarPrato(el.dataset.k, op, 0.5); },
  cdPulei: el => { const d = dia(dSel()); (d.card ??= {})[el.dataset.k] = { s: 'pulei' }; salvar(); render(); toast('Ok! Redistribuí nos próximos horários'); },
  cdOutro: el => {
    const k = el.dataset.k, d = dia(dSel()); (d.card ??= {})[k] = { s: 'outro', ...horaAoConfirmar(k, dSel()) }; salvar();
    refAberta = k; alimSel = null; buscaTxt = ''; irPara('comida');
    setTimeout(() => $('#buscaAlim')?.focus(), 60);
  },
  cdDesfazer: el => {
    const k = el.dataset.k, d = dia(dSel());
    if (d.ref?.[k]) d.ref[k] = d.ref[k].filter(i => i.cr !== k);
    delete d.card?.[k]; salvar(); render();
  },
  cdTrocar: el => { const d = dia(dSel()), k = el.dataset.k; d.troca ??= {}; d.troca[k] = (d.troca[k] || 0) + 1; salvar(); render(); },
  cdExtra: el => {
    const op = montarPrato(EXTRAS.filter(p => permitido(p, db.perfil.evitar || []))[+el.dataset.j], 1), k = el.dataset.k, d = dia(dSel());
    d.ref ??= {};
    for (const it of op.itens) (d.ref[k] ??= []).push({ id: it.id, nome: it.nome, desc: `${it.porcao} · ${Math.round(it.gr)} g`, kcal: it.kcal, p: it.p, c: it.c, g: it.g, fi: it.fi, tags: it.tags, cr: 'extra' });
    salvar(); render(); toast(`+${num(op.tot.p, 0)} g de proteína`);
  },
  cdEvitar: el => { const r = el.dataset.r, ev = (db.perfil.evitar ??= []); const i = ev.indexOf(r); i >= 0 ? ev.splice(i, 1) : ev.push(r); salvar(); render(); },
  cdLemb: () => { db.perfil.lembRef = db.perfil.lembRef === false; salvar(); render(); },
  cdNaoLembro: el => {
    const k = el.dataset.k, d = dia(dSel()); d.card ??= {};
    d.card[k] = { ...(d.card[k] || { s: 'registro' }), hora: horario(k), aprox: true };
    salvar(); render(); toast(`Ok, usei ${horario(k)} como horário aproximado`);
  },
});

document.addEventListener('change', e => {
  const k = e.target.dataset?.hor;
  if (k && e.target.value) { (db.perfil.horarios ??= {})[k] = e.target.value; salvar(); toast('Horário salvo'); render(); }
  const r = e.target.dataset?.horaref;
  if (r && e.target.value) {
    const d = dia(dSel()); d.card ??= {};
    d.card[r] = { ...(d.card[r] || { s: 'registro' }), hora: e.target.value, aprox: false };
    salvar(); toast('Horário salvo'); render();
  }
});

// ---------- lembrete: "você comeu?" 1 h depois de cada horário ----------
function checarRefeicoes() {
  if (db.perfil.lembRef === false) return;
  const agora = new Date(), m = agora.getHours() * 60 + agora.getMinutes();
  for (const k of refsAtivas()) {
    const h = minutos(horario(k));
    if (m >= h + 60 && m < h + 240 && !refFeita(k, hoje()))
      notificar(`ref_${k}`, `🍽️ ${nomeRefCurto(k)}`, `Você comeu o ${nomeRefCurto(k).toLowerCase()}? Abra o Cardápio para confirmar.`);
  }
  const j = jejumAgora(), h = agora.getHours();
  if (j && h >= 8 && h < 22 && ((j.desde === 'hoje' && j.horas >= 6) || (j.desde === 'ontem' && j.horas >= 15)))
    notificar(`jejum_${j.hora}`, '⏳ Muito tempo sem comer', `Já são ${Math.floor(j.horas)} h desde a última refeição. Um lanche com proteína ajuda a não perder músculo.`);
}
setInterval(checarRefeicoes, 60e3);
setTimeout(checarRefeicoes, 5000);
