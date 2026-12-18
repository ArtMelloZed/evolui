'use strict';
/* =========================================================
   Evolui — Treino do dia montado na hora
   Como um personal: escolhe os padrões de movimento (agachar,
   dobrar o quadril, empurrar, puxar, core…) conforme o que
   está recuperado, as dores, o sono, os sintomas, o objetivo,
   a composição corporal, o equipamento e o que a pessoa pediu
   (foco, tempo, intensidade). Gera 2 opções diferentes.
   ========================================================= */

// ---------- exercícios extras ----------
Object.assign(EXERCICIOS, {
  bulgaro: { nome: 'Agachamento búlgaro', grupo: 'Pernas', onde: 'ca', halter: true, cada: true, faixa: [8, 12], series: 3, desc: 75,
    como: 'Pé de trás apoiado numa cadeira ou sofá, pé da frente uns 60 cm à frente. Desça reto até o joelho de trás quase encostar no chão e suba empurrando com o calcanhar da frente. Segure o halter junto ao peito.' },
  elevacaoLateral: { nome: 'Elevação lateral', grupo: 'Ombros', onde: 'ca', halter: true, cada: true, iso: true, faixa: [12, 15], series: 3, desc: 45,
    como: 'Em pé, halter ao lado do corpo, cotovelo levemente dobrado. Suba o braço para o lado até a altura do ombro, sem balançar o tronco, e desça devagar.' },
  pranchaLateral: { nome: 'Prancha lateral', grupo: 'Abdômen', onde: 'ca', seg: true, cada: true, faixa: [15, 40], series: 3, desc: 45,
    como: 'Deitado de lado, apoie o antebraço embaixo do ombro e levante o quadril, corpo reto. Mais fácil: joelhos dobrados no chão. Faça os dois lados.' },
});
if (typeof MOV !== 'undefined') MOV.bulgaro = { dur: 2.6, props: ['halter'], estatico: '<rect x="40" y="128" width="44" height="7" rx="2"/><path d="M46,135 v37 M78,135 v37"/>', k: [
  { q: [106, 100], t: 6, m: { s: [10, 16] }, p: [130, 169], pt: [70, 128], dpt: 'b', fpt: [-0.4, 0.9] },
  { q: [102, 126], t: 14, m: { s: [10, 16] }, p: [134, 169], pt: [70, 128], dpt: 'b', fpt: [-0.4, 0.9] }] };

// padrão de movimento de cada exercício
const PADRAO = {
  goblet: 'agachar', agacha: 'agachar', sentaLevanta: 'agachar', legpress: 'agachar', agachBarra: 'agachar',
  avanco: 'unilateral', bulgaro: 'unilateral',
  terra: 'quadril', stiff: 'quadril', ponte: 'gluteo', flexora: 'posterior', extensora: 'quadriceps', panturrilha: 'panturrilha',
  flexao: 'empurrar', supino: 'empurrar', supinoInc: 'empurrar', ombro: 'empurrarV', elevacaoLateral: 'ombroIso',
  remada: 'puxar', remadaCurvada: 'puxar', remadaBaixa: 'puxar', puxada: 'puxarV', superman: 'lombar',
  rosca: 'biceps', roscaBarra: 'biceps', triceps: 'triceps', tricepsPulley: 'triceps',
  prancha: 'core', abdominal: 'core', pranchaLateral: 'core',
};
const IMPACTO_JOELHO = new Set(['avanco', 'bulgaro', 'agachBarra']);
// sequência de "vagas" de cada foco (a ordem importa: grandes primeiro)
const MOLDES = {
  corpo:    { nome: 'Corpo todo', vagas: ['agachar', 'empurrar', 'puxar', 'quadril', 'core', 'unilateral', 'empurrarV', 'puxar', 'triceps', 'biceps', 'panturrilha'] },
  superior: { nome: 'Superior', vagas: ['empurrar', 'puxar', 'empurrarV', 'puxarV|puxar', 'ombroIso', 'biceps', 'triceps', 'core', 'empurrar'] },
  inferior: { nome: 'Inferior', vagas: ['agachar', 'quadril', 'unilateral', 'gluteo', 'posterior|quadriceps', 'panturrilha', 'core', 'lombar'] },
  core:     { nome: 'Abdômen e core', vagas: ['core', 'lombar', 'gluteo', 'core', 'agachar', 'puxar', 'core'] },
};
const FOCOS = [['auto', '✨ Automático'], ['corpo', '🧍 Corpo todo'], ['superior', '💪 Superior'], ['inferior', '🦵 Inferior'], ['core', '🎯 Abdômen e core']];
const TEMPOS = [20, 30, 45, 60];
const INTENS = [['auto', 'Automática'], ['leve', '🌿 Leve'], ['forte', '🔥 Forte']];

