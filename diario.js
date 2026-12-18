'use strict';
/* =========================================================
   Evolui — Relatório do dia
   Junta tudo do dia (comida, horários, jejum, água, fibra,
   sintomas, Mounjaro, dor, sono, treino, peso), dá a nota,
   aponta o que foi bem / o que ajustar / o que fazer amanhã
   e, se o Coach estiver ativo, pede uma análise escrita à IA.
   ========================================================= */

let diarioEsperando = false, diarioStatus = '';

function analisarDia(ds) {
  const x = db.dias[ds] || {}, t = totaisDia(ds), m = metasDieta(), ma = metaAgua();
  const bom = [], ajustar = [], amanha = [], sec = {};
  const comeu = itensDia(ds).length > 0;

  // --- alimentação ---
  const pctP = t.p / m.prot;
  if (comeu || t.p > 0) {
    if (pctP >= 0.9) bom.push(`🍗 Proteína batida: ${Math.round(t.p)} de ${m.prot} g.`);
    else if (pctP < 0.7) { ajustar.push(`🍗 Proteína baixa: ${Math.round(t.p)} de ${m.prot} g (faltaram ${Math.round(m.prot - t.p)} g).`); amanha.push('Comece o dia com proteína (ovos, iogurte proteico ou whey) e coloque proteína em todas as refeições.'); }
  }
  if (comeu) {
    if (t.kcal < m.piso * 0.85) { ajustar.push(`🍽️ Comeu pouco: ${Math.round(t.kcal)} kcal, abaixo do mínimo seguro (~${m.piso}). Pouca comida por muitos dias faz perder músculo.`); amanha.push('Mesmo sem fome, faça as refeições pequenas do Cardápio nos horários: um pouco de cada vez.'); }
    else if (t.kcal > m.kcal * 1.1) ajustar.push(`🍽️ Passou da meta: ${Math.round(t.kcal)} de ${m.kcal} kcal.`);
    else bom.push(`🍽️ Calorias na faixa certa: ${Math.round(t.kcal)} kcal (meta ${m.kcal}).`);
    if (t.fi >= m.fibra * 0.8) bom.push(`🥦 Fibra boa: ${Math.round(t.fi)} g.`);
    else if (t.fi < m.fibra * 0.5) { ajustar.push(`🥦 Pouca fibra: ${Math.round(t.fi)} de ${m.fibra} g.`); amanha.push('Inclua feijão/lentilha no almoço e uma fruta com casca no lanche.'); }
  } else ajustar.push('🍽️ Nenhuma comida registrada: sem isso o app não consegue analisar a alimentação.');

  // --- refeições, horários e jejum ---
  const ativas = refsAtivas(), card = x.card || {};
  const puladas = ativas.filter(k => card[k]?.s === 'pulei');
  const semResposta = ativas.filter(k => !refFeita(k, ds));
  const j = analisarJejum(ds);
  sec.refeicoes = REFEICOES.filter(([k]) => ativas.includes(k) || (x.ref?.[k] || []).length).map(([k, n]) => {
    const itens = x.ref?.[k] || [], h = horaRefeicao(k, ds), st = card[k];
    const kc = itens.reduce((s, i) => s + i.kcal, 0), pr = itens.reduce((s, i) => s + i.p, 0);
    return { k, n, hora: h, st, kc, pr, pulou: st?.s === 'pulei', vazio: !itens.length && !st };
  });
  if (puladas.length) ajustar.push(`⏭️ Pulou: ${puladas.map(nomeRefCurto).join(', ')}.`);
  if (semResposta.length && ds < hoje()) ajustar.push(`❓ Sem confirmar: ${semResposta.map(nomeRefCurto).join(', ')} (não dá para saber se comeu).`);
  if (j.maior && j.maior.horas >= 5) { ajustar.push(`⏳ Ficou ${num(j.maior.horas, 1)} h sem comer entre ${nomeRefCurto(j.maior.de.k).toLowerCase()} (${j.maior.de.hora}) e ${nomeRefCurto(j.maior.ate.k).toLowerCase()} (${j.maior.ate.hora}).`); amanha.push('Não passe de 4 a 5 h sem comer durante o dia: um lanche pequeno com proteína já resolve.'); }
  else if (j.lista.length >= 3) bom.push('⏰ Boa distribuição das refeições ao longo do dia.');
  if (j.noturno != null && j.noturno >= 14) ajustar.push(`🌙 Jejum da noite longo: ${num(j.noturno, 1)} h até a primeira refeição.`);
  if (j.primeira && j.primeira.min > 11 * 60) { ajustar.push(`☕ Primeira refeição só às ${j.primeira.hora}.`); amanha.push('Tome café da manhã até umas 9 h, mesmo que pequeno (iogurte, ovo ou vitamina).'); }
  if (j.aprox) sec.aprox = j.aprox;

  // --- água ---
  const ag = x.agua || 0;
  if (ag >= ma * 0.9) bom.push(`💧 Água em dia: ${num(ag / 1000, 2)} L.`);
  else if (ag < ma * 0.6) { ajustar.push(`💧 Pouca água: ${num(ag / 1000, 2)} de ${num(ma / 1000)} L.`); amanha.push('Deixe uma garrafa à vista e beba aos goles: com o Mounjaro desidrata mais fácil.'); }

  // --- sintomas e Mounjaro ---
  const s = x.sint || {}, fortes = SINTOMAS.filter(([k]) => (s[k] || 0) >= 3);
  const u = [...dosesOrd()].reverse().find(d => d.data <= ds), off = u ? diffDias(u.data, ds) : null;
  sec.dose = u ? (off === 0 ? 'Dia da aplicação' : `${off}º dia depois da aplicação (${fmtDose(u)})`) : null;
  if (fortes.length) ajustar.push(`🩺 Sintomas fortes: ${fortes.map(([k, n]) => `${n.toLowerCase()} ${s[k]}/5`).join(', ')}${off != null && off <= 2 ? ` (${off === 0 ? 'dia da aplicação' : `${off}º dia após aplicar`}, quando costuma ser mais forte)` : ''}.`);
  else if (Object.keys(s).length) bom.push('🩺 Sem sintomas fortes.');
  if ((s.intestino || 0) >= 3) amanha.push('Intestino preso: mais água, fibra (aveia, chia, feijão, ameixa) e uma caminhada.');
  if ((s.enjoo || 0) >= 3) amanha.push('Para o enjoo: refeições pequenas, frias e com pouca gordura; coma devagar.');

  // --- dor e sono ---
  const dor = typeof avaliarDor === 'function' ? avaliarDor(ds) : null;
  if (dor) { if (dor.nivel === 'normal') sec.dor = `💪 Dor ${x.dor.n}/5: ${dor.titulo}`; else ajustar.push(`💪 Dor ${x.dor.n}/5: ${dor.titulo.replace(/<[^>]+>/g, '')}`); }
  if (x.sono) {
    if (x.sono >= 7) bom.push(`😴 Dormiu bem: ~${x.sono} h.`);
    else if (x.sono < 6) { ajustar.push(`😴 Dormiu pouco: ~${x.sono} h.`); amanha.push('Tente dormir 7 h ou mais: sono curto aumenta a fome e atrapalha a recuperação.'); }
  }

  // --- treino ---
  const tr = db.treinos.filter(q => q.data === ds);
  if (tr.length) bom.push(`🏋️ Treinou: ${tr.map(rotulo).join(', ')}${tr.some(q => q.kcal) ? ` (~${tr.reduce((a, q) => a + (q.kcal || 0), 0)} kcal no cardio)` : ''}.`);

  // --- peso ---
  const ps = pesosOrd(), pi = ps.findIndex(p => p.data === ds);
  if (pi >= 0) sec.peso = { kg: ps[pi].kg, dif: pi > 0 ? ps[pi].kg - ps[pi - 1].kg : null, antes: pi > 0 ? ps[pi - 1].data : null };

  return { ds, t, m, ma, x, bom, ajustar, amanha: [...new Set(amanha)].slice(0, 4), sec, j, tr, dor, nota: typeof notaDia === 'function' ? notaDia(ds) : null };
}

