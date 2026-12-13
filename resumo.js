'use strict';
/* =========================================================
   Evolui — fase 5: resumo semanal, ajustes automáticos e
   relatório para o médico (imprimir / salvar PDF).
   ========================================================= */

const NOMES_SINT = Object.fromEntries(SINTOMAS);
const media = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : null;
const diasEntre = (ini, fim) => { const out = []; for (let d = ini; d <= fim; d = addDias(d, 1)) out.push(d); return out; };
const temComida = d => (typeof itensDia === 'function' && itensDia(d).length) || (db.dias[d]?.prot || []).length;

function mediaPeso(ini, fim) { return media(db.pesos.filter(p => p.data >= ini && p.data <= fim).map(p => p.kg)); }

// ---------- análise de um período ----------
function analisar(ini, fim) {
  const dias = diasEntre(ini, fim), mp = metaProt(), ma = metaAgua();
  const md = typeof metasDieta === 'function' ? metasDieta() : null;
  const comida = dias.filter(temComida);
  const tot = d => typeof totaisDia === 'function' ? totaisDia(d) : { kcal: 0, p: protDia(d), fi: 0 };
  const agua = dias.map(d => db.dias[d]?.agua || 0).filter(v => v > 0);
  const sint = {};
  for (const [k] of SINTOMAS) sint[k] = dias.map(d => db.dias[d]?.sint?.[k]).filter(v => v != null);
  const treinos = db.treinos.filter(t => t.data >= ini && t.data <= fim);
  const dur = diffDias(ini, fim) + 1;
  // peso: média dos últimos 7 dias do período × 7 dias anteriores
  const pFim = mediaPeso(addDias(fim, -6), fim), pIni = mediaPeso(addDias(ini, -7), addDias(ini, -1)) ?? mediaPeso(ini, addDias(ini, 6));
  return {
    ini, fim, dur, mp, ma, md,
    diasComida: comida.length,
    protMed: media(comida.map(d => tot(d).p)),
    protDiasMeta: comida.filter(d => tot(d).p >= mp * 0.9).length,
    kcalMed: media(comida.filter(d => itensDia?.(d).length).map(d => tot(d).kcal)),
    fibraMed: media(comida.filter(d => itensDia?.(d).length).map(d => tot(d).fi)),
    aguaMed: media(agua), diasAgua: agua.length,
    sint, diasSint: dias.filter(d => Object.keys(db.dias[d]?.sint || {}).length).length,
    forca: treinos.filter(t => t.tipo === 'forca' && t.ficha !== 'barra').length,
    cardio: treinos.filter(t => t.tipo !== 'forca'),
    minCardio: treinos.filter(t => t.tipo !== 'forca').reduce((s, t) => s + (t.min || 0), 0),
    doses: db.doses.filter(d => d.data >= ini && d.data <= fim).sort((a, b) => a.data.localeCompare(b.data)),
    pIni, pFim, dPeso: pIni != null && pFim != null ? pFim - pIni : null,
  };
}

function sequenciaProteina() {
  let n = 0, d = protDia() >= metaProt() * 0.9 ? hoje() : addDias(hoje(), -1);
  while (temComida(d) && protDia(d) >= metaProt() * 0.9) { n++; d = addDias(d, -1); }
  return n;
}

