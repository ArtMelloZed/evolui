'use strict';
/* =========================================================
   Evolui — fase 3: avaliação física
   Dobras cutâneas (10 pontos), circunferências, protocolos
   de % de gordura, composição corporal e comparação.
   ========================================================= */

// ---------- pontos de medida ----------
const DOBRAS = {
  peitoral:      { nome: 'Peitoral', como: 'Diagonal. Homens: no meio entre a axila e o mamilo. Mulheres: a 1/3 da distância, perto da axila.' },
  axilar:        { nome: 'Axilar média', como: 'Vertical, na linha do meio da axila, na altura da ponta de baixo do osso do peito (esterno).' },
  triceps:       { nome: 'Tríceps', como: 'Vertical, atrás do braço, no ponto médio entre a ponta do ombro e o cotovelo. Braço solto ao lado do corpo.' },
  biceps:        { nome: 'Bíceps', como: 'Vertical, na frente do braço, na mesma altura da dobra do tríceps.' },
  subescapular:  { nome: 'Subescapular', como: 'Oblíqua (descendo para o lado), 2 cm abaixo da ponta de baixo da escápula.' },
  suprailiaca:   { nome: 'Supra-ilíaca', como: 'Oblíqua, logo acima do osso do quadril (crista ilíaca), na linha axilar, seguindo a inclinação do osso.' },
  supraespinhal: { nome: 'Supraespinhal', como: 'Oblíqua, 5 a 7 cm acima do “ossinho” da frente do quadril, na linha que sobe até a axila.' },
  abdominal:     { nome: 'Abdominal', como: 'Vertical, 2 cm ao lado direito do umbigo.' },
  coxa:          { nome: 'Coxa', como: 'Vertical, na frente da coxa, no meio entre a virilha e o joelho. Peso do corpo na outra perna.' },
  panturrilha:   { nome: 'Panturrilha medial', como: 'Vertical, na parte de dentro da panturrilha, onde ela é mais grossa. Pé num banco, joelho a 90°.' },
};
const CIRC = {
  pescoco: 'Pescoço', torax: 'Tórax', cintura: 'Cintura (parte mais fina)', abdomen: 'Abdômen (no umbigo)',
  quadril: 'Quadril (maior volume do glúteo)', bracoR: 'Braço relaxado', bracoC: 'Braço contraído',
  antebraco: 'Antebraço', coxaC: 'Coxa', pantC: 'Panturrilha',
};