// texto completo do dia (vai para a IA)
function textoDia(r) {
  const L = [], x = r.x;
  L.push(`DIA: ${fmtDataLonga(r.ds)}${r.nota ? ` · nota do app ${r.nota.nota}/100` : ''}`);
  L.push(`METAS: ${r.m.kcal} kcal (mínimo ${r.m.piso}), ${r.m.prot} g proteína, ${r.m.fibra} g fibra, ${num(r.ma / 1000)} L água. Objetivo: ${OBJETIVO.find(o => o[0] === (db.perfil.objetivo || 'perder'))[1]}.`);
  L.push(`COMEU: ${Math.round(r.t.kcal)} kcal, ${Math.round(r.t.p)} g proteína, ${Math.round(r.t.c)} g carbo, ${Math.round(r.t.g)} g gordura, ${Math.round(r.t.fi)} g fibra.`);
  for (const q of r.sec.refeicoes) L.push(`- ${q.n.replace(/^\S+\s/, '')}: ${q.pulou ? 'NÃO COMEU' : q.vazio ? 'não registrado' : `${q.hora ? `às ${q.hora.hora}${q.hora.aprox ? ' (aprox.)' : ''}, ` : ''}${Math.round(q.kc)} kcal, ${Math.round(q.pr)} g prot: ${(x.ref?.[q.k] || []).map(i => i.nome).join(', ') || q.st?.nome || '?'}`}`);
  if (r.j.maior) L.push(`MAIOR INTERVALO SEM COMER NO DIA: ${num(r.j.maior.horas, 1)} h. JEJUM DA NOITE: ${r.j.noturno != null ? num(r.j.noturno, 1) + ' h' : '?'}.`);
  L.push(`ÁGUA: ${num((x.agua || 0) / 1000, 2)} L.`);
  const s = SINTOMAS.filter(([k]) => x.sint?.[k] > 0).map(([k, n]) => `${n} ${x.sint[k]}/5`);
  L.push(`SINTOMAS: ${s.length ? s.join(', ') : 'nenhum marcado'}. MOUNJARO: ${r.sec.dose || 'sem aplicação registrada'}.`);
  if (x.dor?.n) L.push(`DOR: ${x.dor.n}/5 ${x.dor.reg?.join(', ') || ''}; avaliação do app: ${r.dor?.titulo.replace(/<[^>]+>/g, '') || '-'}`);
  if (x.sono) L.push(`SONO: ~${x.sono} h.`);
  L.push(`TREINO: ${r.tr.length ? r.tr.map(q => `${rotulo(q).replace(/^\S+\s/, '')}${q.min ? ` ${q.min} min` : ''}`).join(', ') : 'descanso'}.`);
  if (r.sec.peso) L.push(`PESO: ${num(r.sec.peso.kg)} kg${r.sec.peso.dif != null ? ` (${r.sec.peso.dif > 0 ? '+' : ''}${num(r.sec.peso.dif)} kg desde ${fmtData(r.sec.peso.antes)})` : ''}.`);
  const pa = pesoAtual(), rt = ritmoSemanal();
  if (pa) L.push(`TENDÊNCIA: peso atual ${num(pa)} kg${db.perfil.pesoMeta ? `, meta ${num(db.perfil.pesoMeta)} kg` : ''}${rt ? `, ritmo ${num(rt.kg, 2)} kg/semana` : ''}.`);
  return L.join('\n');
}

