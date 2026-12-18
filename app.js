'use strict';
/* =========================================================
   Evolui — fase 1: Mounjaro, peso, proteína, água, fibra,
   sintomas e lembretes. Dados salvos no aparelho (localStorage).
   ========================================================= */

const KEY = 'evolui:v1';

// ---------- datas ----------
const z = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
const hoje = () => iso(new Date());
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDias = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const diffDias = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const fmtData = s => parse(s).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
const fmtDataLonga = s => parse(s).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v, casas = 1) => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: casas, minimumFractionDigits: 0 });
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------- dados ----------
function novo() {
  return {
    v: 1,
    perfil: {
      nome: '', sexo: 'M', idade: null, altura: null, pesoMeta: null,
      protGkg: 1.4, aguaMlKg: 35,
      lembAgua: true, lembAguaHoras: 2,
      lembMounjaro: true, lembMounjaroHora: '09:00',
      lembProt: true,
      notasMedico: '',
      halterKg: 10, halterConfirmado: false, voz: true, localTreino: 'casaBoxe',
      objetivo: 'perder', atividade: 1.375,
      mjModo: 'ui',   // 'ui' = unidades na seringa · 'mg' = caneta
      mjConc: null,   // concentração do frasco em mg/mL (rótulo)
      mjSeringa: 100, // capacidade da seringa em UI (100 = 1 mL → tracinho de 2 UI)
    },
    treinos: [], // {data, ts, tipo:'forca'|'boxe'|'corda'|..., ...}
    sessao: null, // treino de força em andamento
    barra: { fase: 0, logs: [] },
    exNivel: {},
    avaliacoes: [],    // avaliações físicas (dobras + circunferências)
    avalRascunho: null,
    alimCustom: [],     // alimentos cadastrados pelo rótulo
    coach: [],          // conversa com o Coach (IA)
    pesos: [],   // {data, kg}
    doses: [],   // {data, mg, local}
    dias: {},    // 'AAAA-MM-DD': {agua, aguaTs, prot:[{nome,g}], sint:{}, fibra:{}}
    avisos: {},  // controle de notificações já enviadas
  };
}
function carregar() {
  try {
    const r = JSON.parse(localStorage.getItem(KEY));
    if (r && r.v === 1) {
      const base = novo();
      return { ...base, ...r, perfil: { ...base.perfil, ...r.perfil } };
    }
  } catch (e) { /* dados corrompidos ou bloqueados */ }
  return novo();
}
let db = carregar();
function salvar() {
  if (typeof nuvemMudou === 'function') nuvemMudou(); // marca a hora e agenda envio p/ nuvem
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { toast('⚠️ Não consegui salvar no aparelho'); }
}
function dia(d = hoje()) { return (db.dias[d] ??= { agua: 0, aguaTs: 0, prot: [], sint: {}, fibra: {} }); }

// ---------- dia selecionado (lançar comida/água de dias anteriores) ----------
let diaSel = null; // null = hoje (vira sozinho à meia-noite)
const dSel = () => (diaSel && diaSel < hoje() ? diaSel : hoje());
const ehHoje = () => dSel() === hoje();
const nomeDia = d => { const n = diffDias(d, hoje()); return n === 0 ? 'Hoje' : n === 1 ? 'Ontem' : n === 2 ? 'Anteontem' : fmtDataLonga(d).replace(/^./, c => c.toUpperCase()); };
function navDia() {
  const d = dSel(), h = ehHoje();
  return `<div class="navdia ${h ? '' : 'passado'}">
    <button data-acao="diaMudar" data-n="-1" aria-label="dia anterior">◀</button>
    <label class="navdia-data"><b>${nomeDia(d)}</b>${h ? '' : `<small>${fmtData(d)}</small>`}
      <input type="date" id="diaPick" max="${hoje()}" value="${d}" aria-label="escolher dia"></label>
    <button data-acao="diaMudar" data-n="1" aria-label="próximo dia" ${h ? 'disabled' : ''}>▶</button>
  </div>
  ${h ? '' : `<div class="alerta aviso">✏️ Você está lançando dados de <b>${fmtDataLonga(d)}</b>. <a href="#" data-acao="diaHoje">Voltar para hoje</a></div>`}`;
}

// ---------- constantes ----------
const DOSES = [2.5, 5, 7.5, 10, 12.5, 15];
const LOCAIS = ['Barriga esq.', 'Coxa esq.', 'Barriga dir.', 'Coxa dir.', 'Braço esq.', 'Braço dir.'];
const SINTOMAS = [
  ['enjoo', 'Enjoo'], ['vomito', 'Vômito'], ['intestino', 'Intest. preso'], ['diarreia', 'Diarreia'],
  ['azia', 'Azia/arroto'], ['cansaco', 'Cansaço'], ['tontura', 'Tontura'], ['fome', 'Fome'],
];
const CORES_ESCALA = ['#3ddc84', '#9be15d', '#e6d84a', '#ffb347', '#ff7f50', '#ff5c5c'];
const FIBRAS = [['fruta', '🍎 Fruta'], ['verdura', '🥦 Verdura/salada'], ['feijao', '🫘 Feijão/lentilha'], ['integral', '🌾 Aveia/integral']];
// proteína aproximada por porção (tabela TACO / rótulos comuns)
const ALIMENTOS = [
  ['🥚 Ovo (1 un)', 6], ['🍗 Frango 100 g', 31], ['🥩 Carne magra 100 g', 28], ['🐟 Peixe 100 g', 25],
  ['🥫 Atum 1 lata', 26], ['🥤 Whey 1 dose', 24], ['🥛 Iogurte proteico', 15], ['🥛 Leite 200 ml', 6],
  ['🧀 Cottage 100 g', 11], ['🧀 Queijo minas 30 g', 5], ['🫘 Feijão 1 concha', 5], ['🦃 Peito de peru 50 g', 7],
];

