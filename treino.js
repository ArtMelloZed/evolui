'use strict';
/* =========================================================
   Evolui — fase 2: treino em casa
   (saco de boxe, corda, barra fixa, halter, peso do corpo)
   Usa as funções e o "db" do app.js.
   ========================================================= */

// ---------- catálogo ----------
const EXERCICIOS = {
  goblet:  { nome: 'Agachamento goblet', halter: true, faixa: [8, 15], series: 3, desc: 90,
    como: 'Segure o halter em pé, junto ao peito. Pés na largura dos ombros, desça como se fosse sentar numa cadeira, peito alto, joelhos acompanhando a ponta dos pés.' },
  flexao:  { nome: 'Flexão', faixa: [6, 15], series: 3, desc: 75,
    niveis: ['na parede', 'inclinada (mesa/sofá)', 'com joelho no chão', 'completa', 'pés elevados'],
    como: 'Mãos um pouco mais abertas que os ombros, corpo reto como uma prancha, desça o peito até perto do apoio e empurre de volta.' },
  remada:  { nome: 'Remada unilateral', halter: true, cada: true, faixa: [8, 15], series: 3, desc: 75,
    como: 'Apoie mão e joelho numa cadeira ou sofá, costas retas. Puxe o halter até a cintura levando o cotovelo para trás. Desça devagar.' },
  terra:   { nome: 'Terra romeno', halter: true, faixa: [10, 15], series: 3, desc: 90,
    como: 'Halter na frente das coxas, joelhos levemente dobrados. Leve o quadril para trás descendo o halter rente às pernas, coluna reta, até sentir a parte de trás da coxa. Volte contraindo o glúteo.' },
  prancha: { nome: 'Prancha', seg: true, faixa: [20, 60], series: 3, desc: 60,
    como: 'Antebraços no chão, corpo reto da cabeça ao calcanhar. Contraia abdômen e glúteo; não deixe o quadril cair.' },
  avanco:  { nome: 'Avanço alternado', halter: true, cada: true, faixa: [8, 12], series: 3, desc: 90,
    como: 'Dê um passo à frente e desça até os dois joelhos ficarem perto de 90°. Volte e troque de perna. Pode segurar o halter no peito.' },
  ombro:   { nome: 'Desenvolvimento de ombro', halter: true, cada: true, faixa: [8, 15], series: 3, desc: 75,
    como: 'Sentado ou em pé, halter na altura do ombro. Empurre para cima sem arquear a lombar e desça controlando.' },
  ponte:   { nome: 'Ponte de glúteo', faixa: [12, 20], series: 3, desc: 60,
    como: 'Deitado, joelhos dobrados, pés no chão. Suba o quadril contraindo o glúteo e segure 1 s em cima. Ficou fácil? Ponha o halter no quadril.' },
  rosca:   { nome: 'Rosca bíceps', halter: true, cada: true, faixa: [10, 15], series: 2, desc: 60,
    como: 'Cotovelo colado no corpo, suba o halter sem balançar o tronco e desça devagar.' },
  triceps: { nome: 'Tríceps francês', halter: true, faixa: [10, 15], series: 2, desc: 60,
    como: 'Segure o halter com as duas mãos atrás da cabeça, cotovelos apontando para cima. Estique os braços sem abrir os cotovelos.' },
};
const FICHAS = {
  A: { nome: 'Treino A', ex: ['goblet', 'flexao', 'remada', 'terra', 'prancha'] },
  B: { nome: 'Treino B', ex: ['avanco', 'ombro', 'barra', 'ponte', 'rosca', 'triceps'] },
};
const FASES_BARRA = [
  { nome: 'Pendurado', meta: 30, series: 3, un: 's',
    como: 'Segure a barra com os braços esticados e fique pendurado o máximo que der. Se não aguentar, apoie a ponta dos pés numa cadeira.' },
  { nome: 'Escápula na barra', meta: 10, series: 3, un: 'reps',
    como: 'Pendurado e SEM dobrar o cotovelo, puxe os ombros para baixo (o corpo sobe alguns centímetros) e solte devagar.' },
  { nome: 'Remada invertida', meta: 12, series: 3, un: 'reps',
    como: 'Deite embaixo de uma mesa bem firme, segure a borda e puxe o peito até ela com o corpo reto. Joelhos dobrados deixam mais fácil.' },
  { nome: 'Negativa', meta: 5, series: 3, un: 'reps',
    como: 'Suba com ajuda de uma cadeira até o queixo passar da barra e desça o mais devagar possível (meta: 5 segundos descendo).' },
  { nome: 'Primeira barra!', meta: 1, series: 3, un: 'reps',
    como: 'Pendurado, puxe até o queixo passar da barra. Uma já é vitória!' },
  { nome: 'Barras completas', meta: 5, series: 3, un: 'reps',
    como: 'Barras completas, sem balanço. Meta: 3 séries de 5.' },
];
// boxe: números dos golpes
const GOLPES = { 1: 'jab', 2: 'direto', 3: 'gancho', 4: 'gancho de trás', 5: 'uppercut', 6: 'uppercut de trás', E: 'esquiva', B: 'bloqueio' };
const COMBOS = ['1', '1-1', '1-2', '2', '1-1-2', '1-2-3', '3-2', '1-2-E', '1-B-2', '1-2-3-2', '2-3-2',
  'E-2-3', '1-6-3-2', '5-6', '1-2-5-2', '6-3-2', '1-2-3-E-3', '1-1-2-3-2'];
