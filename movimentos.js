'use strict';
/* =========================================================
   Evolui — animações dos exercícios
   Boneco de perfil (olhando para a direita) desenhado em SVG.
   Cada exercício tem 2+ poses-chave; o app interpola as poses
   (com cinemática inversa nos braços e pernas) e gera uma
   animação SMIL em loop. Não precisa de internet.
   ========================================================= */

const ANIM_CHAO = 172, TOR = 48, BR = 26, ANT = 24, COX = 36, CAN = 35;

// ---------- geometria ----------
const rad = g => g * Math.PI / 180;
const somaP = (p, v) => [p[0] + v[0], p[1] + v[1]];
const dirTronco = t => [Math.sin(rad(t)), -Math.cos(rad(t))]; // t: 0 = em pé, + = inclina para frente
const dirMembro = a => [Math.sin(rad(a)), Math.cos(rad(a))];  // a: 0 = apontando para baixo, + = para frente

// 2 ossos: raiz → alvo; "dobra" escolhe para que lado vai a articulação
// f = frente (x maior), t = trás, b = baixo (y maior), c = cima
function ik(raiz, alvo, l1, l2, dobra) {
  let dx = alvo[0] - raiz[0], dy = alvo[1] - raiz[1], d = Math.hypot(dx, dy) || 0.001;
  const dmax = (l1 + l2) * 0.999, dmin = Math.abs(l1 - l2) + 0.5;
  if (d > dmax) { dx *= dmax / d; dy *= dmax / d; d = dmax; }
  if (d < dmin) { dx *= dmin / d; dy *= dmin / d; d = dmin; }
  const base = Math.atan2(dy, dx), al = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const j1 = [raiz[0] + l1 * Math.cos(base + al), raiz[1] + l1 * Math.sin(base + al)];
  const j2 = [raiz[0] + l1 * Math.cos(base - al), raiz[1] + l1 * Math.sin(base - al)];
  const i = { f: 0, t: 0, b: 1, c: 1 }[dobra] ?? 0, maior = { f: true, b: true, t: false, c: false }[dobra] ?? true;
  const junta = (j1[i] > j2[i]) === maior ? j1 : j2;
  return [junta, [raiz[0] + dx, raiz[1] + dy]];
}

// resolve um alvo: [x,y] absoluto · {s:[dx,dy]} relativo ao ombro · {q:[dx,dy]} relativo ao quadril
const alvoAbs = (a, ombro, quadril) => Array.isArray(a) ? a : a.s ? somaP(ombro, a.s) : somaP(quadril, a.q);

// pose → pontos do boneco
function montar(p) {
  const Q = p.q, O = somaP(Q, dirTronco(p.t).map(v => v * TOR));
  const C = somaP(O, dirTronco(p.t + (p.h || 0)).map(v => v * 15));
  const braco = (alvo, dobra) => { const [cot, mao] = ik(O, alvoAbs(alvo, O, Q), BR, ANT, dobra); return [O, cot, mao]; };
  const perna = (alvo, dobra, pe) => {
    const [joe, tor] = ik(Q, alvoAbs(alvo, O, Q), COX, CAN, dobra);
    let v = pe;
    if (!v) { const s = [tor[0] - joe[0], tor[1] - joe[1]], n = Math.hypot(...s) || 1; v = [s[1] / n, -s[0] / n]; }
    const n = Math.hypot(...v) || 1;
    return [Q, joe, tor, [tor[0] + v[0] / n * 11, tor[1] + v[1] / n * 11]];
  };
  return {
    tronco: [Q, O], cabeca: C,
    bracoP: braco(p.m, p.dm || 'b'), bracoT: braco(p.mt || p.m, p.dmt || p.dm || 'b'),
    pernaP: perna(p.p, p.dp || 'f', p.fp), pernaT: perna(p.pt || p.p, p.dpt || p.dp || 'f', p.fpt || p.fp),
    extra: p,
  };
}

// interpolação numérica de poses (mesma estrutura)
function mistura(a, b, k) {
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * k;
  if (Array.isArray(a) && Array.isArray(b)) return a.map((v, i) => mistura(v, b[i], k));
  if (a && b && typeof a === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
    const o = {}; for (const c in { ...a, ...b }) o[c] = c in a && c in b ? mistura(a[c], b[c], k) : c in a ? a[c] : b[c]; return o;
  }
  return k < 0.5 ? a : b;
}