// ---------- cálculos ----------
const pesosOrd = () => [...db.pesos].sort((a, b) => a.data.localeCompare(b.data));
const pesoAtual = () => { const p = pesosOrd(); return p.length ? p[p.length - 1].kg : null; };
const pesoRef = () => db.perfil.pesoMeta || pesoAtual();
// perder rápido: proteína mínima de 1,6 g/kg para segurar o músculo
const protGkgEf = () => db.perfil.objetivo === 'perderRapido' ? Math.max(db.perfil.protGkg, 1.6) : db.perfil.protGkg;
const metaProt = () => { const r = pesoRef(); return r ? Math.round(r * protGkgEf()) : 100; };
// freio do "perder rápido": perdendo mais de 1,2% do peso por semana ou perdendo muito músculo
function freioRapido() {
  if (db.perfil.objetivo !== 'perderRapido') return '';
  const r = ritmoSemanal(), pa = pesoAtual();
  if (r && pa && -r.kg > pa * 0.012) return `está perdendo ${num(-r.kg)} kg/semana (${num(-r.kg / pa * 100)}% do peso), acima do limite seguro de ~1%.`;
  if (typeof avalsOrd === 'function' && avalsOrd().length >= 2) {
    const L = avalsOrd(), a = calcular(L.at(-2)), b = calcular(L.at(-1)), dp = L.at(-1).peso - L.at(-2).peso;
    if (a.mm != null && b.mm != null && dp < -1 && (a.mm - b.mm) / -dp > 0.3) return `${num(a.mm - b.mm)} kg dos ${num(-dp)} kg perdidos foram massa magra.`;
  }
  return '';
}
const metaAgua = () => { const p = pesoAtual(); return p ? clamp(Math.round(p * db.perfil.aguaMlKg / 50) * 50, 2000, 4000) : 2500; };
// soma atalhos de proteína + comida registrada nas refeições (alimentacao.js)
const protDia = (d = hoje()) => Math.round(typeof totaisDia === 'function'
  ? totaisDia(d).p
  : (db.dias[d]?.prot || []).reduce((s, i) => s + i.g, 0));

function mediaMovel(lista) {
  return lista.map(p => {
    const janela = lista.filter(q => q.data <= p.data && diffDias(q.data, p.data) < 7);
    return { data: p.data, kg: janela.reduce((s, q) => s + q.kg, 0) / janela.length };
  });
}
// ritmo em kg/semana por regressão linear dos últimos 21 dias
function ritmoSemanal() {
  const p = pesosOrd(); if (p.length < 3) return null;
  const fim = p[p.length - 1].data;
  const j = p.filter(q => diffDias(q.data, fim) <= 21);
  if (j.length < 3 || diffDias(j[0].data, fim) < 7) return null;
  const xs = j.map(q => diffDias(j[0].data, q.data)), ys = j.map(q => q.kg);
  const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length;
  let n = 0, d = 0; xs.forEach((x, i) => { n += (x - mx) * (ys[i] - my); d += (x - mx) ** 2; });
  return d ? { kg: n / d * 7, dias: diffDias(j[0].data, fim) } : null;
}

const dosesOrd = () => [...db.doses].sort((a, b) => a.data.localeCompare(b.data));
const ultimaDose = () => { const d = dosesOrd(); return d.length ? d[d.length - 1] : null; };
function proximaDose() {
  const u = ultimaDose(); if (!u) return null;
  const data = addDias(u.data, 7);
  return { data, faltam: diffDias(hoje(), data) };
}
function localSugerido() {
  const u = ultimaDose(); if (!u) return LOCAIS[0];
  const i = LOCAIS.indexOf(u.local);
  return LOCAIS[(i + 1) % LOCAIS.length];
}

// seringa de insulina: 100 UI = 1 mL → mg = UI/100 × concentração (mg/mL)
const mgDeUI = ui => db.perfil.mjConc ? Math.round(ui / 100 * db.perfil.mjConc * 100) / 100 : null;
const uiPorTraco = () => db.perfil.mjSeringa === 100 ? 2 : 1;
function convTxt(ui) {
  if (!(ui > 0)) return 'Digite as unidades.';
  const tr = ui / uiPorTraco();
  const tracos = `= <b>${num(tr, 1)} tracinho${tr === 1 ? '' : 's'}</b> depois do 0 (seringa de ${db.perfil.mjSeringa} UI)`;
  return db.perfil.mjConc ? `${num(ui, 1)} UI = <b>${num(mgDeUI(ui), 2)} mg</b> ${tracos}` : `${num(ui, 1)} UI ${tracos}. Preencha a concentração para ver os mg.`;
}
function fmtDose(d) {
  if (d.ui != null) { const mg = d.mg ?? mgDeUI(d.ui); return `${num(d.ui, 1)} UI${mg ? ` (${num(mg, 2)} mg)` : ''}`; }
  return `${num(d.mg)} mg`;
}