const PRESETS = [
  { id: 'boxe1', tipo: 'boxe', nome: '🥊 Boxe iniciante', rounds: 3, trab: 120, desc: 60, combos: true },
  { id: 'boxe2', tipo: 'boxe', nome: '🥊 Boxe', rounds: 5, trab: 180, desc: 60, combos: true },
  { id: 'corda1', tipo: 'corda', nome: '🪢 Corda iniciante', rounds: 10, trab: 30, desc: 30 },
  { id: 'corda2', tipo: 'corda', nome: '🪢 Corda intermediária', rounds: 10, trab: 60, desc: 30 },
];
const MET = { boxe: 5.5, corda: 11, caminhada: 3.5, outro: 5 }; // Compendium of Physical Activities
const NOMES_TIPO = { boxe: '🥊 Boxe', corda: '🪢 Corda', caminhada: '🚶 Caminhada', outro: '🏃 Outro' };

const fmtTempo = s => `${Math.floor(s / 60)}:${z(Math.floor(s % 60))}`;
const kcal = (tipo, min) => Math.round((MET[tipo] || 5) * (pesoAtual() || 80) * min / 60);

// ---------- histórico e sugestões ----------
const treinosOrd = () => [...db.treinos].sort((a, b) => a.data.localeCompare(b.data) || a.ts - b.ts);
const ultimoComEx = id => treinosOrd().reverse().find(t => t.ex && t.ex[id]);
const nivelEx = id => db.exNivel[id] ?? 1;
function proximaFicha() {
  const u = treinosOrd().reverse().find(t => t.tipo === 'forca' && FICHAS[t.ficha]);
  return u && u.ficha === 'A' ? 'B' : 'A';
}
const inicioSemana = (d = hoje()) => addDias(d, -((parse(d).getDay() + 6) % 7));
function treinosSemana() { const i = inicioSemana(); return db.treinos.filter(t => t.data >= i && t.data <= addDias(i, 6)); }
function diaLeve() {
  const s = db.dias[hoje()]?.sint || {};
  return (s.enjoo || 0) >= 3 || (s.vomito || 0) >= 2 || (s.tontura || 0) >= 3 || (s.cansaco || 0) >= 4;
}
const presetDe = tipo => db.treinos.filter(t => t.tipo === tipo).length >= 4 ? `${tipo}2` : `${tipo}1`;
function rotulo(t) {
  if (t.tipo === 'forca') return t.ficha === 'barra' ? '🔝 Barra' : `💪 ${FICHAS[t.ficha]?.nome || 'Força'}`;
  return NOMES_TIPO[t.tipo] || t.tipo;
}