// regras de ajuste: o que foi bem × o que ajustar
function avaliarSemana(r) {
  const bem = [], ajustar = [];
  const sem = r.dur / 7;
  if (r.diasComida >= 3) {
    if (r.protMed >= r.mp * 0.9) bem.push(`Proteína em dia: média de ${Math.round(r.protMed)} g (meta ${r.mp} g).`);
    else ajustar.push(`Proteína média de ${Math.round(r.protMed)} g, abaixo da meta de ${r.mp} g. Comece as refeições pela proteína e use lanches prontos (iogurte proteico, atum, ovo, whey).`);
  } else ajustar.push('Poucos dias com comida registrada. Registrar pelo menos a proteína ajuda o app a te orientar.');
  if (r.md && r.kcalMed != null) {
    if (r.kcalMed < r.md.piso * 0.8) ajustar.push(`Calorias médias de ${Math.round(r.kcalMed)} kcal, abaixo do mínimo (~${r.md.piso}). Comer pouco demais acelera a perda de músculo; converse com o médico/nutricionista.`);
    else if (r.kcalMed > r.md.kcal * 1.15) ajustar.push(`Calorias médias de ${Math.round(r.kcalMed)} kcal, acima da meta de ${r.md.kcal}.`);
    else bem.push(`Calorias dentro da faixa (média ${Math.round(r.kcalMed)} kcal).`);
  }
  if (r.fibraMed != null && r.md && r.fibraMed < r.md.fibra * 0.6) ajustar.push(`Fibra baixa (média ${Math.round(r.fibraMed)} g de ${r.md.fibra} g). Feijão, aveia, chia, frutas e verduras ajudam o intestino.`);
  if (r.aguaMed != null) {
    if (r.aguaMed >= r.ma * 0.85) bem.push(`Hidratação boa: média de ${num(r.aguaMed / 1000)} L por dia.`);
    else ajustar.push(`Água média de ${num(r.aguaMed / 1000)} L, a meta é ${num(r.ma / 1000)} L. O Mounjaro reduz a sede: beba aos goles ao longo do dia.`);
  }
  if (r.forca >= 3 * sem - 0.5) bem.push(`${r.forca} treino(s) de força: é isso que protege seus músculos.`);
  else ajustar.push(`Só ${r.forca} treino(s) de força. O ideal são 3 por semana para não perder músculo junto com a gordura.`);
  if (r.cardio.length >= 2 * sem) bem.push(`${r.cardio.length} sessão(ões) de cardio (${Math.round(r.minCardio)} min).`);
  if (r.dPeso != null) {
    const pct = -r.dPeso / r.pIni * 100 / sem;
    if (pct > 1.5) ajustar.push(`Perda rápida: ${num(-r.dPeso)} kg (${num(pct)}% por semana). Reforce proteína e força; comente com o médico.`);
    else if (r.dPeso < -0.1) bem.push(`Peso descendo em ritmo saudável: ${num(r.dPeso)} kg.`);
    else if (sem <= 1.5) bem.push('Peso estável nesta semana. Normal oscilar; olhe a tendência de várias semanas.');
  }
  const enj = media(r.sint.enjoo), intes = media(r.sint.intestino);
  if (enj != null && enj >= 2.5) ajustar.push(`Enjoo médio ${num(enj)}/5. Refeições menores, menos gordura e comer devagar. Se atrapalhar a alimentação, fale com o médico.`);
  if (intes != null && intes >= 2.5) ajustar.push(`Intestino preso frequente (${num(intes)}/5). Mais água e fibra; se passar de 3 dias sem evacuar, avise o médico.`);
  const seq = sequenciaProteina();
  if (seq >= 3) bem.push(`🔥 ${seq} dias seguidos batendo a proteína!`);
  return { bem, ajustar };
}

// ---------- card na tela Hoje ----------
function cardResumoSemana() {
  const fim = hoje(), ini = addDias(fim, -6), r = analisar(ini, fim);
  const temDados = r.diasComida || r.diasAgua || r.diasSint || r.forca || r.cardio.length || db.pesos.some(p => p.data >= ini);
  if (!temDados) return '';
  const { bem, ajustar } = avaliarSemana(r);
  return `<section class="card"><h2>📊 Últimos 7 dias</h2>
    <div class="stats">
      <div><b>${r.protMed != null ? Math.round(r.protMed) : '–'}</b><span>prot. média (g)</span></div>
      <div><b>${r.forca}+${r.cardio.length}</b><span>força + cardio</span></div>
      <div><b>${r.dPeso != null ? sinal(r.dPeso) : '–'}</b><span>peso (kg)</span></div>
    </div>
    ${bem.length ? `<p style="margin-top:10px"><b>✅ Foi bem</b></p><ul class="itens">${bem.slice(0, 4).map(x => `<li>${x}</li>`).join('')}</ul>` : ''}
    ${ajustar.length ? `<p><b>🔧 Ajustar</b></p><ul class="itens">${ajustar.slice(0, 4).map(x => `<li>${x}</li>`).join('')}</ul>` : ''}
  </section>`;
}

// ---------- relatório para o médico ----------
let periodoRel = 30;