const desejoDia = () => ({ foco: 'auto', int: 'auto', tempo: db.perfil.tempoTreino || 40, ...(db.dias[hoje()]?.desejo || {}) });

// ---------- recuperação de cada grupo ----------
function recuperacao() {
  const agora = Date.now(), r = {}, semana = {};
  for (const t of db.treinos) {
    if (t.tipo !== 'forca' || !t.ex) continue;
    const h = (agora - (t.ts || parse(t.data).getTime())) / 3.6e6;
    for (const [id, x] of Object.entries(t.ex)) {
      const g = EXERCICIOS[id]?.grupo; if (!g) continue;
      if (r[g] == null || h < r[g]) r[g] = h;
      if (h <= 7 * 24) semana[g] = (semana[g] || 0) + (x.series?.length || 0);
    }
  }
  return { horas: r, semana, cansado: g => r[g] != null && r[g] < 40 };
}

// ---------- escolher um exercício para a vaga ----------
const hashG = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
function escolher(vaga, ctx, usados, semente) {
  const l = ctx.local === 'academia' ? 'a' : 'c';
  const ultimos = treinosOrd().filter(t => t.tipo === 'forca' && t.ex).slice(-2).map(t => Object.keys(t.ex));
  let melhor = null, nota = -1e9;
  for (const pad of vaga.split('|')) {
    for (const [id, e] of Object.entries(EXERCICIOS)) {
      if (PADRAO[id] !== pad || !e.onde.includes(l) || usados.has(id)) continue;
      if (ctx.tirar.has(e.grupo)) continue;
      if (ctx.auto && ctx.cansado(e.grupo) && e.grupo !== 'Abdômen') continue; // no automático, músculo cansado descansa
      if (ctx.leve && IMPACTO_JOELHO.has(id)) continue;
      if (id === 'sentaLevanta' && !ctx.leve && ctx.local !== 'academia' && nivelEx('flexao') >= 2) continue; // já passou dessa fase
      let n = (hashG(semente + id) % 100) / 40;                   // variedade
      if (ultimos.at(-1)?.includes(id)) n -= 2.5;                  // fez no último treino
      if (ultimos.at(-2)?.includes(id)) n -= 1;
      if (ctx.cansado(e.grupo)) n -= 3;
      if (ctx.leve && id === 'sentaLevanta') n += 2;
      if (ctx.massaBaixa && !e.iso) n += 0.5;                      // prioriza multiarticulares
      if (e.halter && ctx.local !== 'academia' && db.perfil.halterKg < 6 && pad === 'agachar') n -= 1;
      if (n > nota) { nota = n; melhor = id; }
    }
    if (melhor) break; // primeira alternativa da vaga que existir
  }
  return melhor;
}

// minutos estimados
const minEx = (series, desc) => series * (35 + desc) / 60 + 0.6;

// ---------- montar 1 treino ----------
function montarTreino(foco, formato, ctx, semente) {
  const molde = MOLDES[foco], usados = new Set(), lista = [];
  let vagas = [...molde.vagas];
  // prioridades
  if (ctx.regiao === 'tronco' && foco !== 'core') { vagas = vagas.filter(v => v !== 'core'); vagas.splice(Math.min(3, vagas.length), 0, 'core'); }
  if (ctx.regiao === 'pernas' && foco === 'corpo') { vagas = vagas.filter(v => v !== 'unilateral'); vagas.splice(2, 0, 'unilateral'); }
  const tempoUtil = Math.max(12, ctx.tempo - 5); // 5 min de aquecimento
  const circ = formato === 'circuito';
  const rounds = circ ? clamp(3 + ctx.ajSeries, 2, 4) : 0;
  let gasto = 0;
  for (const v of vagas) {
    const id = escolher(v, ctx, usados, semente + v + lista.length);
    if (!id) continue;
    const e = EXERCICIOS[id];
    let series = seriesEx(id, ctx.pl);
    series = Math.max(Math.min(2, series), series + ctx.ajSeries - (ctx.menos.has(e.grupo) ? 1 : 0));
    const desc = descEx(id, ctx.pl) + ctx.ajDesc;
    const custo = circ ? rounds * (45 + 15) / 60 + rounds * 0.3 : minEx(series, desc);
    if (lista.length >= 3 && gasto + custo > tempoUtil) break;
    usados.add(id); gasto += custo;
    lista.push({ id, series: circ ? rounds : series, faixa: circ ? (e.seg ? [20, 40] : [10, 15]) : faixaEx(id, ctx.pl), desc: circ ? 15 : desc });
    if (lista.length >= (ctx.ajSeries < 0 ? 5 : circ ? 7 : 8)) break; // dia de volume reduzido: menos exercícios também
  }
  if (circ) gasto += (rounds - 1) * 1.5;
  return { foco, formato, nome: `${circ ? '🔥 Circuito' : '💪 Força'} · ${molde.nome}`, ex: lista, min: Math.round(gasto + 5) };
}

