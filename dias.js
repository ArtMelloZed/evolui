'use strict';
/* =========================================================
   Evolui — "Meus dias": nota de 0 a 100 para cada dia,
   calendário colorido, evolução e melhores × piores dias.
   ========================================================= */

const FAIXAS_DIA = [
  [80, 'Ótimo', '#3ddc84'],
  [60, 'Bom', '#9be15d'],
  [40, 'Médio', '#e6d84a'],
  [0, 'Ruim', '#ff7f50'],
];
const faixaDia = n => FAIXAS_DIA.find(([min]) => n >= min);

// o dia tem algum registro?
function diaTemDados(d) {
  const x = db.dias[d];
  return !!(x && (x.agua > 0 || (x.prot || []).length || Object.keys(x.sint || {}).length
    || Object.values(x.fibra || {}).some(Boolean) || Object.values(x.ref || {}).some(a => a.length)))
    || db.treinos.some(t => t.data === d);
}

// nota do dia: média ponderada só das partes que fazem sentido no dia
function notaDia(d) {
  if (!diaTemDados(d)) return null;
  const x = db.dias[d] || {}, t = totaisDia(d), m = metasDieta();
  const comeu = itensDia(d).length > 0, protReg = comeu || (x.prot || []).length > 0;
  const partes = [];
  // proteína (o mais importante com Mounjaro)
  partes.push(['prot', '🍗 Proteína', 30, protReg ? clamp(t.p / m.prot, 0, 1) : 0, protReg ? `${Math.round(t.p)} de ${m.prot} g` : 'não registrada']);
  // água
  const ma = metaAgua();
  partes.push(['agua', '💧 Água', 20, clamp((x.agua || 0) / ma, 0, 1), x.agua ? `${num(x.agua / 1000, 2)} de ${num(ma / 1000)} L` : 'não registrada']);
  // calorias: dentro da faixa = 100%; muito pouco ou demais perde ponto
  if (comeu) {
    const k = t.kcal, lo = m.piso * 0.85, hi = m.kcal * 1.1;
    const v = k < lo ? clamp(k / lo, 0, 1) : k > hi ? clamp(1 - (k - hi) / (m.kcal * 0.5), 0, 1) : 1;
    partes.push(['kcal', '🍽️ Calorias', 15, v, `${Math.round(k)} kcal (meta ${m.kcal})`]);
  }
  // fibra: gramas das refeições ou marcações rápidas da tela Hoje
  const marc = Object.values(x.fibra || {}).filter(Boolean).length;
  const vf = Math.max(comeu ? clamp(t.fi / m.fibra, 0, 1) : 0, clamp(marc / 3, 0, 1));
  partes.push(['fibra', '🥦 Fibra', 10, vf, comeu ? `${Math.round(t.fi)} g${marc ? ` · ${marc} grupo(s)` : ''}` : `${marc} grupo(s)`]);
  // sintomas: quanto menos, melhor (pesa o pior sintoma)
  const sv = Object.values(x.sint || {});
  if (sv.length) {
    const pior = Math.max(...sv), med = sv.reduce((a, b) => a + b, 0) / sv.length;
    partes.push(['sint', '🩺 Como se sentiu', 15, clamp(1 - (pior * 0.6 + med * 0.4) / 5, 0, 1), pior ? `pior sintoma ${pior}/5` : 'sem sintomas']);
  }
  // treino: treinou = cheio; descanso conta metade (descansar faz parte)
  const tr = db.treinos.filter(q => q.data === d);
  partes.push(['treino', '🏋️ Treino', 10, tr.length ? 1 : 0.5, tr.length ? `${tr.length} treino(s)` : 'descanso']);
  const peso = partes.reduce((s, p) => s + p[2], 0);
  const nota = Math.round(partes.reduce((s, p) => s + p[2] * p[3], 0) / peso * 100);
  return { d, nota, partes };
}

// ---------- card na tela Hoje ----------
function cardMeusDias() {
  const fim = hoje(), dias = diasEntre(addDias(fim, -6), fim).map(d => ({ d, n: notaDia(d) }));
  if (!dias.some(x => x.n)) return '';
  const sem = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
  return `<section class="card"><h2>📅 Meus dias <small>nota de 0 a 100</small></h2>
    <div class="faixa7">${dias.map(({ d, n }) => `<button data-acao="diaAbrir" data-d="${d}" class="${d === dSel() ? 'sel' : ''}" style="${n ? `background:${faixaDia(n.nota)[2]}33;border-color:${faixaDia(n.nota)[2]}` : ''}">
      <span>${sem[parse(d).getDay()]}</span><b>${n ? n.nota : '–'}</b></button>`).join('')}</div>
    <p class="suave">Toque num dia para abrir e completar o que faltou.</p>
    <button class="btn fantasma largo" data-ir="dias">Ver evolução, melhores e piores dias →</button>
  </section>`;
}