function alertas() {
  const a = [];
  const prox = proximaDose();
  if (prox && prox.faltam < 0) a.push(['aviso', `💉 Aplicação do Mounjaro atrasada ${-prox.faltam} dia(s). Se passaram mais de 4 dias, confirme com seu médico antes de aplicar.`]);
  const r = ritmoSemanal(), pa = pesoAtual();
  if (r && pa) {
    const pct = -r.kg / pa * 100;
    if (pct > 1.5) a.push(['aviso', `⚠️ Você está perdendo ~${num(-r.kg)} kg/semana (${num(pct)}% do peso). Rápido demais aumenta a perda de músculo: capriche na proteína e no treino de força, e comente com o médico.`]);
    else if (r.dias >= 14 && r.kg > -0.1) a.push(['info', '📉 Peso estável há algumas semanas. É normal ter platô. Confira proteína, água e treino; se continuar, converse com o médico.']);
  }
  const ultPeso = pesosOrd().at(-1);
  if (!ultPeso) a.push(['info', '⚖️ Registre seu peso para o app calcular suas metas.']);
  else if (diffDias(ultPeso.data, hoje()) >= 7) a.push(['info', `⚖️ Último peso foi há ${diffDias(ultPeso.data, hoje())} dias. Que tal pesar hoje (em jejum)?`]);
  const s = db.dias[hoje()]?.sint || {};
  if ((s.vomito || 0) >= 3 || (s.diarreia || 0) >= 4) a.push(['perigo', '🚰 Vômito/diarreia forte: beba líquidos aos poucos (soro caseiro ou de farmácia). Se não conseguir manter líquidos, procure atendimento.']);
  if (new Date().getHours() >= 18 && protDia() < metaProt() * 0.6) a.push(['aviso', `🍗 Proteína baixa hoje (${protDia()} de ${metaProt()} g). Uma refeição rica em proteína ainda ajuda.`]);
  if (typeof alertasAvaliacao === 'function') a.push(...alertasAvaliacao());
  if (typeof alertaJejum === 'function') { const j = alertaJejum(); if (j) a.push(j); }
  return a;
}

// ---------- UI helpers ----------
const $ = s => document.querySelector(s);
let aba = 'hoje';
let tToast;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(tToast); tToast = setTimeout(() => t.classList.remove('show'), 2200);
}
function barra(v, meta, cor) {
  const p = meta ? clamp(v / meta * 100, 0, 100) : 0;
  return `<div class="barra"><i style="width:${p}%;background:${cor}"></i></div>`;
}

// ---------- telas ----------
function telaHoje() {
  const ds = dSel(), h = ehHoje(), d = dia(ds), mp = metaProt(), ma = metaAgua(), pd = protDia(ds);
  const prox = proximaDose();
  let mj;
  if (!prox) mj = `<p class="suave">Nenhuma aplicação registrada ainda.</p><button class="btn" data-ir="mounjaro">Registrar aplicação</button>`;
  else if (prox.faltam > 0) mj = `<p>Próxima: <b>${fmtDataLonga(prox.data)}</b> (em ${prox.faltam} dia${prox.faltam > 1 ? 's' : ''})</p><p class="suave">Última: ${fmtDose(ultimaDose())} em ${fmtData(ultimaDose().data)} · ${esc(ultimaDose().local)}</p>`;
  else mj = `<p><b>${prox.faltam === 0 ? 'Hoje é dia de aplicar!' : 'Aplicação atrasada'}</b> · local sugerido: <b>${localSugerido()}</b></p><button class="btn" data-acao="tomeiHoje">✅ Tomei hoje (${fmtDose(ultimaDose())})</button>`;

  const pesoHoje = db.pesos.find(p => p.data === ds);

  return `
  ${navDia()}
  ${h ? `${typeof cardInstalar === 'function' ? cardInstalar('hoje') : ''}
  ${alertas().map(([t, m]) => `<div class="alerta ${t}">${m}</div>`).join('')}

  <section class="card">
    <h2>💉 Mounjaro</h2>${mj}
  </section>

  ${typeof cardCardapioHoje === 'function' ? cardCardapioHoje() : ''}

  ${typeof cardTreinoHoje === 'function' ? cardTreinoHoje() : ''}

  ${typeof cardResumoSemana === 'function' ? cardResumoSemana() : ''}` : ''}
  ${typeof cardMeusDias === 'function' ? cardMeusDias() : ''}
  ${typeof cardDiario === 'function' ? cardDiario() : ''}

  <section class="card">
    <h2>🍗 Proteína <small>meta ${mp} g</small></h2>
    ${typeof metasDieta === 'function' ? `<p class="suave">Calorias ${h ? 'hoje' : 'no dia'}: <b>${Math.round(totaisDia(ds).kcal)}</b> de ${metasDieta().kcal} kcal · <a href="#" data-ir="comida">ver refeições →</a></p>` : ''}
    <div class="num">${pd} <small>/ ${mp} g</small></div>
    ${barra(pd, mp, 'var(--verde)')}
    <div class="chips" style="margin-top:8px">
      ${ALIMENTOS.map(([n, g], i) => `<button class="chip" data-acao="addAlim" data-i="${i}">${n} <span class="suave">+${g}</span></button>`).join('')}
    </div>
    <div class="linha" style="margin-top:8px">
      <input id="protNome" placeholder="Outro alimento">
      <input id="protG" type="number" inputmode="decimal" placeholder="g prot." style="max-width:90px">
      <button class="btn fixo" data-acao="addProt">+</button>
    </div>
    ${d.prot.length ? `<ul class="lista">${d.prot.map((p, i) => `<li>${esc(p.nome)} <span>${num(p.g)} g <button data-acao="delProt" data-i="${i}" aria-label="remover">✕</button></span></li>`).join('')}</ul>` : ''}
  </section>

  <section class="card">
    <h2>💧 Água <small>meta ${num(ma / 1000)} L</small></h2>
    <div class="num">${num(d.agua / 1000, 2)} <small>/ ${num(ma / 1000)} L</small></div>
    ${barra(d.agua, ma, 'var(--azul)')}
    <div class="chips" style="margin-top:8px">
      <button class="chip" data-acao="agua" data-ml="200">+200 ml</button>
      <button class="chip" data-acao="agua" data-ml="300">+300 ml</button>
      <button class="chip" data-acao="agua" data-ml="500">+500 ml</button>
      <button class="chip" data-acao="agua" data-ml="-200">−200</button>
    </div>
  </section>

  <section class="card">
    <h2>🥦 Fibras ${h ? 'hoje' : 'do dia'} <small>ajuda o intestino</small></h2>
    <div class="chips">${FIBRAS.map(([k, n]) => `<button class="chip ${d.fibra[k] ? 'on' : ''}" data-acao="fibra" data-k="${k}">${n}</button>`).join('')}</div>
  </section>

  <section class="card">
    <h2>🩺 ${h ? 'Como estou hoje' : 'Como eu estava'} <small>0 = nada · 5 = muito</small></h2>
    ${SINTOMAS.map(([k, n]) => `<div class="escala"><span>${n}</span>${[0, 1, 2, 3, 4, 5].map(v => {
      const on = (d.sint[k] ?? -1) === v;
      return `<button class="${on ? 'on' : ''}" style="${on ? `background:${CORES_ESCALA[v]}` : ''}" data-acao="sint" data-k="${k}" data-v="${v}">${v}</button>`;
    }).join('')}</div>`).join('')}
    ${typeof blocoSaude === 'function' ? blocoSaude(d) : ''}
  </section>

  <section class="card">
    <h2>⚖️ Peso ${h ? 'de hoje' : 'do dia'}</h2>
    ${pesoHoje ? `<p>Registrado: <b>${num(pesoHoje.kg)} kg</b> <button class="chip" data-acao="delPeso" data-data="${ds}">apagar</button></p>` : `
    <div class="linha">
      <input id="pesoHoje" type="number" inputmode="decimal" step="0.1" placeholder="kg (em jejum)">
      <button class="btn fixo" data-acao="pesoHoje">Salvar</button>
    </div>`}
  </section>`;
}

