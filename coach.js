'use strict';
/* =========================================================
   Evolui — Coach com IA
   Chat que tira dúvidas e registra comida a partir de texto
   ou foto. A IA (Google Gemini, chave grátis do próprio
   usuário) separa os alimentos e estima as gramas; as calorias
   e macros vêm da tabela TACO sempre que o alimento existe nela.
   ========================================================= */

const GEMINI = 'https://generativelanguage.googleapis.com/v1beta';
const CHAVE_LS = 'evolui:gemini', MODELO_LS = 'evolui:geminiModelo';
// a chave fica fora do db para não ir junto no backup exportado
const lerLS = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
const gravarLS = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) { /* bloqueado */ } };

let coachTxt = '', coachFoto = null, coachEsperando = false, coachVistos = -1, coachStatus = '', coachUltFoto = null;
function statusCoach(s) { coachStatus = s; if (aba === 'coach') render(); }
const NOME_REF = Object.fromEntries(REFEICOES);
const refPorHora = () => { const h = new Date().getHours(); return h < 10 ? 'cafe' : h < 15 ? 'almoco' : h < 18 ? 'lanche' : h < 22 ? 'jantar' : 'ceia'; };
const msgsCoach = () => (db.coach ??= []);

// ---------- alimento da tabela ----------
function acharAlim(nome) {
  if (!nome) return null;
  const a = alimPorId(nome) || (db.alimCustom || []).find(x => x.nome === nome);
  if (a) return a;
  const n = semAcento(nome).trim();
  return todosAlim().find(x => semAcento(x.nome) === n) || null;
}
// por100 = valores por 100 g; o total é recalculado quando a pessoa muda as gramas
const totalItem = it => { const f = it.gr / 100, b = it.por100; return { kcal: b.kcal * f, p: b.p * f, c: b.c * f, g: b.g * f, fi: b.fi * f }; };
function montarItem(x) {
  const gr = clamp(Math.round(+x.gramas || 0), 1, 3000);
  const a = acharAlim(x.taco);
  const por100 = a ? { kcal: a.kcal, p: a.p, c: a.c, g: a.g, fi: a.fi }
    : { kcal: (+x.kcal || 0) / gr * 100, p: (+x.prot || 0) / gr * 100, c: (+x.carb || 0) / gr * 100, g: (+x.gord || 0) / gr * 100, fi: (+x.fibra || 0) / gr * 100 };
  return { nome: String(x.nome || a?.nome || 'Alimento').slice(0, 60), porcao: String(x.porcao || '').slice(0, 60), gr, por100, id: a?.id || null, tabela: a?.nome || null, tags: a?.tags || [] };
}

// ---------- contexto enviado para a IA ----------
// Manda só uma parte da tabela: os ~95 alimentos comuns do app + os itens da TACO que
// combinam com as palavras da mensagem. Antes ia a TACO inteira (600 nomes) em toda
// mensagem: pedido enorme, resposta lenta e mais chance de "sobrecarregado".
function listaAlimentos(texto = '') {
  const base = ALIM_BASE.map(a => a[0]);
  const palavras = semAcento([texto, ...msgsCoach().filter(m => m.papel === 'eu').slice(-2).map(m => m.txt || '')].join(' '))
    .split(/[^a-z]+/).filter(w => w.length >= 4).map(w => w.replace(/(oes|aes|s)$/, ''));
  const extra = palavras.length ? Object.values(ALIM).filter(a => a.taco && palavras.some(w => semAcento(a.nome).includes(w))).slice(0, 160).map(a => a.nome) : [];
  return [...new Set([...base, ...extra, ...(db.alimCustom || []).map(a => a.nome)])].join('\n');
}