function sugestaoHoje() {
  const feitos = db.treinos.filter(t => t.data === hoje());
  if (feitos.length) return { txt: `✅ Já treinou hoje: ${feitos.map(rotulo).join(', ')}. Boa!` };
  if (diaLeve()) return { txt: '😮‍💨 Você marcou sintomas fortes hoje. Prefira algo leve: caminhada curta, alongamento ou corda bem tranquila. Descansar também conta.', acao: 'timer', id: 'corda1', btn: 'Corda leve' };
  const sem = treinosSemana(), forca = sem.filter(t => t.tipo === 'forca' && t.ficha !== 'barra').length;
  const ontemForca = db.treinos.some(t => t.data === addDias(hoje(), -1) && t.tipo === 'forca');
  if (forca < 3 && !ontemForca) {
    const f = proximaFicha();
    return { txt: `💪 Dia de força: <b>${FICHAS[f].nome}</b> (${forca}/3 na semana).`, acao: 'ficha', id: f, btn: `Começar ${FICHAS[f].nome}` };
  }
  const cardio = sem.filter(t => t.tipo === 'boxe' || t.tipo === 'corda');
  if (cardio.length < 3) {
    const tipo = cardio.at(-1)?.tipo === 'boxe' ? 'corda' : 'boxe';
    return { txt: tipo === 'boxe' ? '🥊 Dia de cardio no <b>saco de boxe</b>.' : '🪢 Dia de cardio na <b>corda</b>.', acao: 'timer', id: presetDe(tipo), btn: 'Começar' };
  }
  return { txt: '😴 Semana bem treinada! Hoje pode descansar ou fazer uma caminhada.' };
}

function dica(id) {
  const e = EXERCICIOS[id], u = ultimoComEx(id)?.ex[id];
  if (!u) return 'Primeira vez: vá num ritmo confortável e anote quantas fez.';
  if (e.niveis && u.nivel !== nivelEx(id)) return 'Nível novo: comece com calma.';
  const [mn, mx] = e.faixa, s = u.series;
  if (s.length >= e.series && s.every(v => v >= mx)) {
    if (e.niveis && nivelEx(id) < e.niveis.length - 1) return `🔥 Bateu o topo! Suba para o nível “${e.niveis[nivelEx(id) + 1]}”.`;
    if (e.seg) return '🔥 Bateu o topo! Faça +1 série ou segure mais tempo.';
    if (e.halter) return '🔥 Bateu o topo! Hoje desça em 3 segundos em cada repetição (fica bem mais difícil com o mesmo peso).';
    return '🔥 Bateu o topo! Faça uma série a mais.';
  }
  if (s.some(v => v < mn)) return 'Mantenha e capriche na técnica.';
  return 'Tente +1 repetição em cada série.';
}

function progressoBarra() {
  const f = db.barra.fase, F = FASES_BARRA[f];
  const ok = new Set(db.barra.logs.filter(l => l.fase === f && l.series.length >= F.series && l.series.every(v => v >= F.meta)).map(l => l.data));
  return ok.size;
}

// ---------- telas ----------
function cardTreinoHoje() {
  if (db.sessao) return `<section class="card"><h2>🏋️ Treino em andamento</h2><button class="btn" data-ir="treino">Continuar treino</button></section>`;
  const s = sugestaoHoje();
  return `<section class="card"><h2>🏋️ Treino de hoje</h2><p>${s.txt}</p>
    ${s.acao ? `<button class="btn" data-acao="${s.acao === 'ficha' ? 'iniciarFicha' : 'iniciarPreset'}" data-id="${s.id}">${s.btn}</button>` : ''}</section>`;
}

function cardSemana() {
  const ini = inicioSemana(), sem = treinosSemana();
  const nomes = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  const ic = t => t.tipo === 'forca' ? (t.ficha === 'barra' ? '🔝' : '💪') : (NOMES_TIPO[t.tipo] || '🏃').split(' ')[0];
  const forca = sem.filter(t => t.tipo === 'forca' && t.ficha !== 'barra').length;
  const cardio = sem.filter(t => t.tipo !== 'forca').length;
  return `<section class="card"><h2>📅 Semana <small>💪 ${forca}/3 · ❤️ ${cardio}/3</small></h2>
    <div class="semana">${nomes.map((n, i) => {
      const d = addDias(ini, i), ts = sem.filter(t => t.data === d);
      return `<div class="${d === hoje() ? 'hoje' : ''}"><span>${n}</span><b>${ts.map(ic).join('') || '·'}</b></div>`;
    }).join('')}</div>
    <p class="suave">Plano: 3 dias de força (é o que segura o músculo com o Mounjaro) + 2 a 3 de cardio.</p></section>`;
}

