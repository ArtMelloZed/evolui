'use strict';
/* =========================================================
   Evolui — Saúde: dor muscular (dor de treino × possível
   lesão) e sono. Fica no card "Como estou hoje" e ajusta a
   sugestão de treino, o cardápio e o Coach.
   ========================================================= */

const REGIOES_DOR = ['Coxas', 'Panturrilha', 'Glúteos', 'Lombar', 'Costas', 'Peito', 'Ombros', 'Braços', 'Abdômen', 'Joelho', 'Outra'];
const TIPOS_DOR = [
  ['treino', '😣 Dolorido/rígido, no músculo todo'],
  ['aguda', '⚡ Pontada ou fisgada num ponto'],
  ['articulacao', '🦴 Na articulação (joelho, ombro…)'],
  ['caibra', '🌀 Câimbra'],
  ['inchaco', '🟣 Inchaço ou roxo'],
];
const QUANDO_DOR = [['depois', '1 a 2 dias depois do treino'], ['durante', 'Começou durante o treino'], ['semTreino', 'Sem ter treinado']];
const HORAS_SONO = [4, 5, 6, 7, 8, 9];

// treinos de força recentes (para saber se a dor combina com treino)
function treinoRecente(ds, dias = 3) {
  return db.treinos.filter(t => t.data < ds && diffDias(t.data, ds) <= dias || (t.data === ds && dias === 0)).sort((a, b) => b.data.localeCompare(a.data))[0] || null;
}
// quantos dias seguidos com dor registrada até ds
function diasSeguidosDor(ds) {
  let n = 0;
  for (let d = ds; (db.dias[d]?.dor?.n || 0) > 0; d = addDias(d, -1)) n++;
  return n;
}