const INSTRUCOES = `Você é o Coach do app Evolui: assistente de alimentação e treino. Fale em português do Brasil, de forma direta e acolhedora, com respostas curtas (até 6 frases) e práticas. Use os dados do usuário abaixo para personalizar.
O usuário usa Mounjaro (tirzepatida) com acompanhamento médico. Você não é médico: não sugira mudar dose nem faça diagnóstico. Em dúvidas sobre remédio ou sintomas, oriente falar com o médico. Sinais de alerta (dor forte e contínua na barriga, vômitos que não param, sinais de desidratação) = procurar atendimento.

REGISTRO DE COMIDA
Quando o usuário contar o que comeu (por texto ou foto), coloque cada alimento em "itens":
- nome: nome curto e amigável (ex.: "Arroz branco").
- porcao: a quantidade como ele descreveu (ex.: "2 colheres de servir").
- gramas: peso estimado da porção em gramas (bebidas: ml = g). Medidas caseiras típicas: colher de sopa de arroz 25 g, colher de servir/escumadeira 90 g, concha de feijão 100 g, bife médio 100 g, filé de frango 120 g, pão francês 50 g, ovo 50 g, fatia de queijo 20 a 30 g, fatia de pão de forma 25 g, copo 200 ml, lata 350 ml.
- taco: o nome EXATO, copiado letra por letra, de um alimento da LISTA abaixo que seja o mesmo alimento com o mesmo preparo (cru, cozido, grelhado, frito...). Se nenhum corresponder bem, deixe "".
- kcal, prot, carb, gord, fibra: sua estimativa para a porção inteira. Preencha sempre, mesmo quando achar na lista.
Separe pratos em ingredientes quando fizer sentido (ex.: prato feito = arroz, feijão, carne, salada). Considere o óleo de preparo em frituras e refogados. Se a quantidade for vaga, assuma uma porção média e avise na resposta.
- refeicao: "cafe", "almoco", "lanche", "jantar" ou "ceia", pelo que ele disse ou pelo horário. Use "nenhuma" se não houver comida para registrar.
Na "resposta", comente em poucas linhas (total aproximado, proteína, o que ainda falta no dia). NÃO diga que já registrou: o app mostra um cartão e o próprio usuário confirma.
Perguntas ("posso comer X?", "o que janto?") e conversas não são registro: deixe "itens" vazio.
Se a foto não for de comida ou estiver impossível de identificar, diga isso e deixe "itens" vazio.

LISTA DE ALIMENTOS (tabela TACO e alimentos do app):
`;