const listaRel = (arr, vazio) => arr.length ? `<ul class="rel">${arr.map(t => `<li>${t}</li>`).join('')}</ul>` : `<p class="suave">${vazio}</p>`;

function telaDiario() {
  const ds = dSel(), r = analisarDia(ds), x = r.x, temIA = typeof lerLS === 'function' && !!lerLS(CHAVE_LS);
  const fx = r.nota ? faixaDia(r.nota.nota) : null;
  return `
  ${navDia()}
  <section class="card"><h2>📋 Relatório ${ehHoje() ? 'de hoje' : 'do dia'} <small>${fmtDataLonga(ds)}</small></h2>
    ${r.nota ? `<div class="notadia" style="border-color:${fx[2]}"><b style="color:${fx[2]}">${r.nota.nota}</b><span>${fx[1]}</span></div>
      <ul class="rel">${r.nota.partes.map(p => `<li>${p[1]} <span class="suave">${p[4]} · ${Math.round(p[3] * 100)}%</span></li>`).join('')}</ul>`
    : '<p class="suave">Nada registrado neste dia ainda.</p>'}
    ${ehHoje() ? '<p class="suave">O dia ainda não acabou: a análise vai ficando completa conforme você registra.</p>' : ''}
  </section>

  <section class="card"><h2>✅ O que foi bem</h2>${listaRel(r.bom, 'Registre mais coisas para aparecer aqui.')}</section>
  <section class="card"><h2>⚠️ O que ajustar</h2>${listaRel(r.ajustar, 'Nada para ajustar. 👏')}</section>
  ${r.amanha.length ? `<section class="card destaque"><h2>📌 Para amanhã</h2>${listaRel(r.amanha, '')}</section>` : ''}

  <section class="card"><h2>🍽️ Refeições e horários</h2>
    <ul class="lista">${r.sec.refeicoes.map(q => `<li><span>${q.n} ${q.hora ? `<span class="suave">${q.hora.aprox ? '≈' : ''}${q.hora.hora}</span>` : ''}</span>
      <span>${q.pulou ? '❌ não comeu' : q.vazio ? '<span class="suave">sem registro</span>' : `${Math.round(q.kc)} kcal · ${num(q.pr, 0)} g`}</span></li>`).join('')}</ul>
    <div class="stats" style="margin-top:8px">
      <div><b>${r.j.primeira?.hora || '–'}</b><span>1ª refeição</span></div>
      <div><b>${r.j.ultima?.hora || '–'}</b><span>última</span></div>
      <div><b>${r.j.maior ? num(r.j.maior.horas, 1) + ' h' : '–'}</b><span>maior intervalo</span></div>
      <div><b>${r.j.noturno != null ? num(r.j.noturno, 1) + ' h' : '–'}</b><span>jejum da noite</span></div>
    </div>
    ${r.sec.aprox ? `<p class="suave">≈ ${r.sec.aprox} horário(s) aproximado(s) (“não lembro a hora”).</p>` : ''}
    <p class="suave">Corrija os horários no <a href="#" data-ir="cardapio">Cardápio</a>.</p>
  </section>

  <section class="card"><h2>📊 Números do dia</h2>
    <div class="stats">
      <div><b>${Math.round(r.t.kcal)}</b><span>kcal (meta ${r.m.kcal})</span></div>
      <div><b>${Math.round(r.t.p)} g</b><span>proteína (${r.m.prot})</span></div>
      <div><b>${Math.round(r.t.fi)} g</b><span>fibra (${r.m.fibra})</span></div>
      <div><b>${num((x.agua || 0) / 1000, 1)} L</b><span>água (${num(r.ma / 1000)})</span></div>
      <div><b>${x.sono ? `${x.sono} h` : '–'}</b><span>sono</span></div>
      <div><b>${r.sec.peso ? num(r.sec.peso.kg) : '–'}</b><span>peso${r.sec.peso?.dif != null ? ` (${r.sec.peso.dif > 0 ? '+' : ''}${num(r.sec.peso.dif)})` : ''}</span></div>
    </div>
    ${r.sec.dose ? `<p class="suave">💉 ${r.sec.dose}</p>` : ''}
    ${r.sec.dor ? `<p class="suave">${r.sec.dor}</p>` : ''}
  </section>

  <section class="card"><h2>🤖 Análise do Coach</h2>
    ${x.analise ? `<div class="analise">${fmtTexto(x.analise.txt)}</div><p class="suave">Gerada às ${new Date(x.analise.ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.</p>` : ''}
    ${temIA ? `<button class="btn azul largo nao-imprimir" data-acao="diarioIA" ${diarioEsperando ? 'disabled' : ''}>${diarioEsperando ? `⏳ ${esc(diarioStatus || 'Analisando seu dia…')}` : x.analise ? '🔁 Gerar de novo' : '🤖 Pedir análise completa à IA'}</button>`
      : '<p class="suave">Ative o Coach (botão 🤖) para receber também uma análise escrita pela IA. A análise acima já é feita pelo app, sem internet.</p>'}
  </section>

  <button class="btn fantasma largo nao-imprimir" data-acao="diarioPDF">🖨️ Salvar relatório em PDF</button>`;
}

TELAS.diario = ['Relatório', telaDiario];

function cardDiario() {
  const ds = dSel(), n = typeof notaDia === 'function' ? notaDia(ds) : null;
  return `<section class="card"><h2>📋 Relatório ${ehHoje() ? 'de hoje' : 'do dia'}${n ? ` <small>nota ${n.nota}</small>` : ''}</h2>
    <p class="suave">Análise de tudo: comida, horários, jejum, água, sintomas, dor, sono, treino e peso, com o que ajustar amanhã.</p>
    <button class="btn largo" data-ir="diario">Ver relatório e análise →</button></section>`;
}

const PROMPT_DIA = `Você é o Coach do app Evolui. Analise o dia do usuário com base nos dados abaixo. Ele usa Mounjaro (tirzepatida) com acompanhamento médico; você não é médico, não sugira mudar dose nem faça diagnóstico.
Escreva em português do Brasil, direto e acolhedor, em tópicos curtos com estes títulos em negrito (use **título**):
**Resumo** (2 frases, com a nota do dia), **Alimentação**, **Horários e jejum**, **Hidratação**, **Corpo** (sintomas, dor, sono, treino), **Para amanhã** (3 ações práticas e específicas, com alimentos e horários).
Use os números. Aponte relações entre os dados (ex.: pouca água + intestino preso, dia após a aplicação + enjoo, jejum longo + tontura, dormiu pouco + fome). Se algo for sinal de alerta, diga para procurar o médico. No máximo 220 palavras.`;

Object.assign(ACOES, {
  diarioPDF: () => window.print(),
  diarioIA: async () => {
    if (diarioEsperando) return;
    const ds = dSel(), r = analisarDia(ds);
    diarioEsperando = true; diarioStatus = ''; render();
    try {
      const d = await gemini({
        systemInstruction: { parts: [{ text: PROMPT_DIA }] },
        contents: [{ role: 'user', parts: [{ text: `${textoDia(r)}\n\nANÁLISE AUTOMÁTICA DO APP\nBem: ${r.bom.join(' | ').replace(/<[^>]+>/g, '')}\nAjustar: ${r.ajustar.join(' | ').replace(/<[^>]+>/g, '')}` }] }],
        generationConfig: { maxOutputTokens: 1500, temperature: 0.6 },
      }, s => { diarioStatus = s; if (aba === 'diario') render(); });
      const txt = (d.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('').trim();
      if (!txt) throw new ErroCoach('A IA não respondeu. Tente de novo.');
      dia(ds).analise = { txt, ts: Date.now() };
      salvar();
    } catch (e) {
      toast(e instanceof ErroCoach ? e.message : 'Não consegui gerar a análise');
      if (!(e instanceof ErroCoach)) console.error(e);
    }
    diarioEsperando = false; diarioStatus = '';
    if (aba === 'diario') render();
  },
});