// classifica a dor: ok · normal · atencao · perigo
function avaliarDor(ds = dSel()) {
  const x = db.dias[ds] || {}, dor = x.dor;
  if (!dor || !dor.n) return null;
  const regs = dor.reg || [], tipo = dor.tipo, quando = dor.quando, n = dor.n;
  const tr = treinoRecente(ds), seguidos = diasSeguidosDor(ds), sono = x.sono;
  const r = { nivel: 'normal', titulo: '', dicas: [], leve: false, regs };
  const dicasGerais = ['💧 Beba água: com o Mounjaro é mais fácil desidratar, e a desidratação piora dor e câimbra.'];
  if (sono && sono < 6) dicasGerais.push('😴 Você dormiu pouco: é no sono que o músculo se recupera. Tente dormir 7 h ou mais.');

  if (dor.urina && n >= 3) {
    r.nivel = 'perigo'; r.leve = true;
    r.titulo = '🚨 Dor muscular forte com urina escura (cor de chá ou de coca) pode ser <b>rabdomiólise</b>, uma quebra muscular que pode afetar os rins. <b>Procure atendimento hoje.</b>';
    r.dicas = ['Não treine até ser avaliado.', 'Beba água enquanto procura atendimento.'];
    return r;
  }
  if (tipo === 'inchaco' && regs.includes('Panturrilha') && quando === 'semTreino') {
    r.nivel = 'perigo'; r.leve = true;
    r.titulo = '🚨 Panturrilha inchada, quente e doída sem pancada nem treino pode ser <b>trombose</b>. <b>Procure atendimento.</b>';
    return r;
  }
  if (tipo === 'inchaco') {
    r.nivel = 'atencao'; r.leve = true;
    r.titulo = '⚠️ Inchaço ou roxo sugere <b>lesão</b> (estiramento ou pancada), não dor de treino comum.';
    r.dicas = ['Gelo (enrolado num pano) por 15 a 20 min, algumas vezes ao dia, nas primeiras 48 h.', 'Descanse a região: nada de treino nela.', 'Se não conseguir apoiar ou mexer, ou se piorar, procure um médico.'];
  } else if (tipo === 'aguda') {
    r.nivel = 'atencao'; r.leve = true;
    r.titulo = `⚠️ Pontada ${quando === 'durante' ? 'que começou durante o treino' : 'localizada'} pode ser um <b>estiramento</b>.`;
    r.dicas = ['Não treine essa região por 3 a 5 dias; o resto do corpo pode treinar.', 'Gelo nas primeiras 48 h.', 'Volte aos poucos, só quando o movimento não doer.', 'Se não melhorar em 1 semana, procure médico ou fisioterapeuta.'];
  } else if (tipo === 'articulacao') {
    r.nivel = 'atencao'; r.leve = true;
    r.titulo = '⚠️ Dor na <b>articulação</b> não é dor de treino normal: pode ser sobrecarga ou execução errada.';
    r.dicas = ['Evite carga e impacto nessa articulação (pulos, corda, agachamento fundo).', 'Revise a execução nas animações da aba Treino.', 'Se durar mais de 1 semana ou inchar, procure ortopedista ou fisioterapeuta.'];
  } else if (tipo === 'caibra') {
    r.nivel = n >= 4 ? 'atencao' : 'normal';
    r.titulo = '🌀 Câimbra costuma vir de desidratação, perda de sais (vômito/diarreia) ou cansaço do músculo.';
    r.dicas = ['Alongue devagar o músculo na hora da câimbra.', 'Água ao longo do dia; se teve vômito/diarreia, soro de reidratação.', 'Potássio e magnésio: banana, feijão, abacate, castanhas, folhas escuras.', 'Se for frequente, comente com o médico (pode pedir exame de sais minerais).'];
  } else if (quando === 'semTreino') {
    r.nivel = n >= 3 ? 'atencao' : 'normal';
    r.titulo = '🤔 Dor sem ter treinado pode ser postura, esforço do dia a dia, pancada ou outro motivo.';
    r.dicas = ['Calor local e alongamento leve costumam aliviar.', 'Se vier com febre, fraqueza ou não melhorar em alguns dias, fale com o médico.'];
  } else {
    // dor de treino (DOMS)
    r.titulo = `✅ Parece <b>dor muscular tardia</b> (dor de treino)${tr ? `, combina com o treino de ${nomeDia(tr.data).toLowerCase()} (${rotulo(tr)})` : ''}. É normal de 24 a 72 h depois, principalmente quando começa ou aumenta a carga. Não quer dizer que o treino foi melhor.`;
    r.dicas = ['Movimente-se: caminhada leve e alongamento suave aliviam mais que ficar parado.', 'Bata a meta de proteína hoje: é ela que reconstrói o músculo.',
      n >= 4 ? 'Dor forte: hoje faça só treino leve ou descanse.' : `Pode treinar${regs.length ? ` outras regiões, ou ${regs.join('/').toLowerCase()} com carga mais leve` : ''}, com aquecimento caprichado.`];
    if (n >= 4) r.leve = true;
    if (seguidos >= 5) { r.nivel = 'atencao'; r.dicas.unshift(`⚠️ Já são ${seguidos} dias seguidos de dor. Dor de treino costuma passar em 3 a 5 dias; se continuar, pode ser lesão: procure um fisioterapeuta.`); }
  }
  r.dicas.push(...dicasGerais);
  return r;
}

// usado pelo treino.js: texto do motivo para treino leve (ou '' se não precisa)
function dorPedeLeve(ds = hoje()) {
  const r = avaliarDor(ds);
  if (!r?.leve) return '';
  return r.nivel === 'perigo' ? '🚨 Você marcou um sinal de alerta na dor. Hoje nada de treino: veja o card “Como estou hoje”.'
    : `💪 Você marcou dor${r.regs.length ? ` em ${r.regs.join(', ').toLowerCase()}` : ''} que pede cuidado${r.regs.length ? ': poupe essa região' : ''}.`;
}
// observação curta no card do treino quando a dor é leve/moderada
function notaDorTreino(ds = hoje()) {
  const r = avaliarDor(ds);
  if (!r || r.leve) return '';
  return `<p class="suave">💪 Dor de treino${r.regs.length ? ` em ${r.regs.join(', ').toLowerCase()}` : ''}: aqueça bem${r.regs.length ? ' e use carga mais leve nessa região' : ''}.</p>`;
}