function contextoUsuario() {
  const p = db.perfil, L = [], agora = new Date();
  L.push(`AGORA: ${agora.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })}, ${z(agora.getHours())}:${z(agora.getMinutes())}`);
  const pa = pesoAtual(), r = ritmoSemanal();
  L.push(`PERFIL: sexo ${p.sexo === 'F' ? 'feminino' : 'masculino'}${p.idade ? `, ${p.idade} anos` : ''}${p.altura ? `, ${p.altura} cm` : ''}${pa ? `, peso atual ${num(pa)} kg` : ''}${p.pesoMeta ? `, meta ${num(p.pesoMeta)} kg` : ''}${r ? `, ritmo ${num(r.kg, 2)} kg/semana` : ''}. Objetivo: ${OBJETIVO.find(o => o[0] === (p.objetivo || 'perder'))[1]}.`);
  if (typeof avalsOrd === 'function' && avalsOrd().length) {
    try { const a = avalsOrd().at(-1), c = calcular(a); L.push(`ÚLTIMA AVALIAÇÃO FÍSICA (${fmtData(a.data)}): ${c.pct != null ? `${num(c.pct)}% de gordura, massa magra ${num(c.mm)} kg, massa gorda ${num(c.mg)} kg` : 'sem % de gordura calculado'}${c.rce ? `, cintura/altura ${num(c.rce, 2)}` : ''}`); } catch (e) { /* avaliação incompleta */ }
  }
  const m = metasDieta(), t = totaisDia();
  L.push(`METAS DO DIA: ${m.kcal} kcal, ${m.prot} g proteína, ${m.carb} g carboidrato, ${m.gord} g gordura, ${m.fibra} g fibra (mínimo seguro ~${m.piso} kcal).`);
  const ref = db.dias[hoje()]?.ref || {};
  const comidas = REFEICOES.filter(([k]) => (ref[k] || []).length).map(([k, n]) => `${n.replace(/^\S+\s/, '')}: ${ref[k].map(i => `${i.nome} (${i.desc}, ${Math.round(i.kcal)} kcal, ${num(i.p)} g prot)`).join('; ')}`);
  L.push(`COMIDO HOJE: ${comidas.length ? comidas.join(' | ') : 'nada registrado ainda'}. TOTAL: ${Math.round(t.kcal)} kcal, ${num(t.p, 0)} g proteína, ${num(t.c, 0)} g carbo, ${num(t.g, 0)} g gordura, ${num(t.fi, 0)} g fibra.`);
  L.push(`ÁGUA HOJE: ${num(dia().agua / 1000, 2)} de ${num(metaAgua() / 1000)} L.`);
  if (typeof sugestaoHoje === 'function') {
    try {
      const pl = planoTreino();
      L.push(`TREINO: local ${LOCAIS_TREINO[pl.local]?.nome || pl.local}; plano ${pl.forca}x força + ${pl.cardio}x cardio por semana. Hoje: ${sugestaoHoje().txt.replace(/<[^>]+>/g, '')}`);
    } catch (e) { /* sem plano */ }
  }
  const u = ultimaDose(), prox = proximaDose();
  if (u) L.push(`MOUNJARO: última aplicação ${fmtData(u.data)} (${fmtDose(u).replace(/<[^>]+>/g, '')}); próxima ${prox.faltam > 0 ? `em ${prox.faltam} dia(s)` : prox.faltam === 0 ? 'hoje' : `atrasada ${-prox.faltam} dia(s)`}.`);
  const s = db.dias[hoje()]?.sint || {}, sint = SINTOMAS.filter(([k]) => s[k] > 0).map(([k, n]) => `${n} ${s[k]}/5`);
  if (sint.length) L.push(`SINTOMAS HOJE: ${sint.join(', ')}.`);
  if (typeof saudeParaCoach === 'function') { const s2 = saudeParaCoach(); if (s2) L.push(s2); }
  if (typeof jejumAgora === 'function') { const j = jejumAgora(); if (j) L.push(`SEM COMER HÁ: ${num(j.horas, 1)} h (última refeição ${j.desde === 'ontem' ? 'ontem' : 'hoje'} às ${j.hora}).`); }
  if (typeof cardapioParaCoach === 'function') { try { L.push(cardapioParaCoach()); } catch (e) { /* sem cardápio */ } }
  return L.join('\n');
}

// ---------- Gemini ----------
const ESQUEMA = {
  type: 'OBJECT',
  properties: {
    resposta: { type: 'STRING' },
    refeicao: { type: 'STRING' },
    itens: {
      type: 'ARRAY', items: {
        type: 'OBJECT',
        properties: {
          nome: { type: 'STRING' }, porcao: { type: 'STRING' }, gramas: { type: 'NUMBER' }, taco: { type: 'STRING' },
          kcal: { type: 'NUMBER' }, prot: { type: 'NUMBER' }, carb: { type: 'NUMBER' }, gord: { type: 'NUMBER' }, fibra: { type: 'NUMBER' },
        },
        required: ['nome', 'porcao', 'gramas', 'taco', 'kcal', 'prot', 'carb', 'gord', 'fibra'],
      },
    },
  },
  required: ['resposta', 'refeicao', 'itens'],
};

class ErroCoach extends Error { constructor(msg, tipo = 'outro') { super(msg); this.tipo = tipo; } }