// ---------- protocolos ----------
// densidade corporal → % gordura pela equação de Siri (1961)
const siri = dc => 495 / dc - 450;
function durninCoef(a) {
  const H = [[19, 1.1620, 0.0630], [29, 1.1631, 0.0632], [39, 1.1422, 0.0544], [49, 1.1620, 0.0700], [999, 1.1715, 0.0779]];
  const M = [[19, 1.1549, 0.0678], [29, 1.1599, 0.0717], [39, 1.1423, 0.0632], [49, 1.1333, 0.0612], [999, 1.1339, 0.0645]];
  const r = (a.sexo === 'F' ? M : H).find(x => a.idade <= x[0]);
  return [r[1], r[2]];
}
const PROTOCOLOS = {
  jp7: { nome: 'Jackson & Pollock 7', dobras: () => ['peitoral', 'axilar', 'triceps', 'subescapular', 'abdominal', 'suprailiaca', 'coxa'],
    dc: (S, a) => a.sexo === 'F'
      ? 1.097 - 0.00046971 * S + 0.00000056 * S * S - 0.00012828 * a.idade
      : 1.112 - 0.00043499 * S + 0.00000055 * S * S - 0.00028826 * a.idade },
  petroski: { nome: 'Petroski 4 (brasileiro)', dobras: a => a.sexo === 'F' ? ['axilar', 'suprailiaca', 'coxa', 'panturrilha'] : ['subescapular', 'triceps', 'suprailiaca', 'panturrilha'],
    dc: (S, a) => a.sexo === 'F'
      ? 1.19547130 - 0.07513507 * Math.log10(S) - 0.00041072 * a.idade
      : 1.10726863 - 0.00081201 * S + 0.00000212 * S * S - 0.00041761 * a.idade },
  guedes: { nome: 'Guedes 3 (brasileiro)', dobras: a => a.sexo === 'F' ? ['coxa', 'suprailiaca', 'subescapular'] : ['triceps', 'suprailiaca', 'abdominal'],
    dc: (S, a) => a.sexo === 'F' ? 1.16650 - 0.07063 * Math.log10(S) : 1.17136 - 0.06706 * Math.log10(S) },
  jp3: { nome: 'Jackson & Pollock 3', dobras: a => a.sexo === 'F' ? ['triceps', 'suprailiaca', 'coxa'] : ['peitoral', 'abdominal', 'coxa'],
    dc: (S, a) => a.sexo === 'F'
      ? 1.0994921 - 0.0009929 * S + 0.0000023 * S * S - 0.0001392 * a.idade
      : 1.10938 - 0.0008267 * S + 0.0000016 * S * S - 0.0002574 * a.idade },
  durnin: { nome: 'Durnin & Womersley 4', dobras: () => ['biceps', 'triceps', 'subescapular', 'suprailiaca'],
    dc: (S, a) => { const [c, m] = durninCoef(a); return c - m * Math.log10(S); } },
  faulkner: { nome: 'Faulkner 4', dobras: () => ['triceps', 'subescapular', 'suprailiaca', 'abdominal'],
    pct: S => 0.153 * S + 5.783 },
  marinha: { nome: 'Marinha EUA (só fita)', circ: a => a.sexo === 'F' ? ['cintura', 'quadril', 'pescoco'] : ['abdomen', 'pescoco'] },
};

// valor de uma dobra: mediana se houver 3 medidas, senão média
function valorDobra(arr) {
  const v = (arr || []).map(Number).filter(x => x > 0).sort((a, b) => a - b);
  if (!v.length) return null;
  return v.length === 3 ? v[1] : v.reduce((s, x) => s + x, 0) / v.length;
}

function calcular(av) {
  const a = { sexo: av.sexo, idade: av.idade };
  const res = {};
  for (const [k, p] of Object.entries(PROTOCOLOS)) {
    let pct = null;
    if (p.circ) {
      const c = av.circ || {}, alt = av.altura;
      if (!alt || !p.circ(a).every(x => c[x] > 0)) continue;
      pct = a.sexo === 'F'
        ? 495 / (1.29579 - 0.35004 * Math.log10(c.cintura + c.quadril - c.pescoco) + 0.22100 * Math.log10(alt)) - 450
        : 495 / (1.0324 - 0.19077 * Math.log10(c.abdomen - c.pescoco) + 0.15456 * Math.log10(alt)) - 450;
    } else {
      if (!a.idade) continue;
      const vals = p.dobras(a).map(d => valorDobra(av.dobras?.[d]));
      if (vals.some(v => v == null)) continue;
      const S = vals.reduce((s, v) => s + v, 0);
      pct = p.pct ? p.pct(S) : siri(p.dc(S, a));
    }
    if (isFinite(pct) && pct > 2 && pct < 70) res[k] = pct;
  }
  const principal = res[av.protocolo] != null ? av.protocolo : Object.keys(PROTOCOLOS).find(k => res[k] != null) || null;
  const pct = principal ? res[principal] : null;
  const c = av.circ || {};
  return {
    res, principal, pct,
    mg: pct != null ? av.peso * pct / 100 : null,
    mm: pct != null ? av.peso * (1 - pct / 100) : null,
    rcq: c.cintura && c.quadril ? c.cintura / c.quadril : null,
    rce: c.cintura && av.altura ? c.cintura / av.altura : null,
    imc: av.altura ? av.peso / (av.altura / 100) ** 2 : null,
    somaDobras: Object.keys(DOBRAS).map(d => valorDobra(av.dobras?.[d])).filter(v => v != null).reduce((s, v) => s + v, 0),
  };
}

