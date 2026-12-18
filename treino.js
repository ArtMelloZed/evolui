'use strict';
/* =========================================================
   Evolui — fase 2: treino em casa, casa + saco de boxe ou academia.
   O plano se molda ao objetivo, ao peso e à última avaliação física.
   Usa as funções e o "db" do app.js.
   ========================================================= */

// ---------- onde treina ----------
const LOCAIS_TREINO = {
  casa:     { ic: '🏠', nome: 'Casa', txt: 'halter, barra fixa e peso do corpo' },
  casaBoxe: { ic: '🥊', nome: 'Casa + saco de boxe', txt: 'casa + saco de boxe e corda' },
  academia: { ic: '🏋️', nome: 'Academia', txt: 'máquinas, barras, halteres e cabos' },
};
const localTreino = () => LOCAIS_TREINO[db.perfil.localTreino] ? db.perfil.localTreino : 'casaBoxe';
const emCasa = () => localTreino() !== 'academia';

// ---------- catálogo ----------
// onde: c = casa, a = academia · iso = exercício isolado (1 série a menos) · carga = anota kg
const EXERCICIOS = {
  goblet:  { nome: 'Agachamento goblet', grupo: 'Pernas', onde: 'ca', halter: true, faixa: [8, 15], series: 3, desc: 90,
    como: 'Segure o halter em pé, junto ao peito. Pés na largura dos ombros, desça como se fosse sentar numa cadeira, peito alto, joelhos acompanhando a ponta dos pés.' },
  agacha:  { nome: 'Agachamento livre', grupo: 'Pernas', onde: 'c', faixa: [12, 20], series: 3, desc: 60,
    como: 'Sem peso. Pés na largura dos ombros, braços à frente para equilibrar. Desça com o quadril para trás até as coxas ficarem paralelas ao chão e suba empurrando o chão.' },
  sentaLevanta: { nome: 'Sentar e levantar da cadeira', grupo: 'Pernas', onde: 'c', faixa: [10, 15], series: 3, desc: 60,
    como: 'Cadeira firme atrás de você. Desça devagar até encostar o bumbum, sem se jogar, e levante sem usar as mãos. Ótimo para começar sem forçar os joelhos.' },
  avanco:  { nome: 'Avanço alternado', grupo: 'Pernas', onde: 'ca', halter: true, cada: true, faixa: [8, 12], series: 3, desc: 90,
    como: 'Dê um passo à frente e desça até os dois joelhos ficarem perto de 90°. Volte e troque de perna. Pode segurar o halter no peito ou um em cada mão.' },
  terra:   { nome: 'Terra romeno', grupo: 'Pernas', onde: 'c', halter: true, faixa: [10, 15], series: 3, desc: 90,
    como: 'Halter na frente das coxas, joelhos levemente dobrados. Leve o quadril para trás descendo o halter rente às pernas, coluna reta, até sentir a parte de trás da coxa. Volte contraindo o glúteo.' },
  ponte:   { nome: 'Ponte de glúteo', grupo: 'Pernas', onde: 'c', faixa: [12, 20], series: 3, desc: 60, iso: true,
    como: 'Deitado, joelhos dobrados, pés no chão. Suba o quadril contraindo o glúteo e segure 1 s em cima. Ficou fácil? Ponha o halter no quadril.' },
  panturrilha: { nome: 'Panturrilha em pé', grupo: 'Pernas', onde: 'ca', faixa: [12, 20], series: 3, desc: 45, iso: true,
    como: 'Na ponta de um degrau (ou no chão), suba na ponta dos pés o máximo que der, segure 1 s e desça devagar até alongar. Na academia, use a máquina de panturrilha.' },
  legpress: { nome: 'Leg press 45°', grupo: 'Pernas', onde: 'a', carga: true, faixa: [10, 15], series: 3, desc: 90,
    como: 'Costas e quadril colados no banco, pés no meio da plataforma na largura dos ombros. Destrave, desça até os joelhos chegarem perto de 90° sem tirar o quadril do banco e empurre sem travar os joelhos no final.' },
  agachBarra: { nome: 'Agachamento com barra', grupo: 'Pernas', onde: 'a', carga: true, faixa: [8, 12], series: 3, desc: 120,
    como: 'Barra apoiada no trapézio (atrás do pescoço), mãos firmes. Desça com o quadril para trás e peito alto até as coxas ficarem paralelas ao chão; suba empurrando o chão. Comece no Smith se for a primeira vez.' },
  extensora: { nome: 'Cadeira extensora', grupo: 'Pernas', onde: 'a', carga: true, iso: true, faixa: [10, 15], series: 3, desc: 60,
    como: 'Ajuste o encosto para o joelho ficar alinhado com o eixo da máquina e o rolo logo acima do tornozelo. Estique as pernas, segure 1 s em cima e desça devagar.' },
  flexora: { nome: 'Mesa flexora', grupo: 'Pernas', onde: 'a', carga: true, iso: true, faixa: [10, 15], series: 3, desc: 60,
    como: 'Deitado de barriga para baixo, rolo logo acima do calcanhar, joelho fora do banco. Traga o calcanhar em direção ao bumbum sem tirar o quadril do banco e volte devagar.' },
  stiff:   { nome: 'Stiff com barra', grupo: 'Pernas', onde: 'a', carga: true, faixa: [8, 12], series: 3, desc: 90,
    como: 'Barra na frente das coxas, joelhos levemente dobrados. Leve o quadril para trás descendo a barra rente às pernas, coluna reta, até sentir a parte de trás da coxa. Volte contraindo o glúteo.' },
  flexao:  { nome: 'Flexão', grupo: 'Peito', onde: 'c', faixa: [6, 15], series: 3, desc: 75,
    niveis: ['na parede', 'inclinada (mesa/sofá)', 'com joelho no chão', 'completa', 'pés elevados'],
    como: 'Mãos um pouco mais abertas que os ombros, corpo reto como uma prancha, desça o peito até perto do apoio e empurre de volta.' },
  supino:  { nome: 'Supino reto', grupo: 'Peito', onde: 'a', carga: true, faixa: [8, 12], series: 3, desc: 120,
    como: 'Deitado no banco, olhos embaixo da barra, pés firmes no chão. Mãos um pouco mais abertas que os ombros. Desça a barra até encostar no meio do peito, cotovelos a uns 45° do corpo, e empurre.' },
  supinoInc: { nome: 'Supino inclinado com halteres', grupo: 'Peito', onde: 'a', carga: true, faixa: [8, 12], series: 3, desc: 90,
    como: 'Banco a 30–45°. Halteres na altura do peito, desça até sentir alongar o peito e empurre para cima juntando levemente em cima.' },
  remada:  { nome: 'Remada unilateral', grupo: 'Costas', onde: 'ca', halter: true, cada: true, faixa: [8, 15], series: 3, desc: 75,
    como: 'Apoie mão e joelho num banco, cadeira ou sofá, costas retas. Puxe o halter até a cintura levando o cotovelo para trás. Desça devagar.' },
  puxada:  { nome: 'Puxada frontal', grupo: 'Costas', onde: 'a', carga: true, faixa: [8, 12], series: 3, desc: 90,
    como: 'Coxas presas no apoio, mãos mais abertas que os ombros. Puxe a barra até a parte de cima do peito, levando os cotovelos para baixo e o peito para cima. Volte devagar com os braços esticados.' },
  remadaBaixa: { nome: 'Remada baixa (cabo)', grupo: 'Costas', onde: 'a', carga: true, faixa: [10, 12], series: 3, desc: 90,
    como: 'Sentado, pés na plataforma, joelhos levemente dobrados, coluna reta. Puxe o triângulo até a barriga, juntando as escápulas, e volte esticando os braços sem curvar as costas.' },
  ombro:   { nome: 'Desenvolvimento de ombro', grupo: 'Ombros', onde: 'ca', halter: true, cada: true, faixa: [8, 15], series: 3, desc: 75,
    como: 'Sentado ou em pé, halter na altura do ombro. Empurre para cima sem arquear a lombar e desça controlando.' },
  rosca:   { nome: 'Rosca bíceps', grupo: 'Braços', onde: 'ca', halter: true, cada: true, iso: true, faixa: [10, 15], series: 2, desc: 60,
    como: 'Cotovelo colado no corpo, suba o halter sem balançar o tronco e desça devagar.' },
  roscaBarra: { nome: 'Rosca direta com barra', grupo: 'Braços', onde: 'a', carga: true, iso: true, faixa: [8, 12], series: 3, desc: 60,
    como: 'Em pé, barra nas mãos com palmas para frente, cotovelos colados no corpo. Suba sem jogar o tronco para trás e desça devagar.' },
  triceps: { nome: 'Tríceps francês', grupo: 'Braços', onde: 'c', halter: true, iso: true, faixa: [10, 15], series: 2, desc: 60,
    como: 'Segure o halter com as duas mãos atrás da cabeça, cotovelos apontando para cima. Estique os braços sem abrir os cotovelos.' },
  tricepsPulley: { nome: 'Tríceps no pulley', grupo: 'Braços', onde: 'a', carga: true, iso: true, faixa: [10, 15], series: 3, desc: 60,
    como: 'De frente para o cabo, cotovelos colados na lateral do corpo. Empurre a barra (ou corda) para baixo até esticar os braços e volte só até 90°, sem mexer os cotovelos.' },
  remadaCurvada: { nome: 'Remada curvada com halter', grupo: 'Costas', onde: 'c', halter: true, faixa: [10, 15], series: 3, desc: 75,
    como: 'Substitui a barra fixa. Em pé, joelhos levemente dobrados, incline o tronco para frente com a coluna reta. Segure o halter com as duas mãos e puxe até a barriga, juntando as escápulas. Desça devagar.' },
  superman: { nome: 'Superman (costas no chão)', grupo: 'Costas', onde: 'c', iso: true, faixa: [10, 15], series: 3, desc: 45,
    como: 'Deitado de barriga para baixo, braços esticados à frente. Tire braços, peito e pernas do chão ao mesmo tempo, segure 2 s e desça devagar. Fortalece costas e lombar, sem precisar de barra.' },
  prancha: { nome: 'Prancha', grupo: 'Abdômen', onde: 'ca', seg: true, faixa: [20, 60], series: 3, desc: 60,
    como: 'Antebraços no chão, corpo reto da cabeça ao calcanhar. Contraia abdômen e glúteo; não deixe o quadril cair.' },
  abdominal: { nome: 'Abdominal supra', grupo: 'Abdômen', onde: 'ca', iso: true, faixa: [12, 20], series: 3, desc: 45,
    como: 'Deitado, joelhos dobrados, mãos cruzadas no peito. Tire só as escápulas do chão contraindo o abdômen (não puxe o pescoço) e desça devagar.' },
};
// movimentos dos circuitos (não entram na ficha de força)
const MOVS_CARDIO = {
  joelhoAlto: ['Corrida parada com joelho alto', 'Corra no lugar subindo os joelhos até a altura do quadril, braços acompanhando.'],
  marcha: ['Marcha parada', 'Marche no lugar subindo bem os joelhos, sem pular. Baixo impacto.'],
  escalador: ['Escalador (mountain climber)', 'Em posição de flexão, traga um joelho de cada vez em direção ao peito, rápido, sem levantar o quadril.'],
  burpee: ['Burpee', 'Agache, apoie as mãos, jogue as pernas para trás (prancha), volte e salte com os braços para cima.'],
  sombra: ['Soco no ar (sombra)', 'Base de boxe, solte socos alternados no ar, girando o quadril, mãos voltando ao rosto.'],
  avancoTras: ['Avanço para trás', 'Dê um passo para trás e desça até o joelho de trás quase tocar o chão. Volte e troque de perna.'],
  agacha: ['Agachamento livre', 'Desça com o quadril para trás até as coxas ficarem paralelas ao chão e suba.'],
  sentaLevanta: ['Sentar e levantar', 'Sente e levante da cadeira sem usar as mãos.'],
  corda: ['Pular corda', 'Pulos baixos na ponta dos pés; o giro vem dos punhos, não dos braços.'],
};
const GOLPES_ANIM = [['jab', '1 · Jab', 'Mão da frente, rápido e reto, volta para o rosto.'], ['direto', '2 · Direto', 'Mão de trás: gire o quadril e o pé de trás.'],
  ['gancho', '3 · Gancho', 'Cotovelo na altura do ombro, gire o tronco; braço em “L”.'], ['uppercut', '5/6 · Uppercut', 'Dobre um pouco os joelhos e suba o soco de baixo para cima.'],
  ['esquiva', 'E · Esquiva', 'Dobre os joelhos e desça o tronco, olhando para frente, mãos na guarda.']];