async function chamarGemini(url, opcoes) {
  let r;
  try { r = await fetch(url, opcoes); } catch (e) { throw new ErroCoach('📶 Sem conexão com a internet. O Coach precisa de internet para responder.', 'rede'); }
  if (r.ok) return r.json();
  let msg = ''; try { msg = (await r.json()).error?.message || ''; } catch (e) { /* sem corpo */ }
  if (r.status === 400 && /api key/i.test(msg)) throw new ErroCoach('🔑 A chave do Gemini não é válida. Confira em ⚙️ Configurações do Coach, lá embaixo.', 'chave');
  if (r.status === 401 || r.status === 403) throw new ErroCoach('🔑 A chave do Gemini foi recusada. Gere uma nova em aistudio.google.com/apikey e troque nas configurações.', 'chave');
  if (r.status === 404) throw new ErroCoach('modelo', 'modelo');
  if (r.status === 429) throw new ErroCoach('⏳ Limite grátis atingido por agora.', 'limite');
  if (r.status >= 500) throw new ErroCoach('😵 O Gemini está sobrecarregado.', 'sobrecarga');
  if (r.status === 400 && /thinking/i.test(msg)) throw new ErroCoach('thinking', 'thinking');
  throw new ErroCoach(`Erro do Gemini (${r.status}). ${msg.slice(0, 160)}`);
}

// modelos em ordem de preferência. O plano grátis tem limite e fila separados por modelo:
// quando um está lotado (erro 503) ou no limite (429), outro costuma responder.
const MODELOS_LS = 'evolui:geminiModelos';
const MODELOS_PADRAO = ['gemini-2.5-flash', 'gemini-flash-latest', 'gemini-2.5-flash-lite', 'gemini-flash-lite-latest', 'gemini-2.0-flash'];
function listaModelos() {
  let l = []; try { l = JSON.parse(lerLS(MODELOS_LS) || '[]'); } catch (e) { /* lista velha */ }
  return [...new Set([lerLS(MODELO_LS), ...l, ...MODELOS_PADRAO].filter(Boolean))].slice(0, 5);
}

// escolhe os melhores modelos "flash" disponíveis para a chave (os nomes mudam com o tempo)
async function descobrirModelo(chave) {
  const d = await chamarGemini(`${GEMINI}/models?pageSize=200`, { headers: { 'x-goog-api-key': chave } });
  const nomes = (d.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name.replace(/^models\//, ''));
  const versao = n => parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || 0);
  const ord = re => nomes.filter(n => re.test(n)).sort((a, b) => versao(b) - versao(a));
  const estaveis = ord(/^gemini-[\d.]+-flash$/), lites = ord(/^gemini-[\d.]+-flash-lite$/);
  const alias = ['gemini-flash-latest', 'gemini-flash-lite-latest'].filter(n => nomes.includes(n));
  let lista = [...estaveis.slice(0, 2), ...alias.slice(0, 1), ...lites.slice(0, 1), ...alias.slice(1)];
  if (!lista.length) lista = ord(/flash/).filter(n => !/image|tts|live|audio|thinking|embed/.test(n)).slice(0, 4);
  if (!lista.length) throw new ErroCoach('Não achei um modelo Gemini disponível para esta chave.');
  gravarLS(MODELO_LS, lista[0]); gravarLS(MODELOS_LS, JSON.stringify([...new Set(lista)]));
  return lista[0];
}

const espera = ms => new Promise(ok => setTimeout(ok, ms));
// envia para o Gemini com nova tentativa e troca de modelo quando está lotado
async function gemini(corpo, aoStatus = () => {}) {
  const chave = lerLS(CHAVE_LS);
  if (!lerLS(MODELOS_LS)) { try { await descobrirModelo(chave); } catch (e) { if (e.tipo === 'chave') throw e; } }
  const modelos = listaModelos();
  let ultimo = null;
  for (let i = 0; i < modelos.length; i++) {
    const mod = modelos[i];
    let semThinking = /2\.5-flash/.test(mod); // respostas mais rápidas (menos fila)
    for (let t = 0; t < 2; t++) {
      const c = semThinking ? { ...corpo, generationConfig: { ...corpo.generationConfig, thinkingConfig: { thinkingBudget: 0 } } } : corpo;
      try {
        return await chamarGemini(`${GEMINI}/models/${mod}:generateContent`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave }, body: JSON.stringify(c),
        });
      } catch (e) {
        ultimo = e;
        if (e.tipo === 'thinking' && semThinking) { semThinking = false; t--; continue; }
        if (e.tipo === 'sobrecarga' && t === 0) { aoStatus('O Gemini está ocupado, tentando de novo…'); await espera(2500); continue; }
        if (['sobrecarga', 'limite', 'modelo', 'thinking'].includes(e.tipo)) { if (modelos[i + 1]) aoStatus('Tentando outro modelo do Gemini…'); break; }
        throw e;
      }
    }
  }
  if (ultimo?.tipo === 'limite') throw new ErroCoach('⏳ O limite grátis de todos os modelos acabou por agora. Espere alguns minutos (o limite diário volta no dia seguinte).', 'limite');
  throw new ErroCoach(`😵 Os servidores grátis do Gemini estão lotados agora. Isso é do Google, não do app: tentei ${modelos.length} modelos. Tente de novo em 1 ou 2 minutos.`, 'sobrecarga');
}