// ---------- tela ----------
let periodoDias = 30;

function graficoNotas(lista) {
  if (lista.length < 2) return '<p class="suave">Registre pelo menos 2 dias para ver o gráfico.</p>';
  const W = 600, H = 240, P = 44;
  const t0 = parse(lista[0].d), t1 = parse(lista.at(-1).d);
  const x = s => P + (parse(s) - t0) / Math.max(1, t1 - t0) * (W - P - 10);
  const y = v => 12 + (100 - v) / 100 * (H - 46);
  // média móvel de 7 dias (só dias com registro)
  const mm = lista.map(p => { const j = lista.filter(q => q.d <= p.d && diffDias(q.d, p.d) < 7); return { d: p.d, v: j.reduce((s, q) => s + q.nota, 0) / j.length }; });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico da nota dos dias">
    ${FAIXAS_DIA.map(([min, , cor], i) => { const top = i ? FAIXAS_DIA[i - 1][0] : 100; return `<rect x="${P}" y="${y(top)}" width="${W - P - 10}" height="${y(min) - y(top)}" fill="${cor}" opacity=".07"/>`; }).join('')}
    ${[0, 40, 60, 80, 100].map(t => `<line x1="${P}" x2="${W - 10}" y1="${y(t)}" y2="${y(t)}" stroke="#2a2f3a"/><text x="${P - 6}" y="${y(t) + 7}" fill="#9aa3b2" font-size="20" text-anchor="end">${t}</text>`).join('')}
    ${lista.map(p => `<circle cx="${x(p.d)}" cy="${y(p.nota)}" r="5" fill="${faixaDia(p.nota)[2]}"/>`).join('')}
    <path d="${mm.map((p, i) => `${i ? 'L' : 'M'}${x(p.d).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ')}" fill="none" stroke="#4da3ff" stroke-width="3" stroke-linejoin="round"/>
    <text x="${P}" y="${H - 4}" fill="#9aa3b2" font-size="20">${fmtData(lista[0].d)}</text>
    <text x="${W - 10}" y="${H - 4}" fill="#9aa3b2" font-size="20" text-anchor="end">${fmtData(lista.at(-1).d)}</text>
  </svg>
  <p class="suave">Bolinhas = nota de cada dia · linha azul = média de 7 dias (mostra se você está melhorando)</p>`;
}

function linhaDia(n) {
  const [, rot, cor] = faixaDia(n.nota);
  const fracos = n.partes.filter(p => p[3] < 0.6).map(p => p[1].replace(/^\S+\s/, '').toLowerCase());
  return `<li class="clic" data-acao="diaAbrir" data-d="${n.d}">
    <div class="dialinha"><b>${nomeDia(n.d)}${diffDias(n.d, hoje()) > 2 ? '' : ` · ${fmtData(n.d)}`}</b><span class="nota" style="background:${cor}">${n.nota} · ${rot}</span></div>
    <span>${fracos.length ? `Faltou: ${fracos.join(', ')}` : 'Tudo em dia 👏'}</span></li>`;
}

function telaDias() {
  const fim = hoje(), ini = addDias(fim, -(periodoDias - 1));
  const todos = diasEntre(ini, fim), notas = todos.map(notaDia).filter(Boolean);
  const chips = `<div class="chips">${[[7, '7 dias'], [30, '30 dias'], [90, '90 dias']].map(([v, n]) => `<button class="chip ${periodoDias === v ? 'on' : ''}" data-acao="diasPeriodo" data-v="${v}">${n}</button>`).join('')}</div>`;
  if (!notas.length) return `<section class="card"><h2>📅 Meus dias</h2>${chips}<p class="suave" style="margin-top:8px">Ainda não há dias registrados nesse período. Registre comida, água e como você se sentiu na tela Hoje.</p></section>`;

  const med = Math.round(notas.reduce((s, n) => s + n.nota, 0) / notas.length);
  const ord = [...notas].sort((a, b) => b.nota - a.nota || b.d.localeCompare(a.d));
  const metade = Math.floor(notas.length / 2);
  const tend = notas.length >= 4 ? Math.round(notas.slice(-metade).reduce((s, n) => s + n.nota, 0) / metade - notas.slice(0, metade).reduce((s, n) => s + n.nota, 0) / metade) : null;
  const semReg = todos.filter(d => d < fim && !diaTemDados(d));

  // o que mais puxa a nota para baixo (média de cada parte)
  const somaP = {};
  for (const n of notas) for (const [k, rot, , v] of n.partes) { (somaP[k] ??= { rot, v: 0, q: 0 }); somaP[k].v += v; somaP[k].q++; }
  const partesMed = Object.values(somaP).map(p => ({ rot: p.rot, v: p.v / p.q })).sort((a, b) => a.v - b.v);

  // bons × ruins: o que muda entre eles
  const bons = ord.slice(0, Math.max(1, Math.ceil(notas.length / 3))), ruins = ord.slice(-Math.max(1, Math.ceil(notas.length / 3)));
  const mediaParte = (lista, k) => { const v = lista.map(n => n.partes.find(p => p[0] === k)?.[3]).filter(v => v != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const difs = notas.length >= 6 ? Object.keys(somaP).map(k => ({ rot: somaP[k].rot, dif: (mediaParte(bons, k) ?? 0) - (mediaParte(ruins, k) ?? 0) })).filter(x => x.dif > 0.15).sort((a, b) => b.dif - a.dif).slice(0, 3) : [];

  // calendário: semanas começando na segunda
  const ini0 = addDias(ini, -((parse(ini).getDay() + 6) % 7));
  const cal = diasEntre(ini0, fim);

  return `
  <section class="card"><h2>📅 Meus dias</h2>${chips}
    <div class="stats" style="margin-top:10px">
      <div><b style="color:${faixaDia(med)[2]}">${med}</b><span>nota média</span></div>
      <div><b>${tend == null ? '–' : (tend > 0 ? '▲ +' : tend < 0 ? '▼ ' : '') + tend}</b><span>${tend == null ? 'tendência' : tend > 2 ? 'melhorando' : tend < -2 ? 'piorando' : 'estável'}</span></div>
      <div><b>${notas.length}/${todos.length}</b><span>dias registrados</span></div>
    </div>
    <div class="legenda">${FAIXAS_DIA.map(([min, rot, cor]) => `<span><i style="background:${cor}"></i>${rot} ${min ? `${min}+` : '<40'}</span>`).join('')}</div>
  </section>

  <section class="card"><h2>🗓️ Calendário <small>toque para abrir o dia</small></h2>
    <div class="cal">${['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map(s => `<span class="cab">${s}</span>`).join('')}
      ${cal.map(d => {
        if (d < ini) return '<span></span>';
        const n = notaDia(d), c = n ? faixaDia(n.nota)[2] : null;
        return `<button data-acao="diaAbrir" data-d="${d}" class="${d === fim ? 'hoje' : ''}" style="${c ? `background:${c}40;border-color:${c}` : ''}" title="${fmtDataLonga(d)}"><small>${parse(d).getDate()}</small><b>${n ? n.nota : ''}</b></button>`;
      }).join('')}
    </div>
    ${semReg.length ? `<p class="suave">${semReg.length} dia(s) sem nada registrado. Esqueceu de anotar? Toque no dia e complete.</p>` : ''}
  </section>

  <section class="card"><h2>📈 Evolução</h2>${graficoNotas(notas)}</section>

  <section class="card"><h2>🏆 Melhores dias</h2><ul class="lista">${ord.slice(0, 3).map(linhaDia).join('')}</ul></section>
  ${notas.length > 3 ? `<section class="card"><h2>⚠️ Piores dias</h2><ul class="lista">${ord.slice(3).slice(-3).reverse().map(linhaDia).join('')}</ul></section>` : ''}

  <section class="card"><h2>🔎 O que mais pesa na sua nota</h2>
    ${partesMed.map(p => `<div class="parte"><span>${p.rot}</span>${barra(p.v * 100, 100, p.v >= 0.8 ? 'var(--verde)' : p.v >= 0.5 ? 'var(--laranja)' : 'var(--vermelho)')}<b>${Math.round(p.v * 100)}%</b></div>`).join('')}
    ${difs.length ? `<p style="margin-top:10px"><b>Nos seus dias bons você:</b></p><ul class="itens">${difs.map(x => `<li>tem <b>${x.rot.replace(/^\S+\s/, '').toLowerCase()}</b> bem melhor (+${Math.round(x.dif * 100)} pontos)</li>`).join('')}</ul>` : ''}
    <p class="suave">Como a nota é feita: proteína 30% · água 20% · calorias na faixa 15% · como se sentiu 15% · fibra 10% · treino 10% (dia de descanso vale metade). Calorias e sintomas só contam quando foram registrados.</p>
  </section>`;
}

TELAS.dias = ['Meus dias', telaDias];

Object.assign(ACOES, {
  diasPeriodo: el => { periodoDias = +el.dataset.v; render(); },
});