function telaMounjaro() {
  const u = ultimaDose(), prox = proximaDose(), sug = localSugerido();
  const lista = dosesOrd().reverse();

  // média de enjoo por dia após a aplicação
  const porOffset = Array.from({ length: 7 }, () => []);
  const ds = dosesOrd();
  for (const [data, reg] of Object.entries(db.dias)) {
    if (reg.sint?.enjoo == null) continue;
    const dose = [...ds].reverse().find(x => x.data <= data);
    if (!dose) continue;
    const off = diffDias(dose.data, data);
    if (off >= 0 && off < 7) porOffset[off].push(reg.sint.enjoo);
  }
  const temPadrao = porOffset.some(a => a.length);

  return `
  <section class="card">
    <h2>Registrar aplicação</h2>
    <div class="grade2">
      <label>Data<input id="mjData" type="date" value="${hoje()}" max="${hoje()}"></label>
      ${db.perfil.mjModo === 'ui'
        ? `<label>Unidades (UI)<input id="mjUI" type="number" inputmode="decimal" step="0.5" min="1" max="100" value="${u?.ui ?? ''}" placeholder="ex.: 8"></label>`
        : `<label>Dose (mg)<select id="mjDose">${DOSES.map(d => `<option value="${d}" ${u && u.mg === d ? 'selected' : ''}>${num(d)} mg</option>`).join('')}</select></label>`}
    </div>
    ${db.perfil.mjModo === 'ui' ? `<p class="suave" id="mjConv">${convTxt(u?.ui)}</p>` : ''}
    <p class="suave" style="margin-top:10px">Local (roxo = sugestão de rodízio)</p>
    <div class="locais" id="mjLocais">${LOCAIS.map(l => `<button class="${l === sug ? 'sug on' : ''}" data-acao="local" data-l="${l}">${l}</button>`).join('')}</div>
    <button class="btn largo" style="margin-top:12px" data-acao="salvarDose">💉 Salvar aplicação</button>
    <p class="suave">Registre sempre a dose que o seu médico prescreveu.</p>
  </section>

  <section class="card"><h2>🧪 Como você aplica</h2>
    <div class="chips">
      <button class="chip ${db.perfil.mjModo === 'ui' ? 'on' : ''}" data-acao="mjModo" data-m="ui">💉 Seringa (unidades)</button>
      <button class="chip ${db.perfil.mjModo === 'mg' ? 'on' : ''}" data-acao="mjModo" data-m="mg">🖊️ Caneta (mg)</button>
    </div>
    ${db.perfil.mjModo === 'ui' ? `
    <label style="margin-top:10px">Concentração do frasco (mg/mL)<input data-campo="mjConc" type="number" inputmode="decimal" step="0.1" value="${db.perfil.mjConc ?? ''}" placeholder="está no rótulo"></label>
    <label style="margin-top:8px">Seringa<select data-campo="mjSeringa">${[[100, '1 mL · 100 UI (tracinho = 2 UI)'], [50, '0,5 mL · 50 UI (tracinho = 1 UI)'], [30, '0,3 mL · 30 UI (tracinho = 1 UI)']].map(([v, n]) => `<option value="${v}" ${db.perfil.mjSeringa === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <p class="suave">No rótulo aparece algo como “5 mg/mL”. Se estiver escrito “10 mg em 2 mL”, divida: 10 ÷ 2 = 5 mg/mL.<br>
    Na seringa de 1 mL (100 UI) cada tracinho vale 2 UI; nas de 0,3 e 0,5 mL vale 1 UI. Para conferir, conte os espaços entre 0 e 10: 5 espaços = 2 UI cada.<br>
    Confirme sempre com quem prescreveu quantos mg a sua dose representa.</p>` : ''}
  </section>

  ${prox ? `<section class="card"><h2>Próxima aplicação</h2><p><b>${fmtDataLonga(prox.data)}</b> · ${prox.faltam > 0 ? `em ${prox.faltam} dia(s)` : prox.faltam === 0 ? 'hoje' : `atrasada ${-prox.faltam} dia(s)`}</p><p class="suave">Local sugerido: ${sug}</p></section>` : ''}

  ${temPadrao ? `<section class="card"><h2>🤢 Enjoo × dias após aplicar</h2>
    ${porOffset.map((a, i) => {
      const m = a.length ? a.reduce((s, v) => s + v, 0) / a.length : null;
      return `<div class="escala" style="grid-template-columns:70px 1fr 40px"><span>Dia ${i}</span>${barra(m ?? 0, 5, CORES_ESCALA[Math.round(m ?? 0)])}<span>${m == null ? '–' : num(m)}</span></div>`;
    }).join('')}
    <p class="suave">Dia 0 = dia da aplicação. Ajuda a prever os dias mais difíceis.</p></section>` : ''}

  <section class="card">
    <details><summary>🤢 Dicas para os dias de enjoo</summary><ul>
      <li>Refeições <b>pequenas</b> e mais vezes ao dia; pare ao sentir-se satisfeito.</li>
      <li>Evite fritura, gordura e comida muito pesada.</li>
      <li>Coma devagar e não deite logo após comer.</li>
      <li>Beba água aos goles ao longo do dia, não tudo de uma vez.</li>
      <li>Priorize a proteína primeiro no prato.</li>
      <li>Alimentos frios ou neutros (iogurte, frutas, torrada) costumam ser mais tolerados.</li>
    </ul></details>
  </section>

  <section class="card" style="border-color:#6b2226">
    <details><summary>🚨 Sinais de alerta: procure atendimento</summary><ul>
      <li>Dor <b>forte e contínua</b> na barriga, que pode ir para as costas.</li>
      <li>Vômitos que não param ou não conseguir manter líquidos.</li>
      <li>Sinais de desidratação: urina muito escura ou pouca, tontura forte, boca muito seca.</li>
      <li>Dor forte do lado direito, abaixo das costelas; pele ou olhos amarelados.</li>
      <li>Inchaço no rosto/garganta, falta de ar ou manchas pelo corpo (alergia).</li>
      <li>Tremor, suor frio e confusão, principalmente se também usa remédio para diabetes.</li>
      <li>Alteração na visão.</li>
    </ul></details>
  </section>

  <button class="btn azul largo" data-ir="relatorio">📄 Relatório para o médico (PDF)</button>

  <section class="card">
    <h2>Histórico <small>${lista.length} aplicação(ões)</small></h2>
    ${lista.length ? `<ul class="lista">${lista.map(d => `<li>${fmtData(d.data)} · ${fmtDose(d)} · ${esc(d.local)} <button data-acao="delDose" data-data="${d.data}" aria-label="remover">✕</button></li>`).join('')}</ul>` : '<p class="suave">Nada ainda.</p>'}
  </section>`;
}

function grafico(lista) {
  if (lista.length < 2) return '<p class="suave">Registre pelo menos 2 pesos para ver o gráfico.</p>';
  const mm = mediaMovel(lista), meta = db.perfil.pesoMeta;
  const W = 600, H = 260, P = 56;
  const t0 = parse(lista[0].data), t1 = parse(lista.at(-1).data);
  const vals = lista.map(p => p.kg).concat(meta ? [meta] : []);
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (hi - lo < 2) { lo -= 1; hi += 1; }
  const x = s => P + (parse(s) - t0) / Math.max(1, t1 - t0) * (W - P - 10);
  const y = v => 14 + (hi - v) / (hi - lo) * (H - 50);
  const linha = arr => arr.map((p, i) => `${i ? 'L' : 'M'}${x(p.data).toFixed(1)},${y(p.kg).toFixed(1)}`).join(' ');
  const ticks = [lo, (lo + hi) / 2, hi];
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de peso">
    ${ticks.map(t => `<line x1="${P}" x2="${W - 10}" y1="${y(t)}" y2="${y(t)}" stroke="#2a2f3a"/><text x="${P - 6}" y="${y(t) + 7}" fill="#9aa3b2" font-size="22" text-anchor="end">${num(t, 0)}</text>`).join('')}
    ${meta ? `<line x1="${P}" x2="${W - 10}" y1="${y(meta)}" y2="${y(meta)}" stroke="#3ddc84" stroke-dasharray="6 5"/><text x="${W - 12}" y="${y(meta) - 8}" fill="#3ddc84" font-size="22" text-anchor="end">meta ${num(meta)}</text>` : ''}
    ${lista.map(p => `<circle cx="${x(p.data)}" cy="${y(p.kg)}" r="3.5" fill="#9aa3b2"/>`).join('')}
    <path d="${linha(mm)}" fill="none" stroke="#4da3ff" stroke-width="3" stroke-linejoin="round"/>
    <text x="${P}" y="${H - 2}" fill="#9aa3b2" font-size="22">${fmtData(lista[0].data)}</text>
    <text x="${W - 10}" y="${H - 2}" fill="#9aa3b2" font-size="22" text-anchor="end">${fmtData(lista.at(-1).data)}</text>
  </svg>
  <p class="suave">Pontos = pesagens · linha azul = média de 7 dias (ignora a oscilação de água)${meta ? ' · tracejado = meta' : ''}</p>`;
}

function telaPeso() {
  const lista = pesosOrd(), pa = pesoAtual(), ini = lista[0]?.kg, meta = db.perfil.pesoMeta;
  const r = ritmoSemanal(), alt = db.perfil.altura;
  const imc = pa && alt ? pa / (alt / 100) ** 2 : null;
  return `
  <section class="card">
    <h2>Registrar peso</h2>
    <div class="linha">
      <label>Data<input id="pData" type="date" value="${hoje()}" max="${hoje()}"></label>
      <label>Peso (kg)<input id="pKg" type="number" inputmode="decimal" step="0.1" placeholder="ex.: 92,4"></label>
      <button class="btn fixo" data-acao="salvarPeso">Salvar</button>
    </div>
    <p class="suave">Melhor: mesmo horário, em jejum, depois do banheiro.</p>
  </section>

  ${pa ? `<section class="card"><div class="stats">
    <div><b>${num(pa)}</b><span>atual (kg)</span></div>
    <div><b>${ini != null ? (pa - ini > 0 ? '+' : '') + num(pa - ini) : '–'}</b><span>desde o início</span></div>
    <div><b>${r ? (r.kg > 0 ? '+' : '') + num(r.kg, 2) : '–'}</b><span>kg/semana</span></div>
    <div><b>${meta ? num(Math.max(0, pa - meta)) : '–'}</b><span>falta p/ meta</span></div>
    <div><b>${imc ? num(imc) : '–'}</b><span>IMC</span></div>
    <div><b>${lista.length}</b><span>pesagens</span></div>
  </div></section>` : ''}

  <section class="card grafico"><h2>Evolução</h2>${grafico(lista)}</section>

  ${lista.length ? `<section class="card"><h2>Histórico</h2><ul class="lista">${[...lista].reverse().map(p => `<li>${fmtData(p.data)} <span>${num(p.kg)} kg <button data-acao="delPeso" data-data="${p.data}" aria-label="remover">✕</button></span></li>`).join('')}</ul></section>` : ''}`;
}

function telaPerfil() {
  const p = db.perfil;
  const notif = 'Notification' in window ? Notification.permission : 'indisponível';
  const notifTxt = { default: 'ainda não ativada', granted: 'ativada ✅', denied: 'bloqueada (libere nas configurações do navegador)' }[notif] || notif;
  return `
  ${typeof cardConta === 'function' ? cardConta() : ''}
  ${typeof cardInstalar === 'function' ? cardInstalar('perfil') : ''}
  <section class="card">
    <h2>Seus dados</h2>
    <div class="grade2">
      <label>Nome<input data-campo="nome" value="${esc(p.nome)}"></label>
      <label>Sexo<select data-campo="sexo"><option value="M" ${p.sexo === 'M' ? 'selected' : ''}>Masculino</option><option value="F" ${p.sexo === 'F' ? 'selected' : ''}>Feminino</option></select></label>
      <label>Idade<input data-campo="idade" type="number" inputmode="numeric" value="${p.idade ?? ''}"></label>
      <label>Altura (cm)<input data-campo="altura" type="number" inputmode="numeric" value="${p.altura ?? ''}"></label>
      <label>Peso meta (kg)<input data-campo="pesoMeta" type="number" inputmode="decimal" step="0.1" value="${p.pesoMeta ?? ''}"></label>
      <label>Proteína (g por kg)<input data-campo="protGkg" type="number" inputmode="decimal" step="0.1" min="1" max="2.2" value="${p.protGkg}"></label>
    </div>
    <p class="suave">Meta de proteína = ${num(protGkgEf())} g${protGkgEf() !== p.protGkg ? ' (mínimo do Perder rápido)' : ''} × ${p.pesoMeta ? 'peso meta' : 'peso atual'} = <b>${metaProt()} g/dia</b>. Com Mounjaro, a faixa de 1,2 a 1,6 g/kg ajuda a preservar músculo. Ajuste com seu nutricionista.</p>
  </section>

  <section class="card">
    <h2>🔔 Lembretes</h2>
    <p class="suave">Notificações: <b>${notifTxt}</b></p>
    ${notif === 'default' ? '<button class="btn azul" data-acao="pedirNotif">Ativar notificações</button>' : ''}
    <div class="chips" style="margin-top:8px">
      <button class="chip ${p.lembAgua ? 'on' : ''}" data-acao="toggle" data-k="lembAgua">💧 Água</button>
      <button class="chip ${p.lembMounjaro ? 'on' : ''}" data-acao="toggle" data-k="lembMounjaro">💉 Mounjaro</button>
      <button class="chip ${p.lembProt ? 'on' : ''}" data-acao="toggle" data-k="lembProt">🍗 Proteína (19h)</button>
    </div>
    <div class="grade2" style="margin-top:10px">
      <label>Água a cada (horas)<input data-campo="lembAguaHoras" type="number" min="1" max="6" value="${p.lembAguaHoras}"></label>
      <label>Hora do Mounjaro<input data-campo="lembMounjaroHora" type="time" value="${p.lembMounjaroHora}"></label>
    </div>
    <p class="suave">Nesta fase os lembretes funcionam com o app aberto ou em segundo plano. Lembretes com o app totalmente fechado entram junto com a nuvem.</p>
  </section>

  <section class="card">
    <h2>💾 Backup</h2>
    <p class="suave">${typeof nuvem !== 'undefined' && nuvem.user ? 'Seus dados já estão na nuvem. Exportar guarda uma cópia extra em arquivo.' : 'Sem entrar na conta, os dados ficam só neste aparelho. Exporte de vez em quando.'}</p>
    <div class="linha">
      <button class="btn fantasma" data-acao="exportar">Exportar</button>
      <button class="btn fantasma" data-acao="importar">Importar</button>
    </div>
    <input id="arqImport" type="file" accept="application/json" hidden>
  </section>

  <section class="card">
    <button class="btn perigo largo" data-acao="apagarTudo">Apagar todos os dados</button>
  </section>`;
}

const TELAS = {
  hoje: ['Hoje', telaHoje],
  mounjaro: ['Mounjaro', telaMounjaro],
  peso: ['Peso', telaPeso],
  perfil: ['Perfil', telaPerfil],
};

function render() {
  const [titulo, fn] = TELAS[aba];
  $('#titulo').textContent = titulo;
  $('#subtitulo').textContent = ['hoje', 'comida', 'cardapio', 'diario'].includes(aba) ? fmtDataLonga(dSel()) : '';
  $('#view').innerHTML = fn();
  document.querySelectorAll('.abas button').forEach(b => b.classList.toggle('ativa', b.dataset.aba === aba));
  const fab = $('#fabCoach'); if (fab) fab.hidden = !TELAS.coach || aba === 'coach';
}
function refAbertaReset() { if (typeof refAberta !== 'undefined') { refAberta = null; alimSel = null; } }
function irPara(a) { aba = a; render(); window.scrollTo(0, 0); }

// ---------- ações ----------
let localEscolhido = null;

function salvarPeso(data, kg) {
  kg = parseFloat(String(kg).replace(',', '.'));
  if (!(kg > 20 && kg < 400)) return toast('Peso inválido');
  db.pesos = db.pesos.filter(p => p.data !== data);
  db.pesos.push({ data, kg: Math.round(kg * 10) / 10 });
  salvar(); toast(`⚖️ ${num(kg)} kg salvo`); render();
}

const ACOES = {
  addAlim: el => { const [n, g] = ALIMENTOS[+el.dataset.i]; dia(dSel()).prot.push({ nome: n, g }); salvar(); toast(`+${g} g de proteína`); render(); },
  addProt: () => {
    const nome = $('#protNome').value.trim() || 'Outro', g = parseFloat($('#protG').value.replace(',', '.'));
    if (!(g > 0 && g < 200)) return toast('Informe os gramas de proteína');
    dia(dSel()).prot.push({ nome, g }); salvar(); render();
  },
  delProt: el => { dia(dSel()).prot.splice(+el.dataset.i, 1); salvar(); render(); },
  agua: el => { const d = dia(dSel()); d.agua = Math.max(0, d.agua + +el.dataset.ml); if (+el.dataset.ml > 0 && ehHoje()) d.aguaTs = Date.now(); salvar(); render(); },
  fibra: el => { const d = dia(dSel()), k = el.dataset.k; d.fibra[k] = !d.fibra[k]; salvar(); render(); },
  sint: el => { const d = dia(dSel()), k = el.dataset.k, v = +el.dataset.v; if (d.sint[k] === v) delete d.sint[k]; else d.sint[k] = v; salvar(); render(); },
  pesoHoje: () => salvarPeso(dSel(), $('#pesoHoje').value),
  diaMudar: el => { const n = addDias(dSel(), +el.dataset.n); diaSel = n >= hoje() ? null : n; refAbertaReset(); render(); },
  diaHoje: () => { diaSel = null; refAbertaReset(); render(); window.scrollTo(0, 0); },
  diaAbrir: el => { diaSel = el.dataset.d >= hoje() ? null : el.dataset.d; refAbertaReset(); irPara('hoje'); },
  salvarPeso: () => salvarPeso($('#pData').value || hoje(), $('#pKg').value),
  delPeso: el => { if (!confirm('Apagar esta pesagem?')) return; db.pesos = db.pesos.filter(p => p.data !== el.dataset.data); salvar(); render(); },
  tomeiHoje: () => {
    const u = ultimaDose();
    db.doses.push(u.ui != null
      ? { data: hoje(), ui: u.ui, mg: mgDeUI(u.ui), local: localSugerido() }
      : { data: hoje(), mg: u.mg, local: localSugerido() });
    salvar(); toast('💉 Aplicação registrada'); render();
  },
  local: el => {
    localEscolhido = el.dataset.l;
    document.querySelectorAll('#mjLocais button').forEach(b => b.classList.toggle('on', b === el));
  },
  salvarDose: () => {
    const data = $('#mjData').value || hoje(), local = localEscolhido || localSugerido();
    let reg;
    if (db.perfil.mjModo === 'ui') {
      const ui = parseFloat($('#mjUI').value.replace(',', '.'));
      if (!(ui > 0 && ui <= 100)) return toast('Informe as unidades da seringa');
      reg = { data, ui, mg: mgDeUI(ui), local };
    } else reg = { data, mg: parseFloat($('#mjDose').value), local };
    db.doses = db.doses.filter(d => d.data !== data);
    db.doses.push(reg);
    localEscolhido = null; salvar(); toast('💉 Aplicação registrada'); render();
  },
  delDose: el => { if (!confirm('Apagar esta aplicação?')) return; db.doses = db.doses.filter(d => d.data !== el.dataset.data); salvar(); render(); },
  mjModo: el => { db.perfil.mjModo = el.dataset.m; salvar(); render(); },
  toggle: el => { const k = el.dataset.k; db.perfil[k] = !db.perfil[k]; salvar(); render(); },
  pedirNotif: async () => { await Notification.requestPermission(); render(); },
  exportar: () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `evolui-backup-${hoje()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  importar: () => $('#arqImport').click(),
  apagarTudo: () => { if (confirm(typeof nuvem !== 'undefined' && nuvem.user ? 'Apagar TODOS os dados deste aparelho E da nuvem (todos os aparelhos)? Não dá para desfazer.' : 'Apagar TODOS os dados? Não dá para desfazer.')) { db = novo(); salvar(); render(); } },
};

document.addEventListener('click', e => {
  const ir = e.target.closest('[data-ir]'); if (ir) return irPara(ir.dataset.ir);
  const tab = e.target.closest('.abas button'); if (tab) return irPara(tab.dataset.aba);
  const el = e.target.closest('[data-acao]'); if (el && ACOES[el.dataset.acao]) ACOES[el.dataset.acao](el);
});

document.addEventListener('change', e => {
  const el = e.target;
  if (el.id === 'diaPick' && el.value) { diaSel = el.value >= hoje() ? null : el.value; refAbertaReset(); render(); return; }
  if (el.dataset.campo) {
    const k = el.dataset.campo, numericos = ['idade', 'altura', 'pesoMeta', 'protGkg', 'lembAguaHoras', 'halterKg', 'mjConc', 'mjSeringa', 'atividade'];
    let v = el.value;
    if (numericos.includes(k)) v = v === '' ? null : parseFloat(v.replace(',', '.'));
    if (k === 'protGkg') v = clamp(v || 1.4, 1, 2.2);
    if (k === 'halterKg') { v = clamp(v || 10, 1, 60); db.perfil.halterConfirmado = true; }
    db.perfil[k] = v; salvar(); toast('Salvo'); render();
  }
  if (el.id === 'arqImport' && el.files[0]) {
    el.files[0].text().then(t => {
      const r = JSON.parse(t);
      if (r.v !== 1) throw new Error();
      if (confirm('Substituir os dados atuais pelo backup?')) { localStorage.setItem(KEY, t); db = carregar(); salvar(); render(); toast('Backup importado'); }
    }).catch(() => toast('Arquivo inválido'));
  }
});

// conversão UI → mg ao vivo enquanto digita
document.addEventListener('input', e => {
  if (e.target.id !== 'mjUI' || !$('#mjConv')) return;
  const ui = parseFloat(e.target.value.replace(',', '.'));
  $('#mjConv').innerHTML = convTxt(ui);
});

// ---------- lembretes ----------
function notificar(id, titulo, corpo) {
  const k = `${hoje()}:${id}`;
  if (db.avisos[k]) return;
  db.avisos[k] = Date.now();
  // limpa avisos antigos
  for (const c of Object.keys(db.avisos)) if (c.slice(0, 10) < addDias(hoje(), -3)) delete db.avisos[c];
  salvar();
  toast(`${titulo}: ${corpo}`);
  if ('Notification' in window && Notification.permission === 'granted') {
    navigator.serviceWorker?.ready
      .then(r => r.showNotification(titulo, { body: corpo, icon: 'icons/icon-192.png', tag: id }))
      .catch(() => new Notification(titulo, { body: corpo }));
  }
}
function checarLembretes() {
  const p = db.perfil, agora = new Date(), h = agora.getHours();
  const hm = `${z(h)}:${z(agora.getMinutes())}`;
  if (p.lembMounjaro) {
    const prox = proximaDose();
    if (prox && prox.faltam <= 0 && hm >= p.lembMounjaroHora) notificar('mounjaro', '💉 Mounjaro', `Dia de aplicar. Local sugerido: ${localSugerido()}`);
  }
  if (p.lembAgua && h >= 8 && h < 22) {
    const d = dia(), ref = d.aguaTs || new Date().setHours(8, 0, 0, 0);
    if (d.agua < metaAgua() && Date.now() - ref >= p.lembAguaHoras * 3600e3) notificar(`agua${Math.floor(Date.now() / (p.lembAguaHoras * 3600e3))}`, '💧 Água', `Hora de beber água (${num(d.agua / 1000, 2)} de ${num(metaAgua() / 1000)} L)`);
  }
  if (p.lembProt && h >= 19 && protDia() < metaProt() * 0.7) notificar('prot', '🍗 Proteína', `Você está em ${protDia()} de ${metaProt()} g hoje`);
}

// ---------- início ----------
let diaRender = hoje();
setInterval(() => {
  checarLembretes();
  if (hoje() !== diaRender) { diaRender = hoje(); render(); } // virou o dia
}, 60e3);

// espera todos os módulos (treino.js etc.) carregarem antes de desenhar
document.addEventListener('DOMContentLoaded', () => {
  if (TELAS[location.hash.slice(1)]) aba = location.hash.slice(1);
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    const tinhaVersao = !!navigator.serviceWorker.controller;
    let recarregou = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (tinhaVersao && !recarregou) { recarregou = true; location.reload(); } // versão nova chegou
    });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
  }
  render();
  setTimeout(checarLembretes, 3000);
});