function historico() {
  // últimas mensagens como contexto (fotos antigas não são reenviadas)
  const ult = msgsCoach().filter(m => !m.erro).slice(-12);
  while (ult.length && ult[0].papel !== 'eu') ult.shift();
  return ult.map(m => m.papel === 'eu'
    ? { role: 'user', parts: [{ text: (m.foto ? '[mandou uma foto] ' : '') + (m.txt || '') }] }
    : { role: 'model', parts: [{ text: JSON.stringify({ resposta: m.txt, refeicao: m.ref || 'nenhuma', itens: (m.itens || []).map(i => ({ nome: i.nome, porcao: i.porcao, gramas: i.gr })) }) + (m.itens?.length ? (m.salvo ? ' [o usuário confirmou e registrou]' : ' [ainda não registrado]') : '') }] });
}

async function perguntarCoach(texto, foto) {
  const chave = lerLS(CHAVE_LS);
  const partes = [];
  if (foto) partes.push({ inline_data: { mime_type: 'image/jpeg', data: foto.b64 } });
  partes.push({ text: texto || 'O que tem neste prato? Registre a refeição.' });
  const corpo = {
    systemInstruction: { parts: [{ text: INSTRUCOES + listaAlimentos(texto) }, { text: '\nDADOS DO USUÁRIO\n' + contextoUsuario() }] },
    contents: [...historico().slice(0, -1), { role: 'user', parts: partes }],
    generationConfig: { responseMimeType: 'application/json', responseSchema: ESQUEMA, maxOutputTokens: 4096 },
  };
  const d = await gemini(corpo, statusCoach);
  if (d.promptFeedback?.blockReason) throw new ErroCoach('O Gemini recusou essa mensagem. Tente escrever de outro jeito.');
  const cand = d.candidates?.[0], txt = (cand?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
  let r; try { r = JSON.parse(txt); } catch (e) { throw new ErroCoach(cand?.finishReason === 'MAX_TOKENS' ? 'A resposta ficou longa demais. Tente mandar menos alimentos por vez.' : 'Não entendi a resposta do Gemini. Tente de novo.'); }
  const itens = (Array.isArray(r.itens) ? r.itens : []).filter(x => +x.gramas > 0).map(montarItem);
  const ref = NOME_REF[r.refeicao] ? r.refeicao : refPorHora();
  return { papel: 'ia', txt: String(r.resposta || '').trim() || (itens.length ? 'Confira os itens:' : '…'), itens, ref, ts: Date.now() };
}

// ---------- foto: reduz antes de enviar ----------
function reduzirFoto(arq) {
  return new Promise((ok, falha) => {
    const img = new Image(), url = URL.createObjectURL(arq);
    img.onload = () => {
      const s = Math.min(1, 1024 / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      const dataUrl = c.toDataURL('image/jpeg', 0.8);
      ok({ url: dataUrl, b64: dataUrl.split(',')[1] });
    };
    img.onerror = () => { URL.revokeObjectURL(url); falha(new Error('foto')); };
    img.src = url;
  });
}

// ---------- tela ----------
const fmtTexto = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');

function cartaoItens(m, i) {
  const tot = m.itens.reduce((s, it) => { const t = totalItem(it); s.kcal += t.kcal; s.p += t.p; s.c += t.c; s.g += t.g; return s; }, { kcal: 0, p: 0, c: 0, g: 0 });
  return `<div class="itensia">
    ${m.itens.map((it, j) => { const t = totalItem(it); return `<div class="itemia">
      <div><b>${esc(it.nome)}</b> <span class="suave">${esc(it.porcao)}</span><br>
        <span class="fonte ${it.tabela ? 'taco' : ''}" title="${esc(it.tabela || 'estimativa da IA')}">${it.tabela ? '📗 TACO' : '🤖 estimativa'}</span>
        <span class="suave">${Math.round(t.kcal)} kcal · ${num(t.p)} g prot</span></div>
      ${m.salvo ? `<span class="suave">${it.gr} g</span>` : `<span class="gr"><input type="number" inputmode="numeric" min="1" value="${it.gr}" data-coachgr="${i}:${j}" aria-label="gramas de ${esc(it.nome)}"> g
        <button data-acao="coachTira" data-m="${i}" data-j="${j}" aria-label="tirar ${esc(it.nome)}">✕</button></span>`}
    </div>`; }).join('')}
    <div class="totalia"><b>${Math.round(tot.kcal)} kcal</b> · ${num(tot.p)} g prot · ${num(tot.c)} g carbo · ${num(tot.g)} g gord</div>
    ${m.salvo ? `<p class="okia">✅ Adicionado em ${esc(NOME_REF[m.ref] || '')}${m.salvoEm && m.salvoEm !== hoje() ? ` (${fmtData(m.salvoEm)})` : ''}</p>`
      : `<div class="linha"><select data-coachref="${i}" aria-label="refeição">${REFEICOES.map(([k, n]) => `<option value="${k}" ${m.ref === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
        <button class="btn fixo" data-acao="coachAdd" data-m="${i}">✅ Adicionar</button></div>
        <p class="suave">Ajuste as gramas se precisar. 📗 = valores da tabela TACO · 🤖 = estimativa da IA.</p>`}
  </div>`;
}

function bolha(m, i) {
  if (m.papel === 'eu') return `<div class="bolha eu">${m.foto ? '<span class="suave">📷 foto</span><br>' : ''}${fmtTexto(m.txt || '')}</div>`;
  return `<div class="bolha ia ${m.erro ? 'erro' : ''}">${fmtTexto(m.txt)}${m.itens?.length ? cartaoItens(m, i) : ''}
    ${m.repetir && i === msgsCoach().length - 1 && !coachEsperando ? `<br><button class="btn fantasma" style="margin-top:8px" data-acao="coachRepetir">🔁 Tentar de novo</button>` : ''}</div>`;
}

const SUGESTOES = ['Almocei 2 colheres de servir de arroz, 1 concha de feijão e um bife médio', 'Quanto de proteína ainda falta hoje?', 'O que posso jantar com umas 600 kcal?', 'Estou enjoado hoje, o que comer?'];

function telaCoach() {
  if (!lerLS(CHAVE_LS)) return `
  <section class="card"><h2>🤖 Coach com IA</h2>
    <p>Converse sobre comida e treino. Conte o que comeu, ou mande uma foto do prato, que ele separa os alimentos e calcula calorias, proteína, carbo e gordura pela tabela TACO. Você confere e toca em <b>Adicionar</b>.</p>
    <h3 class="grupo">Ative de graça (1 minuto)</h3>
    <ol class="passos">
      <li>Abra <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> e entre com sua conta Google.</li>
      <li>Toque em <b>Create API key</b> (Criar chave de API). Se pedir, aceite os termos.</li>
      <li>Copie a chave e cole aqui:</li>
    </ol>
    <input id="coachChave" placeholder="cole a chave aqui" autocomplete="off" autocapitalize="off" spellcheck="false">
    <button class="btn largo" style="margin-top:8px" data-acao="coachSalvarChave">Ativar Coach</button>
    <p class="suave">A chave fica salva só neste aparelho e não vai no backup. O plano grátis do Gemini tem limite de mensagens por minuto e por dia, que sobra para uso pessoal. No plano grátis o Google pode usar as conversas para melhorar a IA dele.</p>
  </section>`;

  const msgs = msgsCoach();
  if (msgs.length !== coachVistos || coachEsperando) { coachVistos = msgs.length; setTimeout(() => window.scrollTo(0, document.body.scrollHeight), 30); }
  return `
  ${ehHoje() ? '' : `<div class="alerta aviso">✏️ O que você confirmar aqui entra em <b>${fmtDataLonga(dSel())}</b>. <a href="#" data-acao="diaHoje">Usar hoje</a></div>`}
  <section class="chat">
    ${msgs.length ? msgs.map(bolha).join('') : `<div class="bolha ia">Oi${db.perfil.nome ? `, ${esc(db.perfil.nome.split(' ')[0])}` : ''}! 👋 Me conte o que você comeu (ou mande foto do prato) que eu calculo e você confirma. Também posso tirar dúvidas de dieta e treino.</div>
      <div class="chips">${SUGESTOES.map(s => `<button class="chip" data-acao="coachSug" data-t="${esc(s)}">${esc(s)}</button>`).join('')}</div>`}
    ${coachEsperando ? `<div class="bolha ia digitando" aria-label="Coach digitando"><i></i><i></i><i></i>${coachStatus ? `<span class="suave" style="margin-left:8px">${esc(coachStatus)}</span>` : ''}</div>` : ''}
  </section>

  <div class="coachbarra">
    ${coachFoto ? `<div class="fotoprev"><img src="${coachFoto.url}" alt="foto do prato"><button data-acao="coachSemFoto" aria-label="tirar foto">✕</button></div>` : ''}
    <div class="linha">
      <button class="btn fantasma fixo" data-acao="coachFotoBtn" aria-label="mandar foto do prato">📷</button>
      <textarea id="coachTxt" rows="1" placeholder="Ex.: comi 2 ovos mexidos e 1 pão francês">${esc(coachTxt)}</textarea>
      <button class="btn fixo" data-acao="coachEnviar" ${coachEsperando ? 'disabled' : ''} aria-label="enviar">➤</button>
    </div>
    <input id="coachArq" type="file" accept="image/*" hidden>
  </div>

  <section class="card"><details><summary>⚙️ Configurações do Coach</summary>
    <p class="suave">Modelo: ${esc(lerLS(MODELO_LS) || 'gemini-flash-latest')} (Google Gemini, plano grátis).</p>
    <div class="linha">
      <button class="btn fantasma" data-acao="coachLimpar">🧹 Apagar conversa</button>
      <button class="btn fantasma" data-acao="coachTrocarChave">🔑 Trocar chave</button>
    </div>
  </details></section>`;
}

TELAS.coach = ['Coach', telaCoach];

// ---------- ações ----------
async function enviarCoach(texto) {
  texto = (texto || '').trim();
  if (coachEsperando || (!texto && !coachFoto)) return;
  const foto = coachFoto;
  msgsCoach().push({ papel: 'eu', txt: texto, foto: !!foto, ts: Date.now() });
  coachTxt = ''; coachFoto = null; coachUltFoto = foto;
  await responderCoach(texto, foto);
}
async function responderCoach(texto, foto) {
  coachEsperando = true; coachStatus = '';
  salvar(); render();
  try {
    msgsCoach().push(await perguntarCoach(texto, foto));
  } catch (e) {
    const ok = e instanceof ErroCoach;
    msgsCoach().push({ papel: 'ia', erro: true, repetir: !ok || ['sobrecarga', 'limite', 'rede', 'outro'].includes(e.tipo), txt: ok ? e.message : 'Algo deu errado. Tente de novo.', ts: Date.now() });
    if (!ok) console.error(e);
  }
  coachEsperando = false; coachStatus = '';
  if (msgsCoach().length > 80) db.coach = msgsCoach().slice(-80);
  salvar();
  if (aba === 'coach') render();
  else toast('🤖 O Coach respondeu');
}

Object.assign(ACOES, {
  coachSalvarChave: async el => {
    const k = $('#coachChave').value.trim();
    if (k.length < 20) return toast('Cole a chave inteira');
    el.disabled = true; el.textContent = 'Testando a chave…';
    try { await descobrirModelo(k); gravarLS(CHAVE_LS, k); toast('🤖 Coach ativado!'); render(); }
    catch (e) { el.disabled = false; el.textContent = 'Ativar Coach'; toast(e instanceof ErroCoach ? e.message : 'Não consegui testar a chave'); }
  },
  coachTrocarChave: () => { if (confirm('Remover a chave do Gemini deste aparelho?')) { gravarLS(CHAVE_LS, ''); gravarLS(MODELO_LS, ''); render(); } },
  coachLimpar: () => { if (confirm('Apagar toda a conversa com o Coach? A comida já adicionada continua no diário.')) { db.coach = []; salvar(); render(); } },
  coachEnviar: () => enviarCoach(coachTxt),
  coachRepetir: () => {
    const ms = msgsCoach();
    if (coachEsperando || !ms.at(-1)?.erro) return;
    ms.pop(); // tira a mensagem de erro e pergunta de novo
    const eu = [...ms].reverse().find(m => m.papel === 'eu'); if (!eu) return;
    responderCoach(eu.txt, eu.foto ? coachUltFoto : null);
  },
  coachSug: el => enviarCoach(el.dataset.t),
  coachFotoBtn: () => $('#coachArq').click(),
  coachSemFoto: () => { coachFoto = null; render(); },
  coachTira: el => {
    const m = msgsCoach()[+el.dataset.m]; m.itens.splice(+el.dataset.j, 1);
    salvar(); render();
  },
  coachAdd: el => {
    const m = msgsCoach()[+el.dataset.m]; if (!m || m.salvo || !m.itens.length) return;
    const d = dia(dSel()); d.ref ??= {};
    let kc = 0, pr = 0;
    for (const it of m.itens) {
      const t = totalItem(it); kc += t.kcal; pr += t.p;
      (d.ref[m.ref] ??= []).push({ id: it.id || `ia:${it.nome}`, nome: it.nome, desc: `${it.porcao ? it.porcao + ' · ' : ''}${it.gr} g`, ...t, tags: it.tags || [], ...(ehHoje() ? { ts: Date.now() } : {}) });
    }
    m.salvo = true; m.salvoEm = dSel();
    salvar(); render(); toast(`+${Math.round(kc)} kcal · ${num(pr)} g prot em ${NOME_REF[m.ref].replace(/^\S+\s/, '')}`);
  },
});

document.addEventListener('input', e => {
  if (e.target.id === 'coachTxt') {
    coachTxt = e.target.value;
    e.target.style.height = 'auto'; e.target.style.height = Math.min(140, e.target.scrollHeight) + 'px';
  }
});
document.addEventListener('keydown', e => {
  // Enter envia (Shift+Enter quebra linha)
  if (e.target.id === 'coachTxt' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); enviarCoach(coachTxt); }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.coachgr) {
    const [i, j] = el.dataset.coachgr.split(':').map(Number), it = msgsCoach()[i]?.itens[j];
    const g = parseFloat(el.value.replace(',', '.'));
    if (it && g > 0) { it.gr = clamp(Math.round(g), 1, 3000); salvar(); render(); }
  }
  if (el.dataset.coachref) { const m = msgsCoach()[+el.dataset.coachref]; if (m) { m.ref = el.value; salvar(); } }
  if (el.id === 'coachArq' && el.files[0]) {
    reduzirFoto(el.files[0]).then(f => { coachFoto = f; render(); setTimeout(() => $('#coachTxt')?.focus(), 50); })
      .catch(() => toast('Não consegui abrir essa foto'));
  }
});