// faixas do American Council on Exercise
function classePct(pct, sexo) {
  const f = sexo === 'F' ? [13, 20, 24, 31] : [5, 13, 17, 24];
  const nomes = [['Essencial', 'var(--azul)'], ['Atleta', 'var(--verde)'], ['Em forma', 'var(--verde)'], ['Média', 'var(--laranja)'], ['Acima do ideal', 'var(--vermelho)']];
  return nomes[f.findIndex(x => pct <= x) === -1 ? 4 : f.findIndex(x => pct <= x)];
}

const avalsOrd = () => [...db.avaliacoes].sort((a, b) => a.data.localeCompare(b.data) || a.ts - b.ts);
const sinal = (v, casas = 1) => (v > 0 ? '+' : '') + num(v, casas);

// ---------- alertas (usados pela tela Hoje) ----------
function alertasAvaliacao() {
  const L = avalsOrd(), out = [];
  if (L.length) {
    const dias = diffDias(L.at(-1).data, hoje());
    if (dias >= 30) out.push(['info', `📏 Faz ${dias} dias da última avaliação. Hora de medir dobras e circunferências de novo.`]);
  }
  if (L.length >= 2) {
    const a = calcular(L.at(-2)), b = calcular(L.at(-1));
    const dp = L.at(-1).peso - L.at(-2).peso, dmm = b.mm != null && a.mm != null ? b.mm - a.mm : null;
    if (dp < -1 && dmm != null && dmm < 0 && -dmm / -dp > 0.3)
      out.push(['aviso', `💪 Na última avaliação ${num(-dmm)} kg dos ${num(-dp)} kg perdidos foram massa magra. Aumente a proteína e não pule os treinos de força.`]);
  }
  return out;
}

// ---------- telas ----------
let subCorpo = 'peso';

function novoRascunho() {
  const p = db.perfil, ult = avalsOrd().at(-1);
  db.avalRascunho = {
    data: hoje(), peso: pesoAtual() || ult?.peso || '', idade: p.idade || '', sexo: p.sexo, altura: p.altura || '',
    protocolo: ult?.protocolo || 'jp7', foco: ult?.protocolo || 'jp7', dobras: {}, circ: {},
  };
  salvar(); render(); window.scrollTo(0, 0);
}

function telaFormAval() {
  const r = db.avalRascunho, a = { sexo: r.sexo, idade: +r.idade };
  const P = PROTOCOLOS[r.foco];
  const alvo = new Set(P && !P.circ ? P.dobras(a) : []);
  const alvoC = new Set(P && P.circ ? P.circ(a) : []);
  return `
  <section class="card"><h2>📏 Nova avaliação</h2>
    <div class="grade2">
      <label>Data<input data-av="data" type="date" value="${r.data}" max="${hoje()}"></label>
      <label>Peso (kg)<input data-av="peso" type="number" inputmode="decimal" step="0.1" value="${r.peso}"></label>
      <label>Idade<input data-av="idade" type="number" inputmode="numeric" value="${r.idade}"></label>
      <label>Altura (cm)<input data-av="altura" type="number" inputmode="numeric" value="${r.altura}"></label>
    </div>
    <p class="suave" style="margin-top:10px">Qual protocolo vai usar? As dobras dele ficam destacadas (pode medir todas, o app calcula tudo o que der).</p>
    <div class="chips">${Object.entries(PROTOCOLOS).map(([k, p]) => `<button class="chip ${r.foco === k ? 'on' : ''}" data-acao="avFoco" data-k="${k}">${p.nome}</button>`).join('')}</div>
  </section>

  <section class="card"><h2>🤏 Dobras cutâneas <small>mm · até 3 medidas</small></h2>
    <p class="suave">Meça do lado direito, 2 ou 3 vezes cada ponto, alternando os pontos. Com 3 medidas o app usa a do meio.</p>
    ${Object.entries(DOBRAS).map(([k, d]) => `
      <div class="dobra ${alvo.has(k) ? 'alvo' : ''}">
        <details><summary>${alvo.has(k) ? '🎯 ' : ''}${d.nome}</summary><p class="suave">${d.como}</p></details>
        <div class="tres">${[0, 1, 2].map(i => `<input data-av="dobra:${k}:${i}" type="number" inputmode="decimal" step="0.5" value="${r.dobras[k]?.[i] ?? ''}" placeholder="${i + 1}ª">`).join('')}</div>
      </div>`).join('')}
  </section>

  <section class="card"><h2>📐 Circunferências <small>cm</small></h2>
    <p class="suave">Fita firme, sem apertar a pele, paralela ao chão. Cintura e abdômen no fim de uma expiração normal.</p>
    <div class="grade2">${Object.entries(CIRC).map(([k, n]) => `<label class="${alvoC.has(k) ? 'alvoC' : ''}">${alvoC.has(k) ? '🎯 ' : ''}${n}<input data-av="circ:${k}" type="number" inputmode="decimal" step="0.1" value="${r.circ[k] ?? ''}"></label>`).join('')}</div>
  </section>

  <div class="linha"><button class="btn fantasma" data-acao="avCancelar">Descartar</button><button class="btn" data-acao="avSalvar">✅ Calcular e salvar</button></div>`;
}