// ---------- bloco no card "Como estou hoje" ----------
function blocoSaude(d) {
  const dor = d.dor || {}, n = dor.n || 0, av = avaliarDor(dSel());
  return `
    <h3 class="grupo">💪 Dor no corpo</h3>
    <div class="escala"><span>Dor muscular</span>${[0, 1, 2, 3, 4, 5].map(v => {
      const on = (dor.n ?? -1) === v;
      return `<button class="${on ? 'on' : ''}" style="${on ? `background:${CORES_ESCALA[v]}` : ''}" data-acao="dorNivel" data-v="${v}">${v}</button>`;
    }).join('')}</div>
    ${n > 0 ? `
      <p class="suave" style="margin:8px 0 4px">Onde?</p>
      <div class="chips">${REGIOES_DOR.map(r => `<button class="chip ${(dor.reg || []).includes(r) ? 'on' : ''}" data-acao="dorReg" data-r="${r}">${r}</button>`).join('')}</div>
      <p class="suave" style="margin:8px 0 4px">Como é a dor?</p>
      <div class="chips">${TIPOS_DOR.map(([k, t]) => `<button class="chip ${dor.tipo === k ? 'on' : ''}" data-acao="dorTipo" data-t="${k}">${t}</button>`).join('')}</div>
      <p class="suave" style="margin:8px 0 4px">Quando começou?</p>
      <div class="chips">${QUANDO_DOR.map(([k, t]) => `<button class="chip ${dor.quando === k ? 'on' : ''}" data-acao="dorQuando" data-q="${k}">${t}</button>`).join('')}
        <button class="chip ${dor.urina ? 'on' : ''}" data-acao="dorUrina">🟤 Urina escura (cor de chá/coca)</button></div>
      ${av ? `<div class="alerta ${av.nivel === 'perigo' ? 'perigo' : av.nivel === 'atencao' ? 'aviso' : 'ok'}" style="margin-top:10px">${av.titulo}
        ${av.dicas.length ? `<ul style="margin:6px 0 0;padding-left:18px">${av.dicas.map(t => `<li>${t}</li>`).join('')}</ul>` : ''}</div>` : ''}
      ${!dor.tipo ? '<p class="suave">Responda “como é a dor” para o app dizer se é dor de treino ou se precisa de cuidado.</p>' : ''}` : ''}

    <h3 class="grupo">😴 Sono da última noite</h3>
    <div class="chips">${HORAS_SONO.map(h => `<button class="chip ${d.sono === h ? 'on' : ''}" data-acao="sono" data-h="${h}">${h === 4 ? '4 h ou menos' : h === 9 ? '9 h ou mais' : `${h} h`}</button>`).join('')}</div>
    ${d.sono && d.sono < 6 ? '<p class="suave">Dormir pouco aumenta a fome, a dor muscular e atrapalha a perda de gordura. Hoje vale um treino mais leve.</p>' : ''}`;
}

// ---------- texto para o Coach ----------
function saudeParaCoach() {
  const d = db.dias[hoje()] || {}, L = [];
  if (d.dor?.n) {
    const av = avaliarDor(hoje());
    L.push(`DOR MUSCULAR HOJE: ${d.dor.n}/5${d.dor.reg?.length ? ` em ${d.dor.reg.join(', ')}` : ''}${d.dor.tipo ? `, tipo ${TIPOS_DOR.find(t => t[0] === d.dor.tipo)[1].replace(/^\S+\s/, '')}` : ''}${d.dor.quando ? `, ${QUANDO_DOR.find(q => q[0] === d.dor.quando)[1].toLowerCase()}` : ''}${d.dor.urina ? ', URINA ESCURA' : ''}. Avaliação do app: ${av ? av.titulo.replace(/<[^>]+>/g, '') : '—'}`);
  }
  if (d.sono) L.push(`SONO: dormiu ~${d.sono} h.`);
  return L.join('\n');
}

// ---------- ações ----------
const dorDia = () => (dia(dSel()).dor ??= {});
Object.assign(ACOES, {
  dorNivel: el => { const d = dia(dSel()), v = +el.dataset.v; if ((d.dor?.n ?? -1) === v) delete d.dor; else { d.dor ??= {}; d.dor.n = v; if (!v) delete d.dor; } salvar(); render(); },
  dorReg: el => { const x = dorDia(), r = el.dataset.r; x.reg ??= []; const i = x.reg.indexOf(r); i >= 0 ? x.reg.splice(i, 1) : x.reg.push(r); salvar(); render(); },
  dorTipo: el => { const x = dorDia(); x.tipo = x.tipo === el.dataset.t ? undefined : el.dataset.t; salvar(); render(); },
  dorQuando: el => { const x = dorDia(); x.quando = x.quando === el.dataset.q ? undefined : el.dataset.q; salvar(); render(); },
  dorUrina: () => { const x = dorDia(); x.urina = !x.urina; salvar(); render(); },
  sono: el => { const d = dia(dSel()), h = +el.dataset.h; d.sono = d.sono === h ? undefined : h; salvar(); render(); },
});