function cardBarraPrograma() {
  const f = db.barra.fase, F = FASES_BARRA[f], p = progressoBarra();
  return `<section class="card"><h2>🔝 Programa da primeira barra <small>fase ${f + 1}/${FASES_BARRA.length}</small></h2>
    <ol class="passos">${FASES_BARRA.map((x, i) => `<li class="${i < f ? 'feito' : i === f ? 'atual' : ''}">${i < f ? '✅' : i === f ? '👉' : '🔒'} ${x.nome}</li>`).join('')}</ol>
    <p><b>Agora: ${F.nome}</b> · meta ${F.series}×${F.meta} ${F.un}</p>
    <p class="suave">${F.como}</p>
    <p class="suave">Bata a meta em 2 treinos diferentes para liberar a próxima fase (${p}/2).</p>
    <button class="btn azul" data-acao="iniciarFicha" data-id="barra">Treinar barra agora</button></section>`;
}

function telaTreino() {
  if (db.sessao) return telaSessao();
  const s = sugestaoHoje(), p = db.perfil;
  const hist = treinosOrd().reverse().slice(0, 12);
  return `
  <section class="card"><h2>⭐ Sugestão de hoje</h2><p>${s.txt}</p>
    ${s.acao ? `<button class="btn" data-acao="${s.acao === 'ficha' ? 'iniciarFicha' : 'iniciarPreset'}" data-id="${s.id}">${s.btn}</button>` : ''}</section>

  ${cardSemana()}

  <section class="card"><h2>💪 Força</h2>
    <div class="grade2">
      ${Object.entries(FICHAS).map(([k, f]) => `<button class="btn fantasma" data-acao="iniciarFicha" data-id="${k}"><b>${f.nome}</b><br><span class="suave">${f.ex.map(id => id === 'barra' ? 'Barra' : EXERCICIOS[id].nome.split(' ')[0]).join(' · ')}</span></button>`).join('')}
    </div>
    <div class="linha" style="margin-top:10px">
      <label>Peso do halter (kg)<input data-campo="halterKg" type="number" inputmode="decimal" step="0.5" value="${p.halterKg}"></label>
      <span class="fixo suave" style="padding-bottom:12px">${p.halterConfirmado ? '✅ pesado' : '⚠️ estimado'}</span>
    </div>
  </section>

  ${cardBarraPrograma()}

  <section class="card"><h2>⏱️ Timer de rounds</h2>
    <div class="grade2">${PRESETS.map(x => `<button class="btn fantasma" data-acao="iniciarPreset" data-id="${x.id}"><b>${x.nome}</b><br><span class="suave">${x.rounds}× ${fmtTempo(x.trab)} / ${fmtTempo(x.desc)}</span></button>`).join('')}</div>
    <details style="margin-top:10px"><summary>Montar o meu</summary>
      <div class="grade2" style="margin-top:8px">
        <label>Tipo<select id="tmTipo"><option value="boxe">Boxe</option><option value="corda">Corda</option></select></label>
        <label>Rounds<input id="tmRounds" type="number" inputmode="numeric" value="6"></label>
        <label>Trabalho (s)<input id="tmTrab" type="number" inputmode="numeric" value="60"></label>
        <label>Descanso (s)<input id="tmDesc" type="number" inputmode="numeric" value="30"></label>
      </div>
      <button class="btn largo" style="margin-top:8px" data-acao="iniciarCustom">Começar</button>
    </details>
    <div class="chips" style="margin-top:10px">
      <button class="chip ${p.voz ? 'on' : ''}" data-acao="toggle" data-k="voz">🗣️ Voz falando os combos</button>
    </div>
    <details style="margin-top:10px"><summary>🥊 Números dos golpes</summary><ul>
      <li><b>1</b> jab · <b>2</b> direto · <b>3</b> gancho · <b>4</b> gancho de trás</li>
      <li><b>5</b> uppercut · <b>6</b> uppercut de trás · <b>E</b> esquiva · <b>B</b> bloqueio</li>
      <li>Use bandagem e luva no saco para proteger punho e dedos.</li>
      <li>Gire o quadril e o pé de trás no direto e nos ganchos; a força vem do chão.</li>
      <li>Mão de volta pro rosto depois de cada golpe.</li>
    </ul></details>
  </section>

  <section class="card"><h2>📝 Registrar sem timer</h2>
    <div class="linha">
      <label>Atividade<select id="manTipo">${Object.entries(NOMES_TIPO).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label>
      <label>Minutos<input id="manMin" type="number" inputmode="numeric" placeholder="20" style="max-width:80px"></label>
      <button class="btn fixo" data-acao="salvarManual">Salvar</button>
    </div>
  </section>

  <section class="card"><h2>📜 Histórico</h2>
    ${hist.length ? `<ul class="lista">${hist.map(t => `<li><span>${fmtData(t.data)} · ${rotulo(t)}</span><span class="suave">${t.min ? `${num(t.min)} min` : ''}${t.kcal ? ` · ~${t.kcal} kcal` : ''}${t.ex ? ` · ${Object.keys(t.ex).length} exerc.` : ''} <button data-acao="delTreino" data-ts="${t.ts}" aria-label="remover">✕</button></span></li>`).join('')}</ul>` : '<p class="suave">Nenhum treino ainda. Bora começar!</p>'}
  </section>`;
}