const FICHAS = {
  A:  { nome: 'Treino A', ex: ['goblet', 'flexao', 'remada', 'terra', 'prancha'] },
  B:  { nome: 'Treino B', ex: ['avanco', 'ombro', 'barra', 'ponte', 'rosca', 'triceps'] },
  GA: { nome: 'Academia A', ex: ['legpress', 'supino', 'puxada', 'stiff', 'ombro', 'prancha'] },
  GB: { nome: 'Academia B', ex: ['agachBarra', 'supinoInc', 'remadaBaixa', 'flexora', 'roscaBarra', 'tricepsPulley'] },
  S1: { nome: 'Superior 1', ex: ['supino', 'puxada', 'ombro', 'remadaBaixa', 'roscaBarra', 'tricepsPulley'] },
  I1: { nome: 'Inferior 1', ex: ['agachBarra', 'legpress', 'flexora', 'extensora', 'panturrilha', 'prancha'] },
  S2: { nome: 'Superior 2', ex: ['supinoInc', 'remadaBaixa', 'puxada', 'ombro', 'tricepsPulley', 'rosca'] },
  I2: { nome: 'Inferior 2', ex: ['stiff', 'legpress', 'avanco', 'extensora', 'panturrilha', 'abdominal'] },
};
// troca exercícios de impacto quando o plano pede pegar leve nas articulações
const TROCA_LEVE = { avanco: 'sentaLevanta', agachBarra: 'legpress' };