// ---------- as 2 opções do dia ----------
function gerarTreinos(ds = hoje()) {
  const pl = planoTreino(), aj = ajusteDia(ds), des = desejoDia(), rec = recuperacao();
  const ctx = {
    pl, local: pl.local, leve: pl.leve || diaLeve() || des.int === 'leve', massaBaixa: pl.massaBaixa, regiao: pl.regiao,
    tirar: aj.tirar, menos: aj.menos, cansado: rec.cansado,
    ajSeries: aj.global + (des.int === 'leve' ? -1 : des.int === 'forte' && !aj.global && !aj.tirar.size ? 1 : 0),
    ajDesc: aj.desc + (des.int === 'forte' ? -15 : 0), tempo: des.tempo, auto: des.foco === 'auto',
  };
  const pernasOk = !rec.cansado('Pernas') && !aj.tirar.has('Pernas');
  const supOk = !(rec.cansado('Peito') && rec.cansado('Costas')) && !(aj.tirar.has('Peito') && aj.tirar.has('Costas'));
  const motivos = [];
  // foco automático: o que está recuperado e o que menos treinou na semana
  let foco = des.foco, descansado = true;
  if (foco === 'auto') {
    const sP = rec.semana.Pernas || 0, sS = (rec.semana.Peito || 0) + (rec.semana.Costas || 0);
    if (pernasOk && supOk) foco = pl.obj === 'ganhar' ? (sP <= sS / 2 ? 'inferior' : 'superior') : 'corpo';
    else if (pernasOk) { foco = 'inferior'; motivos.push('Superior ainda em recuperação → hoje é perna.'); }
    else if (supOk) { foco = 'superior'; motivos.push(`${aj.tirar.has('Pernas') ? 'Pernas com dor' : 'Pernas treinadas há menos de 40 h'} → hoje é superior.`); }
    else { foco = 'core'; descansado = false; motivos.push('Os grandes grupos ainda estão se recuperando → treino leve de core.'); }
  }
  // 2ª opção: circuito para quem quer perder gordura; senão outro foco/variação
  let foco2 = foco, formato2 = 'forca';
  if (pl.obj.startsWith('perder') && !ctx.leve) formato2 = 'circuito';
  else if (foco === 'corpo') foco2 = pl.regiao === 'pernas' || (rec.semana.Pernas || 0) < ((rec.semana.Peito || 0) + (rec.semana.Costas || 0)) / 2 ? 'inferior' : 'superior';
  else if (foco === 'superior' && pernasOk) foco2 = 'corpo';
  else if (foco === 'inferior' && supOk) foco2 = 'corpo';
  const troca = db.dias[ds]?.trocaTreino || 0, sem = `${ds}:${troca}:`;
  const op1 = montarTreino(foco, 'forca', ctx, sem + 'a');
  const op2 = montarTreino(foco2, formato2, ctx, sem + 'b');
  op1.porque = [...motivos, ...porqueTreino(op1, ctx, pl)];
  op2.porque = porqueTreino(op2, ctx, pl);
  return { ops: [op1, op2], descansado, ctx, des, rec };
}
function porqueTreino(op, ctx, pl) {
  const m = [];
  if (op.formato === 'circuito') m.push(`Circuito: 1 série de cada, em sequência, com 15 s entre exercícios e 1 min entre as voltas. Gasta mais em menos tempo, bom para ${pl.obj === 'perderRapido' ? 'perder rápido' : 'perder gordura'}.`);
  else m.push(`${ctx.pl.series} séries de ${ctx.pl.faixa[0]} a ${ctx.pl.faixa[1]}, descanso de ${ctx.pl.desc + ctx.ajDesc} s: ${pl.obj === 'ganhar' ? 'hipertrofia' : ctx.massaBaixa ? 'construir massa magra' : 'segurar o músculo enquanto perde gordura'}.`);
  if (ctx.regiao === 'tronco') m.push('Core no meio do treino por causa da gordura na barriga.');
  if (ctx.tirar.size) m.push(`Sem ${[...ctx.tirar].join(', ').toLowerCase()} por causa da dor.`);
  if (ctx.leve) m.push('Sem exercícios de impacto no joelho hoje.');
  if (ctx.ajSeries < 0) m.push('Volume reduzido (sono, sintomas, comida ou intensidade escolhida).');
  if (ctx.ajSeries > 0) m.push('Intensidade forte: +1 série e descanso menor.');
  return m;
}