// ---------- sessão de força ----------
const novasSeries = n => Array.from({ length: n }, () => ({ v: '', ok: false }));
function iniciarFicha(f) {
  if (db.sessao && !confirm('Já tem um treino em andamento. Descartar e começar outro?')) return;
  const ids = f === 'barra' ? ['barra'] : FICHAS[f].ex, ex = {};
  for (const id of ids) {
    if (id === 'barra') ex.barra = { fase: db.barra.fase, series: novasSeries(FASES_BARRA[db.barra.fase].series) };
    else ex[id] = { nivel: EXERCICIOS[id].niveis ? nivelEx(id) : undefined, series: novasSeries(EXERCICIOS[id].series) };
  }
  db.sessao = { ficha: f, data: hoje(), ini: Date.now(), ex };
  salvar(); irPara('treino');
}

function linhaSeries(id, x, ultimas, padrao) {
  return `<div class="series">${x.series.map((s, i) => `
    <div class="serie ${s.ok ? 'ok' : ''}"><span>${i + 1}ª</span>
      <input type="number" inputmode="numeric" data-serie="${id}:${i}" value="${s.v}" placeholder="${ultimas?.[i] ?? padrao}">
      <button data-acao="okSerie" data-id="${id}" data-i="${i}" aria-label="série feita">${s.ok ? '✅' : '✓'}</button></div>`).join('')}
    <button class="chip" data-acao="maisSerie" data-id="${id}">+ série</button></div>`;
}