// ---------- plano: molda o treino pelo objetivo, peso e avaliação ----------
const BASE_OBJ = {
  perder: { nome: 'Perder gordura', series: 3, faixa: [12, 15], desc: 60, forca: 3, cardio: 3 },
  perderRapido: { nome: 'Perder rápido', series: 3, faixa: [10, 15], desc: 45, forca: 3, cardio: 4 },
  manter: { nome: 'Manter', series: 3, faixa: [8, 12], desc: 90, forca: 3, cardio: 2 },
  ganhar: { nome: 'Ganhar massa', series: 4, faixa: [6, 10], desc: 120, forca: 4, cardio: 1 },
};
function planoTreino() {
  const p = db.perfil, obj = BASE_OBJ[p.objetivo] ? p.objetivo : 'perder', local = localTreino();
  const pl = { ...BASE_OBJ[obj], faixa: [...BASE_OBJ[obj].faixa], obj, local, leve: false, motivos: [] };
  const peso = pesoAtual(), imc = peso && p.altura ? peso / (p.altura / 100) ** 2 : null;
  const avs = typeof avalsOrd === 'function' ? avalsOrd() : [];
  const ult = avs.at(-1), cu = ult ? calcular(ult) : null, pct = cu?.pct ?? null;
  const altoPct = p.sexo === 'F' ? 38 : 30, baixoPct = p.sexo === 'F' ? 22 : 14;

  if ((pct != null && pct >= altoPct) || (imc != null && imc >= 35)) {
    pl.leve = true;
    pl.motivos.push(`🦵 ${pct != null ? `${num(pct)}% de gordura` : `IMC ${num(imc)}`}: cardio de <b>baixo impacto</b> (sem pulos) e trocas que poupam os joelhos. Quando baixar de ${pct != null ? `${altoPct}%` : 'IMC 35'}, os pulos voltam.`);
  }
  if (obj.startsWith('perder') && pct != null && pct <= baixoPct)
    pl.motivos.push(`✅ ${num(pct)}% de gordura já é bem baixo. Pense em mudar o foco para <b>Manter</b> ou <b>Ganhar massa</b>.`);
  if (avs.length >= 2) {
    const ca = calcular(avs.at(-2)), dp = ult.peso - avs.at(-2).peso;
    if (ca.mm != null && cu.mm != null && dp < -1 && (ca.mm - cu.mm) / -dp > 0.3) {
      const cortaCardio = pl.cardio > 2, maisSerie = pl.series < 4;
      pl.series = Math.min(4, pl.series + 1); pl.cardio = Math.min(pl.cardio, 2); pl.forca = Math.max(pl.forca, 3);
      pl.motivos.push(`💪 Na última avaliação ${num(ca.mm - cu.mm)} kg dos ${num(-dp)} kg perdidos foram massa magra: ${[maisSerie ? '<b>+1 série</b> nos exercícios de força' : 'força no máximo de séries', cortaCardio ? 'cardio limitado a 2×' : ''].filter(Boolean).join(' e ')}. Capriche na proteína.`);
    } else if (ca.mm != null && cu.mm != null && cu.mm >= ca.mm && dp < 0)
      pl.motivos.push('🔥 Última avaliação: perdeu peso sem perder massa magra. Plano mantido.');
  }
  const r = ritmoSemanal();
  if (r && peso && obj === 'ganhar' && r.kg < 0) pl.motivos.push(`⚠️ Foco em ganhar massa, mas o peso está caindo (${num(r.kg)} kg/semana). Com o Mounjaro isso é esperado: priorize proteína e não falte nos treinos de força.`);
  if (r && peso && r.kg < -peso * (obj === 'perderRapido' ? 0.012 : 0.01)) {
    pl.cardio = Math.min(pl.cardio, 2);
    if (obj !== 'ganhar') pl.motivos.push(`⚡ Está perdendo rápido (${num(r.kg)} kg/semana, mais de 1% do peso): força em primeiro lugar e cardio moderado, para o que sai ser gordura.`);
  }
  if (p.pesoMeta && peso) {
    if (obj.startsWith('perder') && peso <= p.pesoMeta + 0.5) pl.motivos.push('🏆 Você chegou no peso meta! Que tal mudar o foco para <b>Manter</b>?');
    else if (obj.startsWith('perder')) pl.motivos.push(`🎯 Faltam <b>${num(peso - p.pesoMeta)} kg</b> para a meta de ${num(p.pesoMeta)} kg.`);
    else if (obj === 'ganhar' && peso < p.pesoMeta) pl.motivos.push(`🎯 Faltam <b>${num(p.pesoMeta - peso)} kg</b> para a meta. Coma com superávit leve e progrida as cargas.`);
  }
  // pouca massa magra (índice de massa magra = massa magra ÷ altura²)
  if (cu?.mm && p.altura) {
    const imm = cu.mm / (p.altura / 100) ** 2, lim = p.sexo === 'F' ? 14.5 : 17.5;
    pl.imm = imm;
    if (imm < lim) {
      pl.massaBaixa = true; pl.forca = Math.max(pl.forca, 3); pl.series = Math.max(pl.series, 3);
      if (obj !== 'ganhar') pl.faixa = [8, 12];
      pl.motivos.push(`🦴 Pouca massa magra para a sua altura (índice ${num(imm)}; bom é acima de ${num(lim)}): a força vem antes do cardio e as repetições ficam em <b>8 a 12</b>, mais pesadas, para construir músculo enquanto perde gordura.`);
    }
  }
  // onde está a maior parte da gordura (dobras da última avaliação)
  const reg = ult ? regiaoGordura(ult) : null;
  if (reg) {
    pl.regiao = reg.regiao;
    if (reg.regiao === 'tronco') {
      pl.finalizador = true;
      if (obj.startsWith('perder')) pl.cardio = Math.min(5, pl.cardio + 1);
      pl.motivos.push(`🎯 Sua gordura está mais concentrada na <b>barriga e tronco</b>${reg.rce ? ` (cintura/altura ${num(reg.rce, 2)}${reg.rce >= 0.5 ? ', acima de 0,5: é a gordura que mais pesa na saúde' : ''})` : ''}. Não existe queimar gordura só de um lugar, mas é a que mais responde a cardio + déficit: <b>+1 cardio</b>, <b>finalizador de 6 min</b> depois da força e abdômen/prancha nos treinos.`);
    } else if (reg.regiao === 'pernas') {
      pl.motivos.push('🎯 Sua gordura está mais nas <b>pernas</b>: os exercícios de perna (agachamento, avanço, terra) são os que mais gastam energia, então eles abrem cada treino. Gordura da perna costuma ser a última a sair, tenha paciência.');
    } else if (reg.regiao === 'bracos') {
      pl.motivos.push('🎯 Sua gordura está mais nos <b>braços</b>: ela sai junto com o resto do corpo; os exercícios de braço deixam o músculo firme por baixo.');
    }
  }
  // perder rápido: mais cardio e finalizador, com freio automático
  if (obj === 'perderRapido') {
    pl.finalizador = true;
    if (freioRapido()) {
      pl.cardio = Math.min(pl.cardio, 3);
      pl.motivos.push(`🛑 <b>Freio automático:</b> ${freioRapido()} Cardio voltou para 3× e a dieta para o déficit normal até estabilizar.`);
    } else pl.motivos.push('⚡ <b>Perder rápido</b>: 4 a 5 cardios por semana, finalizador depois da força, descanso curto (45 s) e déficit maior na dieta. A força continua 3× para o que sai ser gordura, não músculo. Avise seu médico: perder rápido aumenta o risco de pedra na vesícula (dor forte do lado direito da barriga = procurar atendimento).');
  }

  if (p.idade >= 50) { pl.desc += 15; pl.motivos.push('⏱️ Acima de 50 anos: descanso um pouco maior entre as séries.'); }
  if (!ult) pl.motivos.push('📏 Faça uma avaliação (Corpo → Dobras e medidas) para o plano se ajustar ao seu % de gordura e massa magra.');

  pl.rotacao = local === 'academia' ? (obj === 'ganhar' ? ['S1', 'I1', 'S2', 'I2'] : ['GA', 'GB']) : ['A', 'B'];
  pl.cardioTipos = local === 'academia' ? ['bike', 'esteira']
    : local === 'casaBoxe' ? (pl.leve ? ['boxe', 'caminhada'] : ['boxe', 'corda'])
    : (pl.leve ? ['circuitoLeve', 'caminhada'] : ['circuito', 'caminhada']);
  return pl;
}
const exFicha = (f, pl = planoTreino()) => FICHAS[f].ex.flatMap(id => id === 'barra' && db.perfil.semBarra ? ['remadaCurvada', 'superman'] : [pl.leve && TROCA_LEVE[id] ? TROCA_LEVE[id] : id])
  .filter((id, i, a) => !(pl.regiao === 'tronco' && id === 'rosca' && a.length > 5)) // troca 1 isolado de braço por abdômen
  .concat(pl.regiao === 'tronco' && !FICHAS[f].ex.some(id => ['prancha', 'abdominal'].includes(id)) ? [FICHAS[f].ex.includes('prancha') ? 'abdominal' : 'prancha'] : []);