const f1 = v => Math.round(v * 10) / 10;
const caminho = pts => 'M' + pts.map(p => `${f1(p[0])},${f1(p[1])}`).join(' L');

// ---------- acessórios que seguem o corpo ----------
const PROPS = {
  halter: (b, lado) => { const [x, y] = b[lado][2]; return `M${f1(x - 7)},${f1(y - 2.5)} h14 v5 h-14 Z M${f1(x - 9)},${f1(y - 5)} h4 v10 h-4 Z M${f1(x + 5)},${f1(y - 5)} h4 v10 h-4 Z`; },
  anilha: (b, lado) => { const [x, y] = b[lado][2]; return `M${f1(x - 10)},${f1(y)} a10,10 0 1,0 20,0 a10,10 0 1,0 -20,0 Z`; },
  rolo: (b) => { const [x, y] = b.pernaP[2]; return `M${f1(x - 5)},${f1(y)} a5,5 0 1,0 10,0 a5,5 0 1,0 -10,0 Z`; },
  luva: (b, lado) => { const [x, y] = b[lado][2]; return `M${f1(x - 5)},${f1(y)} a5,5 0 1,0 10,0 a5,5 0 1,0 -10,0 Z`; },
};

// ---------- catálogo de movimentos ----------
// pé no chão: y = 169. Em pé: quadril ~[105,99]
const PE = y => y ?? 169;
const EMPE = (extra = {}) => ({ q: [105, 99], t: 0, m: { s: [2, 49] }, p: [107, 169], ...extra });
const MOV = {
  // ---- casa ----
  goblet: { dur: 2.6, props: ['halter'], k: [
    { q: [104, 99], t: 0, m: { s: [10, 16] }, p: [110, 169] },
    { q: [86, 131], t: 32, m: { s: [12, 16] }, p: [110, 169] }] },
  agacha: { dur: 2.4, k: [
    { q: [104, 99], t: 0, m: { s: [3, 49] }, p: [110, 169] },
    { q: [84, 131], t: 35, m: { s: [48, 4] }, p: [110, 169] }] },
  flexao: { dur: 2.4, chao: true, k: [
    { q: [104.9, 137.1], t: 66, m: [149, 168], p: [40, 166], dp: 'b' },
    { q: [110.3, 156.1], t: 82, m: [149, 168], dm: 'c', p: [40, 166], dp: 'b' }] },
  remada: { dur: 2.2, props: ['halterP'], estatico: '<rect x="128" y="117" width="64" height="7" rx="2"/><path d="M134,124 v48 M186,124 v48"/>', k: [
    { q: [96, 104], t: 78, m: { s: [2, 48] }, mt: [150, 117], p: [96, 169], pt: [132, 117], dpt: 'b' },
    { q: [96, 104], t: 78, m: { s: [-20, 12] }, dm: 'c', mt: [150, 117], p: [96, 169], pt: [132, 117], dpt: 'b' }] },
  terra: { dur: 2.8, props: ['halter'], k: [
    { q: [104, 99], t: 0, m: { s: [3, 49] }, p: [108, 169] },
    { q: [88, 99], t: 72, m: { s: [2, 49] }, p: [108, 169] }] },
  stiff: { dur: 2.8, props: ['anilha'], k: [
    { q: [104, 99], t: 0, m: { s: [5, 49] }, p: [108, 169] },
    { q: [88, 99], t: 72, m: { s: [2, 49] }, p: [108, 169] }] },
  remadaCurvada: { dur: 2.4, props: ['halter'], k: [
    { q: [92, 103], t: 62, m: { s: [2, 48] }, p: [108, 169], dp: 'f' },
    { q: [92, 103], t: 62, m: { s: [-22, 14] }, dm: 'c', p: [108, 169], dp: 'f' }] },
  superman: { dur: 2.6, chao: true, k: [
    { q: [96, 164], t: 90, h: 0, m: [170, 166], dm: 'c', p: [30, 168], dp: 'c', fp: [-1, 0.2] },
    { q: [96, 162], t: 80, h: -8, m: [168, 146], dm: 'c', p: [32, 152], dp: 'c', fp: [-1, -0.2] }] },
  prancha: { dur: 2, chao: true, k: [
    { q: [101.6, 151.2], t: 77, m: { s: [24, 25] }, dm: 'b', p: [36, 166], dp: 'b' },
    { q: [101.8, 149.6], t: 76, m: { s: [24, 26] }, dm: 'b', p: [36, 166], dp: 'b' }] },
  avanco: { dur: 2.8, props: ['halter'], k: [
    { q: [106, 99], t: 0, m: { s: [2, 49] }, p: [110, 169], pt: [104, 169] },
    { q: [104, 126], t: 0, m: { s: [2, 49] }, p: [142, 169], pt: [72, 166], dpt: 'b', fpt: [0.5, 0.9] },
    { q: [106, 99], t: 0, m: { s: [2, 49] }, p: [110, 169], pt: [104, 169] }] },
  ombro: { dur: 2.4, props: ['halter'], k: [
    EMPE({ m: { s: [6, -2] } }),
    EMPE({ m: { s: [3, -49] }, dm: 'f' })] },
  ponte: { dur: 2.6, chao: true, k: [
    { q: [110, 163], t: 90, h: 0, m: [118, 166], dm: 'c', p: [72, 166], dp: 'c', fp: [-1, 0.1] },
    { q: [112, 138], t: 118, h: -25, m: [118, 166], dm: 'c', p: [72, 166], dp: 'c', fp: [-1, 0.1] }] },
  abdominal: { dur: 2.4, chao: true, k: [
    { q: [110, 163], t: 92, m: { s: [-8, 2] }, dm: 'c', p: [72, 166], dp: 'c', fp: [-1, 0.1] },
    { q: [110, 162], t: 58, h: -10, m: { s: [-8, 6] }, dm: 'c', p: [72, 166], dp: 'c', fp: [-1, 0.1] }] },
  rosca: { dur: 2.2, props: ['halter'], k: [
    EMPE({ m: { s: [3, 49] } }),
    EMPE({ m: { s: [18, 6] } })] },
  roscaBarra: { dur: 2.2, props: ['anilha'], k: [
    EMPE({ m: { s: [5, 49] } }),
    EMPE({ m: { s: [18, 6] } })] },
  triceps: { dur: 2.4, props: ['halter'], k: [
    EMPE({ m: { s: [-12, -6] }, dm: 'c' }),
    EMPE({ m: { s: [2, -49] }, dm: 'c' })] },
  barra: { dur: 2.8, semChao: true, estatico: '<path d="M60,9 H180" stroke-width="4"/>', k: [
    { q: [113, 108], t: -4, m: [118, 10], dm: 'f', p: [108, 177], dp: 'f' },
    { q: [113, 75], t: -8, m: [118, 10], dm: 'f', p: [100, 142], dp: 't' }] },
  sentaLevanta: { dur: 2.8, estatico: '<rect x="56" y="128" width="40" height="6" rx="2"/><path d="M60,134 v38 M92,134 v38 M58,128 v-40"/>', k: [
    { q: [104, 99], t: 0, m: { s: [3, 49] }, p: [112, 169] },
    { q: [84, 126], t: 30, m: { s: [44, 6] }, p: [112, 169] }] },
  panturrilha: { dur: 2, k: [
    EMPE({ p: [107, 169], fp: [1, 0] }),
    EMPE({ q: [105, 90], p: [107, 160], fp: [0.55, 0.85] })] },
  // ---- academia ----
  legpress: { dur: 2.8, estatico: '<path d="M44,170 L84,150 L64,108" stroke-width="5"/><path d="M100,172 L190,60" stroke-dasharray="4 4"/>', props: ['plataforma'], k: [
    { q: [80, 146], t: -42, m: [96, 152], dm: 'b', p: [128, 112], dp: 'c', fp: [0.6, -0.8] },
    { q: [80, 146], t: -42, m: [96, 152], dm: 'b', p: [146, 89], dp: 'c', fp: [0.6, -0.8] }] },
  agachBarra: { dur: 2.8, props: ['anilha'], k: [
    { q: [104, 99], t: 0, m: { s: [-6, 0] }, dm: 'b', p: [110, 169] },
    { q: [84, 129], t: 38, m: { s: [-6, 0] }, dm: 'b', p: [110, 169] }] },
  extensora: { dur: 2.2, props: ['rolo'], estatico: '<rect x="72" y="134" width="64" height="8" rx="3"/><path d="M76,134 L70,84" stroke-width="7"/><path d="M104,142 v30"/>', k: [
    { q: [100, 130], t: -8, m: [112, 138], dm: 'b', p: [134, 165], dp: 'c' },
    { q: [100, 130], t: -8, m: [112, 138], dm: 'b', p: [169, 125], dp: 'c' }] },
  flexora: { dur: 2.2, props: ['rolo'], chao: false, estatico: '<rect x="24" y="157" width="168" height="7" rx="3"/><path d="M40,164 v8 M176,164 v8"/>', k: [
    { q: [100, 150], t: 90, h: 10, m: [174, 168], dm: 'b', p: [30, 151], dp: 'b', fp: [0, 1] },
    { q: [100, 150], t: 90, h: 10, m: [174, 168], dm: 'b', p: [72, 108], dp: 'b', fp: [-1, 0] }] },
  supino: { dur: 2.4, props: ['anilha'], estatico: '<rect x="58" y="144" width="110" height="6" rx="2"/><path d="M70,150 v22 M156,150 v22"/>', k: [
    { q: [92, 140], t: 90, m: [137, 90], dm: 'b', p: [64, 169], dp: 'c' },
    { q: [92, 140], t: 90, m: [135, 127], dm: 'b', p: [64, 169], dp: 'c' }] },
  supinoInc: { dur: 2.4, props: ['halter'], estatico: '<path d="M70,148 L150,104" stroke-width="6"/><path d="M84,148 v24"/>', k: [
    { q: [84, 140], t: 60, h: -10, m: [118, 66], dm: 'b', p: [58, 169], dp: 'c' },
    { q: [84, 140], t: 60, h: -10, m: [128, 112], dm: 'b', p: [58, 169], dp: 'c' }] },
  puxada: { dur: 2.6, props: ['cabo'], cabo: [112, 4], estatico: '<rect x="76" y="140" width="44" height="7" rx="3"/><rect x="118" y="120" width="12" height="8" rx="3"/><path d="M98,147 v25"/>', k: [
    { q: [100, 140], t: -6, m: [110, 44], dm: 'f', p: [138, 169], dp: 'f' },
    { q: [100, 140], t: -14, m: [108, 98], dm: 'b', p: [138, 169], dp: 'f' }] },
  remadaBaixa: { dur: 2.6, props: ['cabo'], cabo: [205, 128], estatico: '<rect x="56" y="152" width="50" height="7" rx="3"/><path d="M160,150 L168,172" stroke-width="5"/><path d="M80,159 v13"/>', k: [
    { q: [82, 148], t: 18, m: [146, 128], dm: 'b', p: [160, 158], dp: 'c' },
    { q: [82, 148], t: -6, m: [96, 128], dm: 't', p: [160, 158], dp: 'c' }] },
  tricepsPulley: { dur: 2.2, props: ['cabo'], cabo: [150, 4], k: [
    EMPE({ t: 10, m: { s: [22, 6] } }),
    EMPE({ t: 10, m: { s: [10, 48] } })] },
  // ---- cardio / circuito ----
  joelhoAlto: { dur: 0.9, k: [
    { q: [105, 97], t: 4, m: { s: [16, 22] }, mt: { s: [-14, 40] }, p: [124, 128], dp: 'f', pt: [104, 169] },
    { q: [105, 97], t: 4, m: { s: [-14, 40] }, mt: { s: [16, 22] }, p: [104, 169], pt: [124, 128], dpt: 'f' }] },
  marcha: { dur: 1.4, k: [
    { q: [105, 99], t: 0, m: { s: [10, 40] }, mt: { s: [-10, 44] }, p: [118, 152], pt: [104, 169] },
    { q: [105, 99], t: 0, m: { s: [-10, 44] }, mt: { s: [10, 40] }, p: [104, 169], pt: [118, 152] }] },
  escalador: { dur: 0.9, chao: true, k: [
    { q: [104.9, 137.1], t: 66, m: [149, 168], p: [118, 150], dp: 'b', pt: [40, 166], dpt: 'b' },
    { q: [104.9, 137.1], t: 66, m: [149, 168], p: [40, 166], dp: 'b', pt: [118, 150], dpt: 'b' }] },
  burpee: { dur: 3.2, k: [
    { q: [104, 99], t: 0, m: { s: [3, 49] }, p: [110, 169] },
    { q: [92, 138], t: 60, m: [140, 168], p: [110, 169] },
    { q: [104.9, 137.1], t: 66, m: [149, 168], p: [40, 166], dp: 'b' },
    { q: [92, 138], t: 60, m: [140, 168], p: [110, 169] },
    { q: [104, 90], t: 0, m: { s: [4, -49] }, dm: "f", p: [110, 160], fp: [0.6, 0.8] }] },
  sombra: { dur: 1.2, k: [
    { q: [100, 101], t: 8, m: { s: [18, -6] }, mt: { s: [14, -2] }, p: [116, 169], pt: [84, 169] },
    { q: [100, 101], t: 14, m: { s: [18, -6] }, mt: { s: [49, -4] }, dmt: 'b', p: [116, 169], pt: [84, 169] }] },
  avancoTras: { dur: 2.8, k: [
    { q: [106, 99], t: 0, m: { s: [14, 30] }, p: [110, 169], pt: [104, 169] },
    { q: [100, 126], t: 4, m: { s: [14, 30] }, p: [112, 169], pt: [56, 166], dpt: 'b', fpt: [0.5, 0.9] },
    { q: [106, 99], t: 0, m: { s: [14, 30] }, p: [110, 169], pt: [104, 169] }] },
  corda: { dur: 0.7, props: ['corda'], k: [
    { q: [105, 98], t: 0, m: { s: [14, 46] }, p: [108, 168], fp: [0.8, 0.6], cc: [110, 200] },
    { q: [105, 90], t: 0, m: { s: [14, 46] }, p: [108, 160], fp: [0.7, 0.7], cc: [110, -40] }] },
  // ---- boxe (mão da frente = braço claro) ----
  jab: { dur: 1.3, props: ['luvaP', 'luvaT'], saco: true, k: [
    { q: [96, 101], t: 8, m: { s: [16, -4] }, mt: { s: [12, 0] }, p: [114, 169], pt: [80, 169] },
    { q: [98, 101], t: 12, m: { s: [49, -6] }, dm: 'b', mt: { s: [12, 0] }, p: [114, 169], pt: [80, 169] }] },
  direto: { dur: 1.3, props: ['luvaP', 'luvaT'], saco: true, k: [
    { q: [96, 101], t: 8, m: { s: [16, -4] }, mt: { s: [12, 0] }, p: [114, 169], pt: [80, 169] },
    { q: [100, 101], t: 18, m: { s: [12, 2] }, mt: { s: [49, -6] }, dmt: 'b', p: [114, 169], pt: [82, 168], fpt: [0.6, 0.8] }] },
  gancho: { dur: 1.3, props: ['luvaP', 'luvaT'], saco: true, k: [
    { q: [96, 101], t: 8, m: { s: [16, -4] }, mt: { s: [12, 0] }, p: [114, 169], pt: [80, 169] },
    { q: [98, 101], t: 4, m: { s: [30, -4] }, dm: 'c', mt: { s: [12, 0] }, p: [114, 169], pt: [80, 169] }] },
  uppercut: { dur: 1.3, props: ['luvaP', 'luvaT'], saco: true, k: [
    { q: [96, 104], t: 14, m: { s: [16, -4] }, mt: { s: [10, 18] }, p: [114, 169], pt: [80, 169] },
    { q: [99, 99], t: 4, m: { s: [16, -4] }, mt: { s: [30, -12] }, dmt: 'b', p: [114, 169], pt: [82, 168] }] },
  esquiva: { dur: 1.6, props: ['luvaP', 'luvaT'], saco: true, k: [
    { q: [96, 101], t: 8, m: { s: [16, -4] }, mt: { s: [12, 0] }, p: [114, 169], pt: [80, 169] },
    { q: [94, 122], t: 30, m: { s: [16, -4] }, mt: { s: [12, 0] }, p: [114, 169], pt: [78, 169] }] },
};
MOV.cotovelo = MOV.prancha; // reservado