function telaSessao() {
  const s = db.sessao, titulo = s.ficha === 'barra' ? 'Programa da barra' : FICHAS[s.ficha].nome;
  const cards = Object.entries(s.ex).map(([id, x]) => {
    if (id === 'barra') {
      const F = FASES_BARRA[x.fase], ult = [...db.barra.logs].reverse().find(l => l.fase === x.fase);
      return `<section class="card"><h2>🔝 ${F.nome} <small>fase ${x.fase + 1} · meta ${F.series}×${F.meta} ${F.un}</small></h2>
        ${ult ? `<p class="suave">Última: ${ult.series.join(', ')} ${F.un}</p>` : ''}
        ${linhaSeries('barra', x, ult?.series, F.meta)}
        <details><summary>Como fazer</summary><p>${F.como}</p></details></section>`;
    }
    const e = EXERCICIOS[id], u = ultimoComEx(id)?.ex[id];
    return `<section class="card"><h2>${e.nome}${e.halter ? ` <small>halter ${num(db.perfil.halterKg)} kg</small>` : ''}</h2>
      <p class="suave">${e.series}×${e.faixa[0]}–${e.faixa[1]} ${e.seg ? 'segundos' : 'repetições'}${e.cada ? ' (cada lado)' : ''}${u ? ` · última vez: ${u.series.join(', ')}` : ''}</p>
      ${e.niveis ? `<label>Nível<select data-nivel="${id}">${e.niveis.map((n, i) => `<option value="${i}" ${i === x.nivel ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}
      <p class="dica">${dica(id)}</p>
      ${linhaSeries(id, x, u?.series, e.faixa[0])}
      <details><summary>Como fazer</summary><p>${e.como}</p></details></section>`;
  }).join('');
  return `
  <section class="card"><h2>${titulo} <small>começou ${new Date(s.ini).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</small></h2>
    <p class="suave">Escreva quantas fez e toque ✓. O descanso começa sozinho. Deixou em branco? Vale o número cinza.</p>
    ${diaLeve() ? '<div class="alerta aviso">Você marcou sintomas fortes hoje: vá mais leve, pare se sentir tontura.</div>' : ''}</section>
  ${cards}
  <div class="linha"><button class="btn fantasma" data-acao="cancelarSessao">Descartar</button><button class="btn" data-acao="finalizarSessao">🏁 Finalizar treino</button></div>`;
}

function finalizarSessao() {
  const s = db.sessao, reg = { data: s.data, ts: Date.now(), tipo: 'forca', ficha: s.ficha, min: Math.round((Date.now() - s.ini) / 6e4), ex: {} };
  let msgBarra = '';
  for (const [id, x] of Object.entries(s.ex)) {
    const feitas = x.series.filter(v => v.ok).map(v => +v.v || 0);
    if (!feitas.length) continue;
    if (id === 'barra') {
      reg.barra = { fase: x.fase, series: feitas };
      const primeiraVez = x.fase === 4 && feitas.some(v => v >= 1) && !db.barra.logs.some(l => l.fase === 4 && l.series.some(v => v >= 1));
      db.barra.logs.push({ data: s.data, fase: x.fase, series: feitas });
      if (primeiraVez) msgBarra = '🎉🎉 PRIMEIRA BARRA! Que conquista! 🎉🎉';
      if (x.fase === db.barra.fase && progressoBarra() >= 2 && db.barra.fase < FASES_BARRA.length - 1) {
        db.barra.fase++;
        msgBarra = msgBarra || `🔓 Fase liberada: ${FASES_BARRA[db.barra.fase].nome}!`;
      }
    } else reg.ex[id] = { series: feitas, nivel: x.nivel };
  }
  if (!Object.keys(reg.ex).length && !reg.barra) {
    if (!confirm('Nenhuma série marcada. Descartar o treino?')) return;
  } else {
    if (!Object.keys(reg.ex).length) delete reg.ex;
    db.treinos.push(reg);
  }
  db.sessao = null; pararDescanso(); salvar(); render();
  if (msgBarra) alert(msgBarra); else toast('🏁 Treino salvo. Mandou bem!');
}

// ---------- som, voz e tela ligada ----------
let audio = null, wake = null;
function garantirAudio() {
  try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); } catch (e) { audio = null; }
}
function bip(freq = 880, dur = 0.15) {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
  o.type = 'square'; o.frequency.value = freq;
  g.gain.setValueAtTime(0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur);
}
function falar(txt) {
  if (!db.perfil.voz || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(txt); u.lang = 'pt-BR'; u.rate = 1.2;
  speechSynthesis.speak(u);
}
async function ligarTela() { try { wake = await navigator.wakeLock?.request('screen'); } catch (e) { /* sem suporte */ } }
function soltarTela() { try { wake?.release(); } catch (e) { } wake = null; }

// ---------- descanso entre séries ----------
let desc = null;
function iniciarDescanso(seg) {
  garantirAudio(); pararDescanso();
  desc = { fim: Date.now() + seg * 1000, ult: null };
  $('#descanso').hidden = false;
  desc.iv = setInterval(tickDescanso, 250); tickDescanso();
}
function tickDescanso() {
  if (!desc) return;
  const r = (desc.fim - Date.now()) / 1000, sec = Math.ceil(r);
  if (r <= 0) { bip(1200, 0.4); pararDescanso(); toast('⏰ Bora pra próxima série!'); return; }
  if (sec <= 3 && sec !== desc.ult) { desc.ult = sec; bip(880, 0.1); }
  $('#descansoTxt').textContent = `Descanso ${fmtTempo(sec)}`;
}
function pararDescanso() { if (desc) clearInterval(desc.iv); desc = null; const d = $('#descanso'); if (d) d.hidden = true; }

// ---------- timer de rounds ----------
let tm = null;
function sortearCombo(round) {
  const lista = COMBOS.slice(0, Math.min(COMBOS.length, 6 + round * 3));
  let c; do { c = lista[Math.floor(Math.random() * lista.length)]; } while (tm.combo && c === tm.combo.cod && lista.length > 1);
  const nomes = c.split('-').map(g => GOLPES[g]);
  return { cod: c, txt: nomes.join(' · '), fala: nomes.join(', ') };
}
function iniciarTimer(cfg) {
  garantirAudio(); pararDescanso();
  const fases = [{ t: 'prep', dur: 5 }];
  for (let r = 1; r <= cfg.rounds; r++) {
    fases.push({ t: 'trab', r, dur: cfg.trab });
    if (r < cfg.rounds) fases.push({ t: 'desc', r, dur: cfg.desc });
  }
  tm = { cfg, fases, i: 0, faseIni: Date.now(), pausa: null, ult: null, proxCombo: 0, combo: null, trabFeito: 0 };
  $('#timer').hidden = false; document.body.style.overflow = 'hidden';
  $('#tmPausa').textContent = '⏸ Pausar';
  ligarTela(); falar('Prepare-se');
  tm.iv = setInterval(tickTimer, 200); tickTimer();
}
function trocarFase() {
  const f = tm.fases[tm.i];
  if (f.t === 'trab') tm.trabFeito += Math.min(f.dur, (Date.now() - tm.faseIni) / 1000);
  tm.i++;
  if (tm.i >= tm.fases.length) return terminarTimer();
  tm.faseIni = Date.now(); tm.ult = null; tm.combo = null;
  const n = tm.fases[tm.i];
  bip(n.t === 'trab' ? 1200 : 600, 0.5);
  falar(n.t === 'trab' ? `Round ${n.r}. Vai!` : 'Descanso. Respira.');
  tm.proxCombo = Date.now() + 1500;
  tickTimer();
}
function tickTimer() {
  if (!tm || tm.pausa) return;
  const f = tm.fases[tm.i], rest = f.dur - (Date.now() - tm.faseIni) / 1000;
  if (rest <= 0) return trocarFase();
  const sec = Math.ceil(rest);
  if (sec <= 3 && sec !== tm.ult) { tm.ult = sec; bip(880, 0.12); }
  if (f.t === 'trab' && tm.cfg.combos && Date.now() >= tm.proxCombo) {
    tm.combo = sortearCombo(f.r); tm.proxCombo = Date.now() + 4000 + Math.random() * 3000; falar(tm.combo.fala);
  }
  const el = $('#timer');
  el.className = `tm-${f.t}`;
  $('#tmFase').textContent = { prep: 'PREPARE-SE', trab: tm.cfg.tipo === 'boxe' ? 'BATE!' : 'PULA!', desc: 'DESCANSO' }[f.t];
  $('#tmTempo').textContent = fmtTempo(sec);
  $('#tmRound').textContent = f.r ? `Round ${f.r} de ${tm.cfg.rounds}` : tm.cfg.nome || '';
  $('#tmCombo').innerHTML = f.t === 'trab' && tm.combo ? `<b>${tm.combo.cod}</b><span>${tm.combo.txt}</span>` : f.t === 'desc' ? `<span>Próximo: round ${f.r + 1}</span>` : '';
}
function terminarTimer() {
  clearInterval(tm.iv); soltarTela(); speechSynthesis?.cancel();
  const f = tm.fases[tm.i];
  if (f && f.t === 'trab') tm.trabFeito += Math.min(f.dur, (Date.now() - tm.faseIni) / 1000);
  const min = Math.round(tm.trabFeito / 6) / 10;
  if (tm.trabFeito >= 60) {
    db.treinos.push({ data: hoje(), ts: Date.now(), tipo: tm.cfg.tipo, min, kcal: kcal(tm.cfg.tipo, min), rounds: tm.fases.slice(0, tm.i + 1).filter(x => x.t === 'trab').length });
    salvar(); bip(1400, 0.8); falar('Treino finalizado. Mandou bem!');
    toast(`🏁 ${num(min)} min de ${tm.cfg.tipo} · ~${kcal(tm.cfg.tipo, min)} kcal`);
  } else toast('Treino curto demais, não foi salvo');
  tm = null; $('#timer').hidden = true; document.body.style.overflow = '';
  render();
}

// ---------- ações ----------
Object.assign(ACOES, {
  iniciarFicha: el => iniciarFicha(el.dataset.id),
  iniciarPreset: el => iniciarTimer(PRESETS.find(p => p.id === el.dataset.id)),
  iniciarCustom: () => {
    const tipo = $('#tmTipo').value;
    const n = (id, a, b, d) => clamp(parseInt($(id).value) || d, a, b);
    iniciarTimer({ tipo, nome: 'Meu timer', rounds: n('#tmRounds', 1, 30, 6), trab: n('#tmTrab', 10, 600, 60), desc: n('#tmDesc', 0, 300, 30), combos: tipo === 'boxe' });
  },
  tmPausa: () => {
    if (!tm) return;
    if (tm.pausa) { tm.faseIni += Date.now() - tm.pausa; tm.pausa = null; $('#tmPausa').textContent = '⏸ Pausar'; }
    else { tm.pausa = Date.now(); $('#tmPausa').textContent = '▶ Continuar'; speechSynthesis?.cancel(); }
  },
  tmPular: () => { if (tm && !tm.pausa) trocarFase(); },
  tmParar: () => { if (tm && confirm('Encerrar o treino agora? O que já fez fica salvo.')) terminarTimer(); },
  okSerie: el => {
    const id = el.dataset.id, i = +el.dataset.i, x = db.sessao.ex[id], s = x.series[i];
    const inp = document.querySelector(`[data-serie="${id}:${i}"]`);
    if (s.ok) { s.ok = false; salvar(); render(); return; }
    s.v = inp.value || inp.placeholder; s.ok = true; salvar(); render();
    if (x.series.some(v => !v.ok)) iniciarDescanso(id === 'barra' ? 90 : EXERCICIOS[id].desc);
  },
  maisSerie: el => { db.sessao.ex[el.dataset.id].series.push({ v: '', ok: false }); salvar(); render(); },
  cancelarSessao: () => { if (confirm('Descartar este treino?')) { db.sessao = null; pararDescanso(); salvar(); render(); } },
  finalizarSessao: () => finalizarSessao(),
  pularDescanso: () => pararDescanso(),
  salvarManual: () => {
    const tipo = $('#manTipo').value, min = parseFloat($('#manMin').value);
    if (!(min > 0 && min < 600)) return toast('Informe os minutos');
    db.treinos.push({ data: hoje(), ts: Date.now(), tipo, min, kcal: kcal(tipo, min) });
    salvar(); toast('Salvo!'); render();
  },
  delTreino: el => { if (confirm('Apagar este treino?')) { db.treinos = db.treinos.filter(t => String(t.ts) !== el.dataset.ts); salvar(); render(); } },
});

document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.serie && db.sessao) {
    const [id, i] = el.dataset.serie.split(':');
    db.sessao.ex[id].series[+i].v = el.value; salvar();
  }
  if (el.dataset.nivel && db.sessao) {
    const id = el.dataset.nivel;
    db.sessao.ex[id].nivel = db.exNivel[id] = +el.value; salvar(); render();
  }
});

TELAS.treino = ['Treino', telaTreino];