// ---------- onde está a gordura (pelas dobras) ----------
const GRUPOS_DOBRA = { tronco: ['abdominal', 'suprailiaca', 'supraespinhal', 'subescapular', 'axilar', 'peitoral'], bracos: ['triceps', 'biceps'], pernas: ['coxa', 'panturrilha'] };
function regiaoGordura(av) {
  const media = ds => { const v = ds.map(d => valorDobra(av.dobras?.[d])).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const m = Object.fromEntries(Object.entries(GRUPOS_DOBRA).map(([k, ds]) => [k, media(ds)]));
  const rce = av.circ?.cintura && av.altura ? av.circ.cintura / av.altura : null;
  // referência: no tronco as dobras são naturalmente ~1,3× as dos membros
  const peso = { tronco: 1 / 1.3, bracos: 1, pernas: 1 };
  const cand = Object.entries(m).filter(([, v]) => v != null).map(([k, v]) => [k, v * peso[k]]).sort((a, b) => b[1] - a[1]);
  if (!cand.length) return rce >= 0.5 ? { regiao: 'tronco', rce, medias: m } : null;
  let regiao = cand[0][0];
  if (rce >= 0.55) regiao = 'tronco';
  return { regiao, rce, medias: m };
}
const seriesEx = (id, pl) => { const e = EXERCICIOS[id]; return e.seg ? 3 : e.iso ? Math.max(2, pl.series - 1) : pl.series; };
const faixaEx = (id, pl) => { const e = EXERCICIOS[id]; return e.seg ? e.faixa : e.iso ? [pl.faixa[0] + 2, pl.faixa[1] + 3] : pl.faixa; };
const descEx = (id, pl) => { const e = EXERCICIOS[id]; return e.seg ? 60 : e.iso ? Math.max(45, pl.desc - 30) : pl.desc; };
const usaCarga = id => EXERCICIOS[id].carga || (EXERCICIOS[id].halter && localTreino() === 'academia');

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
const CIRC_FORTE = ['agacha', 'joelhoAlto', 'escalador', 'sombra', 'avancoTras', 'burpee'];
const CIRC_LEVE = ['marcha', 'agacha', 'sombra', 'avancoTras', 'sentaLevanta'];
const PRESETS = [
  { id: 'boxe1', tipo: 'boxe', nome: '🥊 Boxe iniciante', rounds: 3, trab: 120, desc: 60, combos: true },
  { id: 'boxe2', tipo: 'boxe', nome: '🥊 Boxe', rounds: 5, trab: 180, desc: 60, combos: true },
  { id: 'corda1', tipo: 'corda', nome: '🪢 Corda iniciante', rounds: 10, trab: 30, desc: 30 },
  { id: 'corda2', tipo: 'corda', nome: '🪢 Corda intermediária', rounds: 10, trab: 60, desc: 30 },
  { id: 'circuito1', tipo: 'circuito', nome: '🔥 Circuito em casa', rounds: 12, trab: 30, desc: 30, exs: CIRC_FORTE },
  { id: 'circuito2', tipo: 'circuito', nome: '🔥 Circuito puxado', rounds: 18, trab: 40, desc: 20, exs: CIRC_FORTE },
  { id: 'circuitoLeve1', tipo: 'circuitoLeve', nome: '🌿 Circuito sem pulos', rounds: 10, trab: 30, desc: 30, exs: CIRC_LEVE },
  { id: 'circuitoLeve2', tipo: 'circuitoLeve', nome: '🌿 Circuito sem pulos +', rounds: 15, trab: 40, desc: 20, exs: CIRC_LEVE },
  { id: 'bike1', tipo: 'bike', nome: '🚴 Bike intervalada', rounds: 6, trab: 30, desc: 90, contaDesc: true },
  { id: 'bike2', tipo: 'bike', nome: '🚴 Bike intervalada +', rounds: 10, trab: 40, desc: 80, contaDesc: true },
  { id: 'esteira1', tipo: 'esteira', nome: '🚶 Esteira inclinada 25 min', rounds: 1, trab: 1500, desc: 0 },
  { id: 'esteira2', tipo: 'esteira', nome: '🚶 Esteira inclinada 40 min', rounds: 1, trab: 2400, desc: 0 },
  { id: 'corda3', tipo: 'corda', nome: '🪢 Corda avançada', rounds: 12, trab: 90, desc: 30 },
  { id: 'caminhada1', tipo: 'caminhada', nome: '🚶 Caminhada 30 min', rounds: 1, trab: 1800, desc: 0 },
  { id: 'final1', tipo: 'circuito', nome: '⚡ Finalizador 6 min', rounds: 9, trab: 25, desc: 15, exs: CIRC_FORTE },
  { id: 'finalLeve1', tipo: 'circuitoLeve', nome: '⚡ Finalizador sem pulos', rounds: 9, trab: 25, desc: 15, exs: CIRC_LEVE },
  { id: 'caminhada2', tipo: 'caminhada', nome: '🚶 Caminhada 45 min', rounds: 1, trab: 2700, desc: 0 },
];
// todos os tipos de cardio que dá para escolher (independente do local)
const TIPOS_CARDIO = ['corda', 'boxe', 'circuito', 'circuitoLeve', 'caminhada', 'bike', 'esteira'];
const CARDIO_PULOS = ['corda', 'circuito'];
const cardioEscolhido = pl => TIPOS_CARDIO.includes(db.perfil.cardioEscolha) ? db.perfil.cardioEscolha : pl.cardioTipos[0];
const PRESETS_LOCAL = { casa: ['circuito', 'circuitoLeve'], casaBoxe: ['boxe', 'corda', 'circuito', 'circuitoLeve'], academia: ['bike', 'esteira'] };
// Compendium of Physical Activities
const MET = { boxe: 5.5, corda: 11, caminhada: 3.5, circuito: 8, circuitoLeve: 4.5, bike: 7, esteira: 5.5, outro: 5 };
const NOMES_TIPO = { boxe: '🥊 Boxe', corda: '🪢 Corda', circuito: '🔥 Circuito', circuitoLeve: '🌿 Circuito leve', bike: '🚴 Bike', esteira: '🚶 Esteira', caminhada: '🚶 Caminhada', outro: '🏃 Outro' };

const fmtTempo = s => `${Math.floor(s / 60)}:${z(Math.floor(s % 60))}`;
const kcal = (tipo, min) => Math.round((MET[tipo] || 5) * (pesoAtual() || 80) * min / 60);

// ---------- histórico e sugestões ----------
const treinosOrd = () => [...db.treinos].sort((a, b) => a.data.localeCompare(b.data) || a.ts - b.ts);
const ultimoComEx = id => treinosOrd().reverse().find(t => t.ex && t.ex[id]);
const nivelEx = id => db.exNivel[id] ?? 1;
function proximaFicha(pl = planoTreino()) {
  const u = treinosOrd().reverse().find(t => t.tipo === 'forca' && pl.rotacao.includes(t.ficha));
  return u ? pl.rotacao[(pl.rotacao.indexOf(u.ficha) + 1) % pl.rotacao.length] : pl.rotacao[0];
}
const inicioSemana = (d = hoje()) => addDias(d, -((parse(d).getDay() + 6) % 7));
function treinosSemana() { const i = inicioSemana(); return db.treinos.filter(t => t.data >= i && t.data <= addDias(i, 6)); }
function diaLeve() {
  const s = db.dias[hoje()]?.sint || {};
  return (s.enjoo || 0) >= 3 || (s.vomito || 0) >= 2 || (s.tontura || 0) >= 3 || (s.cansaco || 0) >= 4
    || (typeof dorPedeLeve === 'function' && !!dorPedeLeve());
}
// ---------- ajuste do dia: olha ontem e hoje ----------
const REG_GRUPO = { Coxas: 'Pernas', Panturrilha: 'Pernas', 'Glúteos': 'Pernas', Joelho: 'Pernas', Lombar: 'Pernas', Costas: 'Costas', Peito: 'Peito', Ombros: 'Ombros', 'Braços': 'Braços', 'Abdômen': 'Abdômen' };
function ajusteDia(ds = hoje()) {
  const x = db.dias[ds] || {}, ontem = addDias(ds, -1), xo = db.dias[ontem] || {}, s = x.sint || {};
  const aj = { tirar: new Set(), menos: new Set(), global: 0, desc: 0, motivos: [], bom: false };
  // dor de hoje
  const dor = typeof avaliarDor === 'function' ? avaliarDor(ds) : null;
  const grupos = (x.dor?.reg || []).map(r => REG_GRUPO[r]).filter(Boolean);
  if (dor && grupos.length) {
    if (dor.leve && dor.nivel !== 'normal') { grupos.forEach(g => aj.tirar.add(g)); aj.motivos.push(`🩹 Dor que pede cuidado em ${x.dor.reg.join(', ').toLowerCase()}: exercícios de <b>${[...aj.tirar].join(', ').toLowerCase()}</b> ficam fora hoje.`); }
    else if (x.dor.n >= 2) { grupos.forEach(g => aj.menos.add(g)); aj.motivos.push(`💪 Dor de treino em ${x.dor.reg.join(', ').toLowerCase()}: <b>1 série a menos</b> em ${[...aj.menos].join(', ').toLowerCase()} e carga leve.`); }
  }
  // treino de ontem
  const trOntem = db.treinos.filter(t => t.data === ontem && t.tipo === 'forca' && t.ex);
  if (trOntem.length) {
    const gOntem = [...new Set(trOntem.flatMap(t => Object.keys(t.ex).map(id => EXERCICIOS[id]?.grupo).filter(Boolean)))];
    if (gOntem.length) aj.motivos.push(`📅 Ontem você treinou ${gOntem.join(', ').toLowerCase()}: esses músculos ainda estão se recuperando (48 h).`);
  }
  // check-list dos últimos treinos: completou as séries planejadas?
  const ult2 = db.treinos.filter(t => t.tipo === 'forca' && t.plan && t.data < ds).slice(-2);
  if (ult2.length === 2) {
    const pct = ult2.reduce((a, t) => a + t.feitas, 0) / ult2.reduce((a, t) => a + t.plan, 0);
    if (pct < 0.75) { aj.global = -1; aj.motivos.push(`📉 Nos 2 últimos treinos você completou ${Math.round(pct * 100)}% das séries: diminuí o volume para caber no seu ritmo. Quando completar tudo de novo, ele volta.`); }
  }
  // sono, comida de ontem, sintomas, jejum
  if (x.sono && x.sono < 6) { aj.global = -1; aj.desc += 15; aj.motivos.push(`😴 Dormiu ~${x.sono} h: <b>1 série a menos</b> em tudo e descanso maior. Treino curto e bem feito vale mais hoje.`); }
  const comeuOntem = (xo.ref && Object.values(xo.ref).some(a => a.length)) ? totaisDia(ontem).kcal : null;
  if (comeuOntem != null && comeuOntem < metasDieta().piso * 0.75) { aj.global = -1; aj.motivos.push(`🍽️ Ontem você comeu pouco (${Math.round(comeuOntem)} kcal): energia menor hoje, volume reduzido. Coma algo com carboidrato e proteína 1 a 2 h antes.`); }
  if ((s.enjoo || 0) === 2 || (s.cansaco || 0) === 3 || (s.tontura || 0) === 2) { aj.global = -1; aj.motivos.push('🤢 Sintomas moderados hoje: 1 série a menos e pare se a tontura aumentar.'); }
  if (ds === hoje() && typeof jejumAgora === 'function') { const j = jejumAgora(); if (j && j.horas >= 5 && new Date().getHours() >= 8) aj.motivos.push(`⏳ Você está há ${Math.floor(j.horas)} h sem comer: faça um lanche leve com proteína antes de treinar.`); }
  const nOntem = typeof notaDia === 'function' ? notaDia(ontem) : null;
  if (!aj.global && !aj.tirar.size && !aj.menos.size && (x.sono || 0) >= 7 && (nOntem?.nota || 0) >= 70) {
    aj.bom = true; aj.motivos.push(`🚀 Ontem foi um dia bom (nota ${nOntem.nota}) e você dormiu bem: <b>dia de tentar progredir</b> (+1 repetição ou mais carga).`);
  }
  return aj;
}

const presetDe = tipo => PRESETS.find(x => x.id === `${tipo}${db.treinos.filter(t => t.tipo === tipo).length >= 4 ? 2 : 1}`) ? `${tipo}${db.treinos.filter(t => t.tipo === tipo).length >= 4 ? 2 : 1}` : null;
function rotulo(t) {
  if (t.tipo === 'forca') return t.ficha === 'barra' ? '🔝 Barra' : `💪 ${t.nome || FICHAS[t.ficha]?.nome || 'Força'}`;
  return NOMES_TIPO[t.tipo] || t.tipo;
}

function sugestaoHoje() {
  const feitos = db.treinos.filter(t => t.data === hoje());
  if (feitos.length) return { txt: `✅ Já treinou hoje: ${feitos.map(rotulo).join(', ')}. Boa!` };
  const pl = planoTreino();
  if (diaLeve()) return pl.local === 'academia'
    ? { txt: `${(typeof dorPedeLeve === 'function' && dorPedeLeve()) || '😮‍💨 Você marcou sintomas fortes hoje.'} Prefira algo leve: esteira devagar ou alongamento. Descansar também conta.`, acao: 'timer', id: 'esteira1', btn: 'Esteira leve' }
    : { txt: `${(typeof dorPedeLeve === 'function' && dorPedeLeve()) || '😮‍💨 Você marcou sintomas fortes hoje.'} Prefira algo leve: caminhada curta ou alongamento. Descansar também conta.` };
  const sem = treinosSemana(), forca = sem.filter(t => t.tipo === 'forca' && t.ficha !== 'barra').length;
  const fullBody = !['S1', 'I1', 'S2', 'I2'].includes(pl.rotacao[0]);
  const ontemForca = db.treinos.some(t => t.data === addDias(hoje(), -1) && t.tipo === 'forca');
  if (forca < pl.forca && typeof gerarTreinos === 'function') {
    const G = gerarTreinos();
    if (G.descansado && G.ops[0].ex.length >= 3) return { txt: `💪 Dia de força (${forca}/${pl.forca} na semana). Montei 2 opções para hoje: <b>${G.ops[0].nome.replace(/^\S+\s/, '')}</b> ou <b>${G.ops[1].nome.replace(/^\S+\s/, '')}</b>.`, acao: 'gerado', id: 0, btn: `Começar ${G.ops[0].nome.replace(/^\S+\s/, '')} (~${G.ops[0].min} min)` };
  } else if (forca < pl.forca && !(fullBody && ontemForca)) {
    const f = proximaFicha(pl);
    return { txt: `💪 Dia de força: <b>${FICHAS[f].nome}</b> (${forca}/${pl.forca} na semana).`, acao: 'ficha', id: f, btn: `Começar ${FICHAS[f].nome}` };
  }
  const cardio = sem.filter(t => t.tipo !== 'forca');
  if (cardio.length < pl.cardio) {
    const ult = cardio.at(-1)?.tipo, tipo = TIPOS_CARDIO.includes(db.perfil.cardioEscolha) ? db.perfil.cardioEscolha : (pl.cardioTipos.find(t => t !== ult) || pl.cardioTipos[0]), id = presetDe(tipo);
    return id ? { txt: `❤️ Dia de cardio: <b>${NOMES_TIPO[tipo]}</b> (${cardio.length}/${pl.cardio} na semana).`, acao: 'timer', id, btn: 'Começar' }
      : { txt: `❤️ Dia de cardio: <b>caminhada de 30 a 40 min</b> em ritmo que dê para conversar. Depois registre em “Registrar sem timer”.` };
  }
  return { txt: '😴 Semana bem treinada! Hoje pode descansar ou fazer uma caminhada.' };
}

function dica(id, x) {
  const e = EXERCICIOS[id], u = ultimoComEx(id)?.ex[id];
  const [mn, mx] = x?.faixa || faixaEx(id, planoTreino()), nSeries = x?.series?.length || e.series;
  if (!u) return usaCarga(id) ? 'Primeira vez: escolha uma carga que deixe 2 a 3 repetições sobrando no fim da série e anote o peso.' : 'Primeira vez: vá num ritmo confortável e anote quantas fez.';
  if (e.niveis && u.nivel !== nivelEx(id)) return 'Nível novo: comece com calma.';
  const s = u.series;
  if (s.length >= nSeries && s.every(v => v >= mx)) {
    if (e.niveis && nivelEx(id) < e.niveis.length - 1) return `🔥 Bateu o topo! Suba para o nível “${e.niveis[nivelEx(id) + 1]}”.`;
    if (e.seg) return '🔥 Bateu o topo! Faça +1 série ou segure mais tempo.';
    if (usaCarga(id) && u.kg) return `🔥 Bateu o topo com ${num(u.kg)} kg! Hoje suba para <b>${num(Math.max(u.kg + 1, Math.round(u.kg * 1.05 / 2.5) * 2.5))} kg</b> (ou o próximo peso da máquina).`;
    if (e.halter) return '🔥 Bateu o topo! Hoje desça em 3 segundos em cada repetição (fica bem mais difícil com o mesmo peso).';
    return '🔥 Bateu o topo! Faça uma série a mais.';
  }
  if (s.some(v => v < mn)) return usaCarga(id) && u.kg ? `Mantenha ${num(u.kg)} kg e capriche na técnica.` : 'Mantenha e capriche na técnica.';
  return usaCarga(id) && u.kg ? `Mesma carga (${num(u.kg)} kg), tente +1 repetição em cada série.` : 'Tente +1 repetição em cada série.';
}

function progressoBarra() {
  const f = db.barra.fase, F = FASES_BARRA[f];
  const ok = new Set(db.barra.logs.filter(l => l.fase === f && l.series.length >= F.series && l.series.every(v => v >= F.meta)).map(l => l.data));
  return ok.size;
}

// ---------- telas ----------
// cartão "como fazer": animação + texto + vídeo
function blocoComoFazer(animId, nome, como, aberto = false) {
  return `<div class="comofazer">
    ${MOV[animId] ? `<div class="exanim">${animacao(animId)}</div>` : ''}
    <div><p>${como}</p>
    <a class="btn fantasma video" href="${linkVideo(nome)}" target="_blank" rel="noopener">▶ Ver vídeos no YouTube</a></div></div>`;
}

function cardPlano(pl) {
  const L = LOCAIS_TREINO;
  return `<section class="card"><h2>🎯 Seu plano</h2>
    <p class="suave" style="margin:0 0 4px">Onde você treina?</p>
    <div class="chips">${Object.entries(L).map(([k, l]) => `<button class="chip ${pl.local === k ? 'on' : ''}" data-acao="localTreino" data-k="${k}">${l.ic} ${l.nome}</button>`).join('')}</div>
    <p class="suave" style="margin:8px 0 4px">Foco</p>
    <div class="chips">${Object.entries(BASE_OBJ).map(([k, o]) => `<button class="chip ${pl.obj === k ? 'on' : ''}" data-acao="objTreino" data-k="${k}">${{ perder: '🔥', perderRapido: '⚡', manter: '⚖️', ganhar: '💪' }[k]} ${o.nome}</button>`).join('')}</div>
    <div class="stats" style="margin-top:12px">
      <div><b>${pl.forca}×</b><span>força/semana</span></div>
      <div><b>${pl.cardio}×</b><span>cardio/semana</span></div>
      <div><b>${pl.series}×${pl.faixa[0]}–${pl.faixa[1]}</b><span>séries × reps</span></div>
    </div>
    <p class="suave">Descanso de ${fmtTempo(pl.desc)} entre séries · ${L[pl.local].txt}${pl.leve ? ' · <b style="color:var(--laranja)">baixo impacto</b>' : ''}.</p>
    ${pl.motivos.length ? `<details ${pl.motivos.length ? 'open' : ''}><summary>Por que esse plano</summary><ul>${pl.motivos.map(m => `<li>${m}</li>`).join('')}</ul></details>` : ''}
    <p class="suave" style="font-size:12px">O foco também ajusta as calorias na aba Comida.</p>
  </section>`;
}

function cardBiblioteca(pl) {
  const casa = pl.local !== 'academia', l = casa ? 'c' : 'a';
  const grupos = {};
  for (const [id, e] of Object.entries(EXERCICIOS)) if (e.onde.includes(l)) (grupos[e.grupo] ??= []).push([id, e.nome, e.como]);
  if (casa && !db.perfil.semBarra) grupos['Barra fixa'] = [['barra', 'Barra fixa', 'Siga o “Programa da primeira barra” acima: cada fase prepara a próxima.']];
  const cardio = [...new Set(['corda', ...(pl.local === 'academia' ? [] : (pl.leve ? CIRC_LEVE : CIRC_FORTE))])];
  if (cardio.length) grupos['Cardio e circuito'] = cardio.map(id => [id, MOVS_CARDIO[id][0], MOVS_CARDIO[id][1]]);
  if (pl.local === 'casaBoxe') grupos['Golpes de boxe'] = GOLPES_ANIM.map(([id, n, c]) => [id, n, c]);
  return `<section class="card"><h2>📚 Como fazer cada exercício <small>${LOCAIS_TREINO[pl.local].nome}</small></h2>
    <p class="suave">Toque no exercício para ver o movimento animado e abrir vídeos de execução.</p>
    ${Object.entries(grupos).map(([g, lista]) => `<h3 class="grupo">${g}</h3>${lista.map(([id, n, c]) => `
      <details class="exlib"><summary>${n}</summary>${blocoComoFazer(id, g === 'Golpes de boxe' ? `boxe ${n.split('· ')[1]} saco de pancada` : n, c)}</details>`).join('')}`).join('')}
  </section>`;
}

function cardTreinoHoje() {
  if (db.sessao) return `<section class="card"><h2>🏋️ Treino em andamento</h2><button class="btn" data-ir="treino">Continuar treino</button></section>`;
  const s = sugestaoHoje();
  return `<section class="card"><h2>🏋️ Treino de hoje</h2><p>${s.txt}</p>${typeof notaDorTreino === 'function' ? notaDorTreino() : ''}
    ${s.acao ? `<button class="btn" data-acao="${s.acao === 'ficha' ? 'iniciarFicha' : s.acao === 'gerado' ? 'iniciarGerado' : 'iniciarPreset'}" data-id="${s.id}" data-j="${s.id}">${s.btn}</button>` : ''}</section>`;
}

function cardSemana() {
  const pl = planoTreino();
  const ini = inicioSemana(), sem = treinosSemana();
  const nomes = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  const ic = t => t.tipo === 'forca' ? (t.ficha === 'barra' ? '🔝' : '💪') : (NOMES_TIPO[t.tipo] || '🏃').split(' ')[0];
  const forca = sem.filter(t => t.tipo === 'forca' && t.ficha !== 'barra').length;
  const cardio = sem.filter(t => t.tipo !== 'forca').length;
  return `<section class="card"><h2>📅 Semana <small>💪 ${forca}/${pl.forca} · ❤️ ${cardio}/${pl.cardio}</small></h2>
    <div class="semana">${nomes.map((n, i) => {
      const d = addDias(ini, i), ts = sem.filter(t => t.data === d);
      return `<div class="${d === hoje() ? 'hoje' : ''}"><span>${n}</span><b>${ts.map(ic).join('') || '·'}</b></div>`;
    }).join('')}</div>
    <p class="suave">Plano: ${pl.forca} dias de força (é o que segura o músculo com o Mounjaro) + ${pl.cardio} de cardio.</p></section>`;
}

function cardAjusteDia() {
  const aj = ajusteDia();
  if (!aj.motivos.length) return '';
  return `<section class="card ${aj.bom ? 'destaque' : ''}"><h2>🧭 Ajuste de hoje <small>ontem + hoje</small></h2>
    <ul class="rel">${aj.motivos.map(m => `<li>${m}</li>`).join('')}</ul>
    <p class="suave">Já entra sozinho na ficha quando você começa o treino. Marque dor, sono e sintomas em “Como estou hoje” para o ajuste ficar certo.</p></section>`;
}

function cardBarraPrograma() {
  if (db.perfil.semBarra) return `<section class="card"><h2>🔝 Barra fixa <small>pausada</small></h2>
    <p>Sem barra por enquanto: nas fichas ela foi trocada por <b>remada curvada com halter</b> + <b>superman</b>, que trabalham as mesmas costas.</p>
    <button class="btn fantasma" data-acao="semBarra">Voltar a treinar para a barra</button></section>`;
  const f = db.barra.fase, F = FASES_BARRA[f], p = progressoBarra();
  return `<section class="card"><h2>🔝 Programa da primeira barra <small>fase ${f + 1}/${FASES_BARRA.length}</small></h2>
    <ol class="passos">${FASES_BARRA.map((x, i) => `<li class="${i < f ? 'feito' : i === f ? 'atual' : ''}">${i < f ? '✅' : i === f ? '👉' : '🔒'} ${x.nome}</li>`).join('')}</ol>
    <p><b>Agora: ${F.nome}</b> · meta ${F.series}×${F.meta} ${F.un}</p>
    ${blocoComoFazer(f >= 3 ? 'barra' : '', `barra fixa ${F.nome}`, F.como)}
    <p class="suave">Bata a meta em 2 treinos diferentes para liberar a próxima fase (${p}/2).</p>
    <button class="btn azul" data-acao="iniciarFicha" data-id="barra">Treinar barra agora</button>
    <button class="btn fantasma largo" style="margin-top:8px" data-acao="semBarra">🚫 Não tenho como fazer barra agora</button></section>`;
}

function telaTreino() {
  if (db.sessao) return telaSessao();
  const s = sugestaoHoje(), p = db.perfil, pl = planoTreino();
  const hist = treinosOrd().reverse().slice(0, 12);
  const cEsc = cardioEscolhido(pl);
  const presets = PRESETS.filter(x => x.tipo === cEsc);
  const tiposTimer = TIPOS_CARDIO;
  return `
  <section class="card"><h2>⭐ Sugestão de hoje</h2><p>${s.txt}</p>${typeof notaDorTreino === 'function' ? notaDorTreino() : ''}
    ${s.acao ? `<button class="btn" data-acao="${s.acao === 'ficha' ? 'iniciarFicha' : s.acao === 'gerado' ? 'iniciarGerado' : 'iniciarPreset'}" data-id="${s.id}" data-j="${s.id}">${s.btn}</button>` : ''}</section>

  ${cardAjusteDia()}

  ${cardPlano(pl)}

  ${cardSemana()}

  ${typeof cardTreinosDia === 'function' ? cardTreinosDia() : ''}

  <section class="card"><details><summary>📋 Fichas fixas ${pl.rotacao.map(k => FICHAS[k].nome.replace('Treino ', '')).join('/')} (se preferir)</summary>
    <div class="grade2" style="margin-top:8px">
      ${pl.rotacao.map(k => `<button class="btn fantasma" data-acao="iniciarFicha" data-id="${k}"><b>${FICHAS[k].nome}</b><br><span class="suave">${exFicha(k, pl).map(id => id === 'barra' ? 'Barra' : EXERCICIOS[id].nome.split(' (')[0]).join(' · ')}</span></button>`).join('')}
    </div>
    ${emCasa() ? `<div class="linha" style="margin-top:10px">
      <label>Peso do halter (kg)<input data-campo="halterKg" type="number" inputmode="decimal" step="0.5" value="${p.halterKg}"></label>
      <span class="fixo suave" style="padding-bottom:12px">${p.halterConfirmado ? '✅ pesado' : '⚠️ estimado'}</span>
    </div>` : '<p class="suave" style="margin-top:8px">Na academia você anota a carga de cada exercício e o app diz quando subir.</p>'}
  </details></section>

  ${emCasa() ? cardBarraPrograma() : ''}

  <section class="card"><h2>⏱️ Cardio com timer</h2>
    <p class="suave" style="margin:0 0 6px">Qual cardio você quer fazer?</p>
    <div class="chips" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">${TIPOS_CARDIO.map(t => `<button class="btn ${t === cEsc ? '' : 'fantasma'}" style="padding:6px 10px;width:auto" data-acao="escolherCardio" data-k="${t}">${NOMES_TIPO[t]}</button>`).join('')}</div>
    <div class="grade2">${presets.map(x => `<button class="btn fantasma" data-acao="iniciarPreset" data-id="${x.id}"><b>${x.nome}</b><br><span class="suave">${x.rounds > 1 ? `${x.rounds}× ${fmtTempo(x.trab)} / ${fmtTempo(x.desc)}` : `${Math.round(x.trab / 60)} min`}</span></button>`).join('')}</div>
    ${pl.leve && CARDIO_PULOS.includes(cEsc) ? '<p class="suave">⚠️ Esse tem pulos: pelo seu plano atual, vá com calma (pulos baixos) ou prefira caminhada/circuito sem pulos.</p>' : ''}
    <details style="margin-top:10px"><summary>Montar o meu</summary>
      <div class="grade2" style="margin-top:8px">
        <label>Tipo<select id="tmTipo">${tiposTimer.map(t => `<option value="${t}">${NOMES_TIPO[t]}</option>`).join('')}</select></label>
        <label>Rounds<input id="tmRounds" type="number" inputmode="numeric" value="6"></label>
        <label>Trabalho (s)<input id="tmTrab" type="number" inputmode="numeric" value="60"></label>
        <label>Descanso (s)<input id="tmDesc" type="number" inputmode="numeric" value="30"></label>
      </div>
      <button class="btn largo" style="margin-top:8px" data-acao="iniciarCustom">Começar</button>
    </details>
    <div class="chips" style="margin-top:10px">
      <button class="chip ${p.voz ? 'on' : ''}" data-acao="toggle" data-k="voz">🗣️ Voz ${pl.local === 'casaBoxe' ? 'falando os combos' : 'avisando cada exercício'}</button>
    </div>
    ${pl.local === 'casaBoxe' ? `<details style="margin-top:10px"><summary>🥊 Números dos golpes</summary><ul>
      <li><b>1</b> jab · <b>2</b> direto · <b>3</b> gancho · <b>4</b> gancho de trás</li>
      <li><b>5</b> uppercut · <b>6</b> uppercut de trás · <b>E</b> esquiva · <b>B</b> bloqueio</li>
      <li>Use bandagem e luva no saco para proteger punho e dedos.</li>
      <li>Gire o quadril e o pé de trás no direto e nos ganchos; a força vem do chão.</li>
      <li>Mão de volta pro rosto depois de cada golpe.</li>
    </ul><p class="suave">A animação de cada golpe está em “Como fazer cada exercício”, lá embaixo.</p></details>` : ''}
  </section>

  <section class="card"><h2>📝 Registrar sem timer</h2>
    <div class="linha">
      <label>Atividade<select id="manTipo">${Object.entries(NOMES_TIPO).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label>
      <label>Minutos<input id="manMin" type="number" inputmode="numeric" placeholder="20" style="max-width:80px"></label>
      <button class="btn fixo" data-acao="salvarManual">Salvar</button>
    </div>
  </section>

  ${cardBiblioteca(pl)}

  <section class="card"><h2>📜 Histórico</h2>
    ${hist.length ? `<ul class="lista">${hist.map(t => `<li><span>${fmtData(t.data)} · ${rotulo(t)}</span><span class="suave">${t.min ? `${num(t.min)} min` : ''}${t.kcal ? ` · ~${t.kcal} kcal` : ''}${t.ex ? ` · ${Object.keys(t.ex).length} exerc.` : ''} <button data-acao="delTreino" data-ts="${t.ts}" aria-label="remover">✕</button></span></li>`).join('')}</ul>` : '<p class="suave">Nenhum treino ainda. Bora começar!</p>'}
  </section>`;
}

// ---------- sessão de força ----------
const novasSeries = n => Array.from({ length: n }, () => ({ v: '', ok: false }));
function iniciarFicha(f) {
  if (db.sessao && !confirm('Já tem um treino em andamento. Descartar e começar outro?')) return;
  const pl = planoTreino(), aj = ajusteDia();
  let ids = f === 'barra' ? ['barra'] : exFicha(f, pl).filter(id => !aj.tirar.has(EXERCICIOS[id]?.grupo));
  if (!ids.length) return toast('Hoje todos os exercícios dessa ficha pegam a região com dor. Faça a outra ficha ou um cardio leve.');
  const ex = {};
  for (const id of ids) {
    if (id === 'barra') ex.barra = { fase: db.barra.fase, series: novasSeries(FASES_BARRA[db.barra.fase].series) };
    else {
      const base = seriesEx(id, pl), n = Math.max(Math.min(2, base), base + aj.global - (aj.menos.has(EXERCICIOS[id].grupo) ? 1 : 0));
      ex[id] = { nivel: EXERCICIOS[id].niveis ? nivelEx(id) : undefined, series: novasSeries(n),
        faixa: faixaEx(id, pl), desc: descEx(id, pl) + aj.desc, kg: usaCarga(id) ? (ultimoComEx(id)?.ex[id].kg ?? '') : undefined };
    }
  }
  db.sessao = { ficha: f, data: hoje(), ini: Date.now(), ex };
  salvar(); irPara('treino');
}

function linhaSeries(id, x, ultimas, padrao) {
  const seg = !!EXERCICIOS[id]?.seg; // exercício de tempo (prancha...): ganha o botão do cronômetro
  return `<div class="series">${x.series.map((s, i) => `
    <div class="serie ${seg ? 'seg' : ''} ${s.ok ? 'ok' : ''}"><span>${i + 1}ª</span>
      <input type="number" inputmode="numeric" data-serie="${id}:${i}" value="${s.v}" placeholder="${ultimas?.[i] ?? padrao}">
      ${seg ? `<button class="crono" data-acao="crAbrir" data-id="${id}" data-i="${i}" aria-label="cronômetro">⏱</button>` : ''}
      <button data-acao="okSerie" data-id="${id}" data-i="${i}" aria-label="série feita">${s.ok ? '✅' : '✓'}</button></div>`).join('')}
    <button class="chip" data-acao="maisSerie" data-id="${id}">+ série</button></div>`;
}

function telaSessao() {
  const s = db.sessao, titulo = s.ficha === 'barra' ? 'Programa da barra' : s.nome || FICHAS[s.ficha]?.nome || 'Treino';
  const cards = Object.entries(s.ex).map(([id, x]) => {
    if (id === 'barra') {
      const F = FASES_BARRA[x.fase], ult = [...db.barra.logs].reverse().find(l => l.fase === x.fase);
      return `<section class="card"><h2>🔝 ${F.nome} <small>fase ${x.fase + 1} · meta ${F.series}×${F.meta} ${F.un}</small></h2>
        ${ult ? `<p class="suave">Última: ${ult.series.join(', ')} ${F.un}</p>` : ''}
        ${linhaSeries('barra', x, ult?.series, F.meta)}
        <details><summary>Como fazer</summary>${blocoComoFazer(x.fase >= 3 ? 'barra' : '', `barra fixa ${F.nome}`, F.como)}</details></section>`;
    }
    const e = EXERCICIOS[id], u = ultimoComEx(id)?.ex[id], fx = x.faixa || e.faixa;
    return `<section class="card"><h2>${e.nome}${e.halter && !usaCarga(id) ? ` <small>halter ${num(db.perfil.halterKg)} kg</small>` : ''}</h2>
      <div class="exanim mini">${animacao(id)}</div>
      <p class="suave">${x.series.length}×${fx[0]}–${fx[1]} ${e.seg ? 'segundos' : 'repetições'}${e.cada ? ' (cada lado)' : ''}${u ? ` · última vez: ${u.series.join(', ')}${u.kg ? ` com ${num(u.kg)} kg` : ''}` : ''}</p>
      ${usaCarga(id) ? `<label class="carga">Carga (kg)<input data-carga="${id}" type="number" inputmode="decimal" step="0.5" value="${x.kg ?? ''}" placeholder="${u?.kg ?? 'kg'}"></label>` : ''}
      ${e.niveis ? `<label>Nível<select data-nivel="${id}">${e.niveis.map((n, i) => `<option value="${i}" ${i === x.nivel ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}
      <p class="dica">${dica(id, x)}</p>
      ${linhaSeries(id, x, u?.series, fx[0])}
      <details><summary>Como fazer</summary>${blocoComoFazer(id, e.nome, e.como)}</details></section>`;
  }).join('');
  return `
  <section class="card"><h2>${titulo} <small>começou ${new Date(s.ini).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</small></h2>
    <p class="suave">Escreva quantas fez e toque ✓. O descanso começa sozinho. Deixou em branco? Vale o número cinza.</p>
    ${s.circuito ? '<div class="alerta info">🔥 <b>Circuito:</b> faça a 1ª série de cada exercício em sequência (15 s entre eles), descanse 1 min e comece a próxima volta. Cada “série” aqui = uma volta.</div>' : ''}
    ${diaLeve() ? '<div class="alerta aviso">Você marcou sintomas fortes hoje: vá mais leve, pare se sentir tontura.</div>' : ''}
    ${(() => { const aj = ajusteDia(); return aj.global || aj.tirar.size || aj.menos.size ? `<div class="alerta info">🧭 Ficha ajustada para hoje: ${aj.motivos.filter(m => !/Ontem você treinou|progredir/.test(m)).map(m => m.replace(/<[^>]+>/g, '')).join(' ')}</div>` : ''; })()}
    ${planoTreino().finalizador ? '<p class="suave">⚡ Ao finalizar, o app oferece o <b>finalizador de 6 min</b>.</p>' : ''}</section>
  ${cards}
  <div class="linha"><button class="btn fantasma" data-acao="cancelarSessao">Descartar</button><button class="btn" data-acao="finalizarSessao">🏁 Finalizar treino</button></div>`;
}

function finalizarSessao() {
  const s = db.sessao, reg = { data: s.data, ts: Date.now(), tipo: 'forca', ficha: s.ficha, ...(s.nome ? { nome: s.nome } : {}), min: Math.round((Date.now() - s.ini) / 6e4), ex: {} };
  let msgBarra = '';
  reg.plan = Object.values(s.ex).reduce((a, x) => a + x.series.length, 0);
  reg.feitas = Object.values(s.ex).reduce((a, x) => a + x.series.filter(v => v.ok).length, 0);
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
    } else reg.ex[id] = { series: feitas, nivel: x.nivel, ...(x.kg ? { kg: +x.kg } : {}) };
  }
  if (!Object.keys(reg.ex).length && !reg.barra) {
    if (!confirm('Nenhuma série marcada. Descartar o treino?')) return;
  } else {
    if (!Object.keys(reg.ex).length) delete reg.ex;
    db.treinos.push(reg);
  }
  db.sessao = null; pararDescanso(); salvar(); render();
  if (msgBarra) alert(msgBarra); else toast('🏁 Treino salvo. Mandou bem!');
  const pl = planoTreino();
  if (s.ficha !== 'barra' && pl.finalizador && !diaLeve() && confirm('⚡ Fazer agora o finalizador de 6 minutos? (circuito rápido que aumenta o gasto de gordura)'))
    iniciarTimer(PRESETS.find(p => p.id === (pl.leve ? 'finalLeve1' : 'final1')));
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

// ---------- cronômetro dos exercícios de tempo (prancha, prancha lateral...) ----------
// 3 s para se posicionar, depois conta para cima; apita na meta mínima e no topo da faixa.
// "Parei! Salvar" grava os segundos na série, marca como feita e começa o descanso.
// Exercício "cada lado": cronometra um lado, 5 s para trocar, cronometra o outro e salva o MENOR tempo.
let cr = null;
function abrirCrono(id, i) {
  garantirAudio(); pararDescanso();
  const e = EXERCICIOS[id], x = db.sessao.ex[id], fx = x.faixa || e.faixa;
  cr = { id, i, fx, lado: e.cada ? 1 : 0, t1: 0, nome: `${e.nome} · ${i + 1}ª série` };
  comecarContagem(3);
  $('#cronos').hidden = false; document.body.style.overflow = 'hidden';
  ligarTela(); falar(e.cada ? 'Prepare-se. Primeiro lado.' : 'Prepare-se');
  cr.iv = setInterval(tickCrono, 100); tickCrono();
}
function comecarContagem(prep) { cr.ini = Date.now() + prep * 1000; cr.ult = null; cr.avisou = 0; cr.comecou = false; }
function tickCrono() {
  if (!cr) return;
  const r = (Date.now() - cr.ini) / 1000, el = $('#cronos');
  $('#crNome').textContent = cr.nome + (cr.lado ? ` · lado ${cr.lado}` : '');
  $('#crMeta').textContent = `Meta: ${cr.fx[0]}–${cr.fx[1]} segundos${cr.lado === 2 ? ` · lado 1: ${cr.t1} s` : ''}`;
  if (r < 0) {
    const s = Math.ceil(-r);
    if (s !== cr.ult) { cr.ult = s; bip(700, 0.1); }
    $('#crFase').textContent = cr.lado === 2 && cr.t1 ? 'TROQUE DE LADO' : 'PREPARE-SE';
    $('#crTempo').textContent = s;
    $('#crBarra').style.width = '0%';
    el.className = cr.lado === 2 ? 'cr-lado' : '';
    return;
  }
  if (!cr.comecou) { cr.comecou = true; bip(1200, 0.4); falar('Vai!'); }
  const seg = Math.floor(r);
  $('#crTempo').textContent = seg < 60 ? seg : fmtTempo(seg);
  $('#crBarra').style.width = Math.min(100, r / cr.fx[1] * 100) + '%';
  if (cr.avisou < 1 && r >= cr.fx[0]) { cr.avisou = 1; bip(1000, 0.3); falar('Meta mínima! Segura mais um pouco.'); }
  if (cr.avisou < 2 && r >= cr.fx[1]) { cr.avisou = 2; bip(1300, 0.2); setTimeout(() => bip(1300, 0.4), 250); falar('Topo! Pode parar.'); }
  $('#crFase').textContent = cr.avisou === 2 ? 'TOPO! 🔥' : cr.avisou === 1 ? 'META BATIDA ✔' : 'SEGURA!';
  el.className = cr.avisou === 2 ? 'cr-topo' : cr.avisou === 1 ? 'cr-meta' : 'cr-vai';
}
function fecharCrono() { if (cr) clearInterval(cr.iv); cr = null; $('#cronos').hidden = true; document.body.style.overflow = ''; soltarTela(); }
function pararCrono() {
  if (!cr) return;
  const r = (Date.now() - cr.ini) / 1000;
  if (r < 1) { fecharCrono(); return; } // nem começou: só fecha
  const segs = Math.floor(r);
  if (cr.lado === 1) { cr.t1 = segs; cr.lado = 2; comecarContagem(5); bip(600, 0.3); falar('Troque de lado'); return; }
  const v = cr.lado === 2 ? Math.min(cr.t1, segs) : segs;
  const { id, i } = cr, x = db.sessao.ex[id];
  fecharCrono();
  x.series[i].v = String(v); x.series[i].ok = true; salvar(); render();
  toast(`⏱ ${v} s salvos na ${i + 1}ª série`);
  if (x.series.some(s => !s.ok)) iniciarDescanso(x.desc || EXERCICIOS[id].desc);
}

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
  if (f.t === 'trab' || (f.t === 'desc' && tm.cfg.contaDesc)) tm.trabFeito += Math.min(f.dur, (Date.now() - tm.faseIni) / 1000);
  tm.i++;
  if (tm.i >= tm.fases.length) return terminarTimer();
  tm.faseIni = Date.now(); tm.ult = null; tm.combo = null;
  const n = tm.fases[tm.i];
  bip(n.t === 'trab' ? 1200 : 600, 0.5);
  const exR = r => tm.cfg.exs ? MOVS_CARDIO[tm.cfg.exs[(r - 1) % tm.cfg.exs.length]][0] : '';
  if (tm.cfg.exs) falar(n.t === 'trab' ? `${exR(n.r)}. Vai!` : `Descanso. Próximo: ${exR(n.r + 1)}`);
  else if (tm.cfg.tipo === 'bike') falar(n.t === 'trab' ? 'Forte! Acelera!' : 'Leve. Recupera.');
  else falar(n.t === 'trab' ? `Round ${n.r}. Vai!` : 'Descanso. Respira.');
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
  $('#tmFase').textContent = { prep: 'PREPARE-SE', trab: { boxe: 'BATE!', corda: 'PULA!', bike: 'FORTE!', esteira: 'CAMINHA!', caminhada: 'CAMINHA!' }[tm.cfg.tipo] || 'VAI!', desc: tm.cfg.tipo === 'bike' ? 'LEVE' : 'DESCANSO' }[f.t];
  $('#tmTempo').textContent = fmtTempo(sec);
  $('#tmRound').textContent = f.r ? `Round ${f.r} de ${tm.cfg.rounds}` : tm.cfg.nome || '';
  let combo = '';
  if (tm.cfg.exs) {
    const r = f.t === 'trab' ? f.r : f.t === 'desc' ? f.r + 1 : 1, id = tm.cfg.exs[(r - 1) % tm.cfg.exs.length];
    combo = `<div class="exanim">${animacao(id)}</div><span>${f.t === 'trab' ? '' : 'Próximo: '}${MOVS_CARDIO[id][0]}</span>`;
  } else if (f.t === 'trab' && tm.combo) combo = `<b>${tm.combo.cod}</b><span>${tm.combo.txt}</span>`;
  else if (f.t === 'trab' && tm.cfg.tipo === 'bike') combo = '<span>Pedale rápido, carga média-alta</span>';
  else if (f.t === 'trab' && tm.cfg.tipo === 'esteira') combo = '<span>Inclinação 8–12%, 4,5–5,5 km/h, sem segurar no apoio</span>';
  else if (f.t === 'desc') combo = tm.cfg.tipo === 'bike' ? '<span>Pedale leve para recuperar</span>' : `<span>Próximo: round ${f.r + 1}</span>`;
  if (combo !== tm.comboHtml) { $('#tmCombo').innerHTML = combo; tm.comboHtml = combo; }
}
function terminarTimer() {
  clearInterval(tm.iv); soltarTela(); speechSynthesis?.cancel();
  const f = tm.fases[tm.i];
  if (f && (f.t === 'trab' || (f.t === 'desc' && tm.cfg.contaDesc))) tm.trabFeito += Math.min(f.dur, (Date.now() - tm.faseIni) / 1000);
  const min = Math.round(tm.trabFeito / 6) / 10;
  if (tm.trabFeito >= 60) {
    db.treinos.push({ data: hoje(), ts: Date.now(), tipo: tm.cfg.tipo, min, kcal: kcal(tm.cfg.tipo, min), rounds: tm.fases.slice(0, tm.i + 1).filter(x => x.t === 'trab').length });
    salvar(); bip(1400, 0.8); falar('Treino finalizado. Mandou bem!');
    toast(`🏁 ${num(min)} min de ${NOMES_TIPO[tm.cfg.tipo] || tm.cfg.tipo} · ~${kcal(tm.cfg.tipo, min)} kcal`);
  } else toast('Treino curto demais, não foi salvo');
  tm = null; $('#timer').hidden = true; document.body.style.overflow = '';
  render();
}

// ---------- ações ----------
Object.assign(ACOES, {
  iniciarFicha: el => iniciarFicha(el.dataset.id),
  semBarra: () => { db.perfil.semBarra = !db.perfil.semBarra; salvar(); render(); toast(db.perfil.semBarra ? 'Barra trocada por remada curvada + superman' : 'Programa da barra de volta'); },
  escolherCardio: el => { db.perfil.cardioEscolha = el.dataset.k; salvar(); render(); toast(`Cardio: ${NOMES_TIPO[el.dataset.k]}`); },
  localTreino: el => { db.perfil.localTreino = el.dataset.k; salvar(); render(); toast(`${LOCAIS_TREINO[el.dataset.k].ic} Treino: ${LOCAIS_TREINO[el.dataset.k].nome}`); },
  objTreino: el => { db.perfil.objetivo = el.dataset.k; salvar(); render(); toast(`Foco: ${BASE_OBJ[el.dataset.k].nome}`); },
  iniciarPreset: el => iniciarTimer(PRESETS.find(p => p.id === el.dataset.id)),
  iniciarCustom: () => {
    const tipo = $('#tmTipo').value;
    const n = (id, a, b, d) => clamp(parseInt($(id).value) || d, a, b);
    const exs = tipo === 'circuito' ? CIRC_FORTE : tipo === 'circuitoLeve' ? CIRC_LEVE : undefined;
    iniciarTimer({ tipo, nome: 'Meu timer', rounds: n('#tmRounds', 1, 30, 6), trab: n('#tmTrab', 10, 3600, 60), desc: n('#tmDesc', 0, 300, 30), combos: tipo === 'boxe', exs, contaDesc: tipo === 'bike' });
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
    if (x.series.some(v => !v.ok)) iniciarDescanso(id === 'barra' ? 90 : x.desc || EXERCICIOS[id].desc);
  },
  crAbrir: el => abrirCrono(el.dataset.id, +el.dataset.i),
  crParar: () => pararCrono(),
  crCancelar: () => { if (cr && cr.comecou && !confirm('Cancelar sem salvar o tempo?')) return; fecharCrono(); },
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
  if (el.dataset.carga && db.sessao) {
    const v = parseFloat(String(el.value).replace(',', '.'));
    db.sessao.ex[el.dataset.carga].kg = v > 0 ? v : ''; salvar();
  }
  if (el.dataset.nivel && db.sessao) {
    const id = el.dataset.nivel;
    db.sessao.ex[id].nivel = db.exNivel[id] = +el.value; salvar(); render();
  }
});

TELAS.treino = ['Treino', telaTreino];