function telaRelatorio() {
  const p = db.perfil, fim = hoje();
  const primeiro = [db.pesos[0]?.data, dosesOrd()[0]?.data, ...Object.keys(db.dias)].filter(Boolean).sort()[0] || fim;
  const ini = periodoRel ? addDias(fim, -(periodoRel - 1)) : primeiro;
  const r = analisar(ini, fim);
  const pesos = pesosOrd().filter(x => x.data >= ini);
  const avs = (typeof avalsOrd === 'function' ? avalsOrd() : []).filter(a => a.data >= ini);
  const alt = p.altura;
  const pa = pesoAtual();

  // sintomas por semana
  const semanas = [];
  for (let s = inicioSemana(ini); s <= fim; s = addDias(s, 7)) {
    const ds = diasEntre(s < ini ? ini : s, addDias(s, 6) > fim ? fim : addDias(s, 6));
    const linha = { s: ds[0], v: {} };
    for (const [k] of SINTOMAS) linha.v[k] = media(ds.map(d => db.dias[d]?.sint?.[k]).filter(v => v != null));
    if (Object.values(linha.v).some(v => v != null)) semanas.push(linha);
  }
  const sintUsados = SINTOMAS.filter(([k]) => semanas.some(s => s.v[k] != null));
  const graves = diasEntre(ini, fim).filter(d => { const s = db.dias[d]?.sint || {}; return (s.vomito || 0) >= 3 || (s.diarreia || 0) >= 4 || (s.tontura || 0) >= 4; });
  const intervalos = r.doses.slice(1).map((d, i) => diffDias(r.doses[i].data, d.data));

  return `
  <div class="chips nao-imprimir">
    ${[[30, '30 dias'], [60, '60 dias'], [90, '90 dias'], [0, 'Tudo']].map(([v, n]) => `<button class="chip ${periodoRel === v ? 'on' : ''}" data-acao="relPeriodo" data-v="${v}">${n}</button>`).join('')}
  </div>

  <section class="card rel">
    <h2>Relatório de acompanhamento</h2>
    <p><b>${esc(p.nome || 'Paciente')}</b>${p.idade ? ` · ${p.idade} anos` : ''} · ${p.sexo === 'F' ? 'feminino' : 'masculino'}${alt ? ` · ${alt} cm` : ''}</p>
    <p class="suave">Período: ${fmtData(ini)}/${ini.slice(0, 4)} a ${fmtData(fim)}/${fim.slice(0, 4)} (${r.dur} dias) · gerado em ${fmtData(hoje())}. Dados registrados pelo próprio paciente no app Evolui.</p>
  </section>

  <section class="card rel"><h2>💉 Tirzepatida (Mounjaro)</h2>
    <p class="suave">Aplicação: ${p.mjModo === 'ui' ? `seringa de ${p.mjSeringa} UI · frasco ${p.mjConc ? `${num(p.mjConc)} mg/mL` : '(concentração não informada)'}` : 'caneta (mg)'}</p>
    ${r.doses.length ? `<table class="tab"><tr><th>Data</th><th>Dose</th><th>Local</th></tr>
      ${r.doses.map(d => `<tr><td>${fmtData(d.data)}</td><td>${fmtDose(d)}</td><td>${esc(d.local)}</td></tr>`).join('')}</table>
      <p class="suave">${r.doses.length} aplicação(ões)${intervalos.length ? ` · intervalo médio ${num(media(intervalos))} dias (mín. ${Math.min(...intervalos)}, máx. ${Math.max(...intervalos)})` : ''}.</p>`
      : '<p class="suave">Nenhuma aplicação registrada no período.</p>'}
  </section>

  <section class="card rel grafico"><h2>⚖️ Peso</h2>
    ${pesos.length ? `<div class="stats">
      <div><b>${num(pesos[0].kg)}</b><span>início (${fmtData(pesos[0].data)})</span></div>
      <div><b>${num(pesos.at(-1).kg)}</b><span>atual (${fmtData(pesos.at(-1).data)})</span></div>
      <div><b>${sinal(pesos.at(-1).kg - pesos[0].kg)}</b><span>variação (kg)</span></div>
    </div>${alt && pa ? `<p class="suave">IMC atual: ${num(pa / (alt / 100) ** 2)}</p>` : ''}${grafico(pesos)}` : '<p class="suave">Sem pesagens no período.</p>'}
  </section>

  ${avs.length ? `<section class="card rel"><h2>📏 Composição corporal</h2>
    <table class="tab"><tr><th>Data</th><th>Peso</th><th>% gord.</th><th>M. gorda</th><th>M. magra</th><th>Cintura</th></tr>
    ${avs.map(a => { const c = calcular(a); return `<tr><td>${fmtData(a.data)}</td><td>${num(a.peso)}</td><td>${c.pct != null ? num(c.pct) + '%' : '–'}</td><td>${c.mg != null ? num(c.mg) : '–'}</td><td>${c.mm != null ? num(c.mm) : '–'}</td><td>${a.circ?.cintura ? num(a.circ.cintura) : '–'}</td></tr>`; }).join('')}
    </table><p class="suave">Protocolo: ${avs.map(a => PROTOCOLOS[calcular(a).principal]?.nome).filter(Boolean).filter((v, i, s) => s.indexOf(v) === i).join(', ') || '–'}.</p></section>` : ''}

  <section class="card rel"><h2>🩺 Sintomas <small>média semanal, 0 a 5</small></h2>
    ${semanas.length ? `<div class="rolar"><table class="tab"><tr><th>Semana</th>${sintUsados.map(([, n]) => `<th>${n}</th>`).join('')}</tr>
      ${semanas.map(s => `<tr><td>${fmtData(s.s)}</td>${sintUsados.map(([k]) => `<td>${s.v[k] != null ? num(s.v[k]) : '–'}</td>`).join('')}</tr>`).join('')}</table></div>
      <p class="suave">Registrado em ${r.diasSint} de ${r.dur} dias.${graves.length ? ` <b>Dias com sintoma forte (vômito ≥3, diarreia ≥4 ou tontura ≥4): ${graves.map(fmtData).join(', ')}.</b>` : ''}</p>`
      : '<p class="suave">Sem sintomas registrados.</p>'}
  </section>

  <section class="card rel"><h2>🍽️ Alimentação e hidratação <small>médias por dia</small></h2>
    <table class="tab">
      <tr><td>Proteína</td><td>${r.protMed != null ? `${Math.round(r.protMed)} g` : '–'}</td><td class="suave">meta ${r.mp} g · bateu em ${r.protDiasMeta} de ${r.diasComida} dias</td></tr>
      <tr><td>Calorias</td><td>${r.kcalMed != null ? `${Math.round(r.kcalMed)} kcal` : '–'}</td><td class="suave">${r.md ? `meta ${r.md.kcal} · basal ~${r.md.tmb}` : ''}</td></tr>
      <tr><td>Fibra</td><td>${r.fibraMed != null ? `${Math.round(r.fibraMed)} g` : '–'}</td><td class="suave">${r.md ? `meta ${r.md.fibra} g` : ''}</td></tr>
      <tr><td>Água</td><td>${r.aguaMed != null ? `${num(r.aguaMed / 1000)} L` : '–'}</td><td class="suave">meta ${num(r.ma / 1000)} L</td></tr>
    </table>
    <p class="suave">Comida registrada em ${r.diasComida} de ${r.dur} dias.</p>
  </section>

  <section class="card rel"><h2>🏋️ Atividade física</h2>
    <p>${r.forca} treino(s) de força · ${r.cardio.length} de cardio (${Math.round(r.minCardio)} min) · média de ${num((r.forca + r.cardio.length) / (r.dur / 7))} treinos por semana.</p>
  </section>

  <section class="card rel"><h2>📝 Observações e dúvidas para a consulta</h2>
    <textarea id="relNotas" class="nao-imprimir" rows="4" placeholder="Ex.: posso subir a dose? O enjoo no dia 2 é normal?">${esc(p.notasMedico || '')}</textarea>
    <p class="so-imprimir">${esc(p.notasMedico || '—').replace(/\n/g, '<br>')}</p>
  </section>

  <div class="linha nao-imprimir">
    <button class="btn fantasma" data-ir="mounjaro">← Voltar</button>
    <button class="btn azul" data-acao="relImprimir">🖨️ Salvar PDF / imprimir</button>
  </div>
  <p class="suave nao-imprimir">No celular: toque em “Salvar PDF”, depois escolha “Salvar como PDF” na impressora. Aí é só mandar no WhatsApp ou levar na consulta.</p>`;
}

TELAS.relatorio = ['Relatório', telaRelatorio];

Object.assign(ACOES, {
  relPeriodo: el => { periodoRel = +el.dataset.v; render(); },
  relImprimir: () => {
    const n = $('#relNotas'); if (n) { db.perfil.notasMedico = n.value; salvar(); render(); }
    setTimeout(() => window.print(), 100);
  },
});
document.addEventListener('change', e => {
  if (e.target.id === 'relNotas') { db.perfil.notasMedico = e.target.value; salvar(); }
});