// ---------- tela ----------
function linhaEx(x) {
  const e = EXERCICIOS[x.id];
  return `<li><b>${x.series}×</b> ${e.nome} <span class="suave">${x.faixa[0]}–${x.faixa[1]}${e.seg ? ' s' : ''}${e.cada ? ' cada lado' : ''}</span></li>`;
}
function cardTreinosDia() {
  const G = gerarTreinos(), des = G.des;
  const chip = (acao, v, atual, txt) => `<button class="chip ${v === atual ? 'on' : ''}" data-acao="${acao}" data-v="${v}">${txt}</button>`;
  return `<section class="card"><h2>💪 Treino de força de hoje <small>montado para você</small></h2>
    <p class="suave" style="margin:0 0 4px">Foco</p>
    <div class="chips">${FOCOS.map(([k, t]) => chip('tdFoco', k, des.foco, t)).join('')}</div>
    <p class="suave" style="margin:8px 0 4px">Tempo</p>
    <div class="chips">${TEMPOS.map(t => chip('tdTempo', String(t), String(des.tempo), `${t} min`)).join('')}</div>
    <p class="suave" style="margin:8px 0 4px">Intensidade</p>
    <div class="chips">${INTENS.map(([k, t]) => chip('tdInt', k, des.int, t)).join('')}</div>
    ${G.ops.map((op, j) => `<div class="opcao">
      <div class="opcao-tit"><b>Opção ${j + 1} · ${op.nome}</b><span class="selo azul">~${op.min} min</span></div>
      <ul>${op.ex.map(linhaEx).join('')}</ul>
      ${op.porque.length ? `<details><summary class="suave">Por que esse treino</summary><ul class="rel">${op.porque.map(t => `<li>${t}</li>`).join('')}</ul></details>` : ''}
      <button class="btn largo" style="margin-top:8px" data-acao="iniciarGerado" data-j="${j}">Começar opção ${j + 1}</button>
    </div>`).join('')}
    <div class="chips" style="margin-top:10px"><button class="chip" data-acao="tdTrocar">🔄 Trocar exercícios</button></div>
    <p class="suave">Comece com 5 min de aquecimento (marcha, polichinelo leve ou corda devagar). O treino muda todo dia conforme sua recuperação, dores, sono, sintomas, avaliação e o que você escolher aqui.</p>
  </section>`;
}

function iniciarGerado(j) {
  if (db.sessao && !confirm('Já tem um treino em andamento. Descartar e começar outro?')) return;
  const op = gerarTreinos().ops[j];
  if (!op?.ex.length) return toast('Não consegui montar um treino com as restrições de hoje.');
  const ex = {};
  for (const x of op.ex) ex[x.id] = { nivel: EXERCICIOS[x.id].niveis ? nivelEx(x.id) : undefined, series: novasSeries(x.series), faixa: x.faixa, desc: x.desc,
    kg: usaCarga(x.id) ? (ultimoComEx(x.id)?.ex[x.id].kg ?? '') : undefined };
  db.sessao = { ficha: 'gen', nome: op.nome.replace(/^\S+\s/, ''), circuito: op.formato === 'circuito', data: hoje(), ini: Date.now(), ex };
  salvar(); irPara('treino');
}

const mudarDesejo = (k, v) => { const d = dia(hoje()); d.desejo = { ...(d.desejo || {}), [k]: v }; if (k === 'tempo') db.perfil.tempoTreino = v; salvar(); render(); };
Object.assign(ACOES, {
  tdFoco: el => mudarDesejo('foco', el.dataset.v),
  tdTempo: el => mudarDesejo('tempo', +el.dataset.v),
  tdInt: el => mudarDesejo('int', el.dataset.v),
  tdTrocar: () => { const d = dia(hoje()); d.trocaTreino = (d.trocaTreino || 0) + 1; salvar(); render(); },
  iniciarGerado: el => iniciarGerado(+el.dataset.j),
});