function miniGrafico(pontos, cor, rotuloFmt) {
  if (pontos.length < 2) return '';
  const W = 600, H = 200, P = 64;
  const vs = pontos.map(p => p.v); let lo = Math.min(...vs), hi = Math.max(...vs);
  if (hi - lo < 1) { lo -= 0.5; hi += 0.5; }
  const t0 = parse(pontos[0].data), t1 = parse(pontos.at(-1).data);
  const x = d => P + (parse(d) - t0) / Math.max(1, t1 - t0) * (W - P - 14);
  const y = v => 14 + (hi - v) / (hi - lo) * (H - 50);
  return `<svg viewBox="0 0 ${W} ${H}">
    ${[lo, hi].map(t => `<line x1="${P}" x2="${W - 10}" y1="${y(t)}" y2="${y(t)}" stroke="#2a2f3a"/><text x="${P - 6}" y="${y(t) + 7}" fill="#9aa3b2" font-size="22" text-anchor="end">${rotuloFmt(t)}</text>`).join('')}
    <path d="${pontos.map((p, i) => `${i ? 'L' : 'M'}${x(p.data).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ')}" fill="none" stroke="${cor}" stroke-width="3"/>
    ${pontos.map(p => `<circle cx="${x(p.data)}" cy="${y(p.v)}" r="4" fill="${cor}"/>`).join('')}
    <text x="${P}" y="${H - 2}" fill="#9aa3b2" font-size="22">${fmtData(pontos[0].data)}</text>
    <text x="${W - 10}" y="${H - 2}" fill="#9aa3b2" font-size="22" text-anchor="end">${fmtData(pontos.at(-1).data)}</text>
  </svg>`;
}

function telaAvaliacao() {
  if (db.avalRascunho) return telaFormAval();
  const L = avalsOrd();
  const guia = `<section class="card"><details><summary>📖 Como medir certo</summary><ul>
      <li>Sempre do <b>lado direito</b>, de preferência a mesma pessoa medindo.</li>
      <li>Pince a pele e a gordura com polegar e indicador, ~1 cm acima do ponto, puxando para longe do músculo.</li>
      <li>Coloque o adipômetro no ponto, solte a pressão dos dedos dele e leia depois de <b>2 segundos</b>.</li>
      <li>Meça cada ponto 2 ou 3 vezes, alternando os pontos (não repita o mesmo seguido).</li>
      <li>Antes do treino, com a pele seca e sem creme. Mesmo horário em todas as avaliações.</li>
      <li>Compare sempre <b>pelo mesmo protocolo</b>: protocolos diferentes dão números diferentes.</li>
    </ul>
    ${Object.values(DOBRAS).map(d => `<p><b>${d.nome}:</b> <span class="suave">${d.como}</span></p>`).join('')}
    </details></section>`;

  if (!L.length) return `
    <section class="card"><h2>📏 Avaliação física</h2>
      <p>Com as dobras cutâneas o app calcula seu <b>% de gordura</b>, <b>massa gorda</b> e <b>massa magra</b>. Com o Mounjaro isso é essencial para conferir se o que sai é gordura e não músculo.</p>
      <p class="suave">Sem adipômetro? Dá para começar só com a fita métrica (método da Marinha).</p>
      <button class="btn largo" data-acao="avNova">➕ Fazer primeira avaliação</button></section>${guia}`;

  const av = L.at(-1), c = calcular(av), ant = L.length > 1 ? L.at(-2) : null;
  const cl = c.pct != null ? classePct(c.pct, av.sexo) : null;
  let comp = '';
  if (ant) {
    const ca = calcular(ant);
    // compara pelo mesmo protocolo quando possível
    const pr = c.principal && ca.res[c.principal] != null ? c.principal : null;
    const pa = pr ? ca.res[pr] : null, pb = pr ? c.res[pr] : null;
    const mga = pa != null ? ant.peso * pa / 100 : null, mgb = pb != null ? av.peso * pb / 100 : null;
    const mma = pa != null ? ant.peso - mga : null, mmb = pb != null ? av.peso - mgb : null;
    const dp = av.peso - ant.peso;
    const linha = (n, a, b, un, casas = 1, menorMelhor = true) => {
      if (a == null || b == null) return '';
      const d = b - a, bom = menorMelhor ? d < 0 : d > 0;
      return `<tr><td>${n}</td><td>${num(a, casas)}</td><td>${num(b, casas)}</td><td style="color:${Math.abs(d) < 0.05 ? 'var(--suave)' : bom ? 'var(--verde)' : 'var(--vermelho)'}">${sinal(d, casas)}${un}</td></tr>`;
    };
    const resumo = mga != null && dp < 0
      ? `<div class="alerta ${mmb - mma >= 0 || (mma - mmb) / -dp <= 0.3 ? 'ok' : 'aviso'}">Dos <b>${num(-dp)} kg</b> perdidos: <b>${num(Math.max(0, mga - mgb))} kg de gordura</b> e <b>${num(Math.max(0, mma - mmb))} kg de massa magra</b>${mmb >= mma ? ' (e ainda ganhou massa magra! 🔥)' : ''}.</div>` : '';
    comp = `<section class="card"><h2>🔁 Comparação <small>${fmtData(ant.data)} → ${fmtData(av.data)} · ${diffDias(ant.data, av.data)} dias</small></h2>
      ${resumo}
      <table class="tab"><tr><th></th><th>Antes</th><th>Agora</th><th>Dif.</th></tr>
        ${linha('Peso', ant.peso, av.peso, ' kg')}
        ${linha('% gordura', pa, pb, ' pts')}
        ${linha('Massa gorda', mga, mgb, ' kg')}
        ${linha('Massa magra', mma, mmb, ' kg', 1, false)}
        ${linha('Soma das dobras', ca.somaDobras || null, c.somaDobras || null, ' mm')}
        ${Object.entries(CIRC).map(([k, n]) => linha(n.split(' (')[0], ant.circ?.[k], av.circ?.[k], ' cm', 1, !['bracoC', 'bracoR', 'antebraco', 'pantC'].includes(k))).join('')}
      </table>
      ${pr ? `<p class="suave">Comparado pelo protocolo ${PROTOCOLOS[pr].nome}.</p>` : '<p class="suave">As duas avaliações não têm um protocolo em comum para comparar o % de gordura.</p>'}
      <details><summary>Dobra por dobra</summary><table class="tab">${Object.entries(DOBRAS).map(([k, d]) => linha(d.nome, valorDobra(ant.dobras?.[k]), valorDobra(av.dobras?.[k]), ' mm')).join('')}</table></details>
    </section>`;
  }

  const serie = L.map(x => ({ data: x.data, c: calcular(x) })).filter(x => x.c.res[c.principal] != null);
  const grafPct = miniGrafico(serie.map(x => ({ data: x.data, v: x.c.res[c.principal] })), '#ffa53d', v => num(v, 0) + '%');
  const grafMM = miniGrafico(serie.map(x => ({ data: x.data, v: L.find(y => y.data === x.data).peso * (1 - x.c.res[c.principal] / 100) })), '#3ddc84', v => num(v, 0));

  return `
  <button class="btn largo" data-acao="avNova">➕ Nova avaliação</button>

  <section class="card"><h2>📊 Última avaliação <small>${fmtData(av.data)}</small></h2>
    ${c.pct != null ? `
      <div class="num">${num(c.pct)}% <small>de gordura</small></div>
      <span class="selo" style="background:${cl[1]}">${cl[0]}</span>
      <div class="stats" style="margin-top:10px">
        <div><b>${num(av.peso)}</b><span>peso (kg)</span></div>
        <div><b>${num(c.mg)}</b><span>massa gorda</span></div>
        <div><b>${num(c.mm)}</b><span>massa magra</span></div>
      </div>
      <label style="margin-top:10px">Protocolo principal<select data-avproto="${av.ts}">${Object.keys(c.res).map(k => `<option value="${k}" ${k === c.principal ? 'selected' : ''}>${PROTOCOLOS[k].nome}: ${num(c.res[k])}%</option>`).join('')}</select></label>`
      : '<p class="suave">Faltam dados para calcular o % de gordura (confira idade, altura e as dobras do protocolo).</p>'}
    <div class="stats" style="margin-top:10px">
      <div><b>${c.imc ? num(c.imc) : '–'}</b><span>IMC</span></div>
      <div><b style="color:${c.rce == null ? '' : c.rce > 0.5 ? 'var(--laranja)' : 'var(--verde)'}">${c.rce ? num(c.rce, 2) : '–'}</b><span>cintura/altura</span></div>
      <div><b style="color:${c.rcq == null ? '' : c.rcq > (av.sexo === 'F' ? 0.85 : 0.9) ? 'var(--laranja)' : 'var(--verde)'}">${c.rcq ? num(c.rcq, 2) : '–'}</b><span>cintura/quadril</span></div>
    </div>
    <p class="suave">Cintura/altura ideal: abaixo de 0,50. Cintura/quadril: abaixo de ${av.sexo === 'F' ? '0,85' : '0,90'}.</p>
    ${Object.keys(c.res).length > 1 ? `<details><summary>Todos os protocolos</summary><ul class="lista">${Object.entries(c.res).map(([k, v]) => `<li>${PROTOCOLOS[k].nome}<b>${num(v)}%</b></li>`).join('')}</ul><p class="suave">É normal os protocolos darem valores diferentes. Escolha um e compare sempre por ele.</p></details>` : ''}
  </section>

  ${comp}

  ${grafPct ? `<section class="card grafico"><h2>📉 % de gordura</h2>${grafPct}</section>
  <section class="card grafico"><h2>💪 Massa magra (kg)</h2>${grafMM}<p class="suave">O objetivo com o Mounjaro: % de gordura descendo e massa magra estável.</p></section>` : ''}

  <section class="card"><h2>📜 Avaliações</h2><ul class="lista">${[...L].reverse().map(x => { const r = calcular(x); return `<li>${fmtData(x.data)} · ${num(x.peso)} kg${r.pct != null ? ` · ${num(r.pct)}%` : ''}<span><button data-acao="avEditar" data-ts="${x.ts}" aria-label="editar">✏️</button><button data-acao="avDel" data-ts="${x.ts}" aria-label="remover">✕</button></span></li>`; }).join('')}</ul></section>
  ${guia}`;
}

// envolve a tela de peso com as duas partes: Peso | Dobras e medidas
const telaPesoBase = TELAS.peso[1];
TELAS.peso = ['Corpo', () => `
  <div class="segmento">
    <button class="${subCorpo === 'peso' ? 'on' : ''}" data-acao="subCorpo" data-s="peso">⚖️ Peso</button>
    <button class="${subCorpo === 'aval' ? 'on' : ''}" data-acao="subCorpo" data-s="aval">📏 Dobras e medidas</button>
  </div>
  ${subCorpo === 'aval' ? telaAvaliacao() : telaPesoBase()}`];

// ---------- ações ----------
Object.assign(ACOES, {
  subCorpo: el => { subCorpo = el.dataset.s; render(); },
  avNova: () => novoRascunho(),
  avFoco: el => { db.avalRascunho.foco = el.dataset.k; salvar(); render(); },
  avCancelar: () => { if (confirm('Descartar esta avaliação?')) { db.avalRascunho = null; salvar(); render(); } },
  avSalvar: () => {
    const r = db.avalRascunho;
    const peso = parseFloat(String(r.peso).replace(',', '.'));
    if (!(peso > 20 && peso < 400)) return toast('Informe o peso');
    let ts = r.ts;
    if (!ts) { ts = Date.now(); while (db.avaliacoes.some(x => x.ts === ts)) ts++; } // id único
    const av = {
      ts, data: r.data || hoje(), peso, idade: +r.idade || null, sexo: r.sexo, altura: +r.altura || null,
      protocolo: r.foco, dobras: {}, circ: {},
    };
    for (const [k, v] of Object.entries(r.dobras)) { const l = v.map(x => parseFloat(String(x).replace(',', '.'))).filter(x => x > 0); if (l.length) av.dobras[k] = l; }
    for (const [k, v] of Object.entries(r.circ)) { const n = parseFloat(String(v).replace(',', '.')); if (n > 0) av.circ[k] = n; }
    if (!Object.keys(av.dobras).length && !Object.keys(av.circ).length) return toast('Preencha pelo menos uma dobra ou medida');
    db.avaliacoes = db.avaliacoes.filter(x => x.ts !== av.ts);
    db.avaliacoes.push(av);
    // aproveita para completar o perfil e o histórico de peso
    if (av.idade && !db.perfil.idade) db.perfil.idade = av.idade;
    if (av.altura && !db.perfil.altura) db.perfil.altura = av.altura;
    if (!db.pesos.some(p => p.data === av.data)) db.pesos.push({ data: av.data, kg: peso });
    db.avalRascunho = null; salvar(); render(); window.scrollTo(0, 0);
    const c = calcular(av);
    toast(c.pct != null ? `📏 Avaliação salva: ${num(c.pct)}% de gordura` : '📏 Avaliação salva');
  },
  avEditar: el => {
    const av = db.avaliacoes.find(x => String(x.ts) === el.dataset.ts);
    db.avalRascunho = { ...JSON.parse(JSON.stringify(av)), foco: av.protocolo };
    salvar(); render(); window.scrollTo(0, 0);
  },
  avDel: el => { if (confirm('Apagar esta avaliação?')) { db.avaliacoes = db.avaliacoes.filter(x => String(x.ts) !== el.dataset.ts); salvar(); render(); } },
});

document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.av && db.avalRascunho) {
    const r = db.avalRascunho, [tipo, k, i] = el.dataset.av.split(':');
    if (tipo === 'dobra') { (r.dobras[k] ??= ['', '', ''])[+i] = el.value; }
    else if (tipo === 'circ') r.circ[k] = el.value;
    else r[tipo] = el.value;
    salvar();
  }
  if (el.dataset.avproto) {
    const av = db.avaliacoes.find(x => String(x.ts) === el.dataset.avproto);
    if (av) { av.protocolo = el.value; salvar(); render(); }
  }
});