function absoluta(p) {
  const O = somaP(p.q, dirTronco(p.t).map(v => v * TOR)), o = { ...p };
  for (const c of ['m', 'mt', 'p', 'pt']) if (p[c] && !Array.isArray(p[c])) o[c] = alvoAbs(p[c], O, p.q);
  return o;
}

// ---------- gerador da animação ----------
const animCache = {};
function animacao(id, tam = '') {
  const M = MOV[id]; if (!M) return '';
  if (animCache[id]) return animCache[id].replace('class="anim"', `class="anim ${tam}"`);
  const passos = 8, frames = [], ks = M.k, n = ks.length;
  // ida e volta: 2 poses → A→B→A ; 3+ poses → sequência em loop
  const seq = n === 2 ? [ks[0], ks[1], ks[0]] : [...ks, ks[0]];
  for (let i = 0; i < seq.length - 1; i++) {
    let [pa, pb] = [seq[i], seq[i + 1]];
    // alvos de tipos diferentes (absoluto × relativo) → converte os dois para absoluto
    if (['m', 'mt', 'p', 'pt'].some(c => c in pa && c in pb && Array.isArray(pa[c]) !== Array.isArray(pb[c]))) [pa, pb] = [absoluta(pa), absoluta(pb)];
    for (let s = 0; s < passos; s++) {
      const k = s / passos, e = k * k * (3 - 2 * k); // suaviza (ease in-out)
      frames.push(montar(mistura(pa, pb, e)));
    }
  }
  frames.push(montar(seq.at(-1)));
  const kt = frames.map((_, i) => f1(i / (frames.length - 1) * 1000) / 1000).join(';');
  const anim = (vals, attr = 'd') => `<animate attributeName="${attr}" dur="${M.dur}s" repeatCount="indefinite" calcMode="linear" keyTimes="${kt}" values="${vals.join(';')}"/>`;
  const linha = (fn, cls) => `<path class="${cls}" d="${fn(frames[0])}">${anim(frames.map(fn))}</path>`;
  const mem = k => b => caminho(b[k]);
  const propsSvg = (M.props || []).map(pr => {
    let fn;
    if (pr === 'halter' || pr === 'anilha') return [`<path class="prop pt" d="${PROPS[pr](frames[0], 'bracoT')}">${anim(frames.map(b => PROPS[pr](b, 'bracoT')))}</path>`, `<path class="prop" d="${PROPS[pr](frames[0], 'bracoP')}">${anim(frames.map(b => PROPS[pr](b, 'bracoP')))}</path>`];
    if (pr === 'halterP') fn = b => PROPS.halter(b, 'bracoP');
    else if (pr === 'luvaP') fn = b => PROPS.luva(b, 'bracoP');
    else if (pr === 'luvaT') return [`<path class="luva pt" d="${PROPS.luva(frames[0], 'bracoT')}">${anim(frames.map(b => PROPS.luva(b, 'bracoT')))}</path>`, ''];
    else if (pr === 'rolo') fn = PROPS.rolo;
    else if (pr === 'cabo') fn = b => caminho([M.cabo, b.bracoP[2]]);
    else if (pr === 'plataforma') fn = b => { const [x, y] = b.pernaP[2]; return caminho([[x - 8, y - 14], [x + 14, y + 14]]); };
    else if (pr === 'corda') fn = b => { const h = b.bracoP[2], c = b.extra.cc; return `M${f1(h[0])},${f1(h[1])} C${f1(c[0] + 70)},${f1(c[1])} ${f1(c[0] - 70)},${f1(c[1])} ${f1(h[0])},${f1(h[1])}`; };
    return ['', `<path class="${pr === 'luvaP' ? 'luva' : pr === 'cabo' || pr === 'corda' || pr === 'plataforma' ? 'cabo' : 'prop'}" d="${fn(frames[0])}">${anim(frames.map(fn))}</path>`];
  });
  const chao = M.semChao ? '' : `<path class="chao" d="M4,${ANIM_CHAO} H216"/>`;
  const saco = M.saco ? '<path class="cabo" d="M178,0 V18"/><rect class="saco" x="166" y="18" width="26" height="92" rx="11"/>' : '';
  const svg = `<svg class="anim" viewBox="0 -14 220 194" role="img" aria-label="animação do movimento">
    ${chao}${saco}<g class="estatico">${M.estatico || ''}</g>
    ${propsSvg.map(p => p[0]).join('')}
    ${linha(mem('bracoT'), 'osso tras')}${linha(mem('pernaT'), 'osso tras')}
    ${linha(b => caminho(b.tronco), 'osso tronco')}
    <circle class="cabeca" r="9" cx="${f1(frames[0].cabeca[0])}" cy="${f1(frames[0].cabeca[1])}">${anim(frames.map(b => f1(b.cabeca[0])), 'cx')}${anim(frames.map(b => f1(b.cabeca[1])), 'cy')}</circle>
    ${linha(mem('pernaP'), 'osso')}${linha(mem('bracoP'), 'osso')}
    ${propsSvg.map(p => p[1]).join('')}
  </svg>`;
  animCache[id] = svg;
  return svg.replace('class="anim"', `class="anim ${tam}"`);
}

// link de vídeo: busca no YouTube pelo nome do exercício (sempre acha vídeos atuais)
const linkVideo = nome => `https://www.youtube.com/results?search_query=${encodeURIComponent(`${nome} execução correta como fazer`)}`;
