'use strict';
/* =========================================================
   Evolui — conta e nuvem (Firebase grátis)
   Login com Google ou e-mail/senha. Os dados (o mesmo objeto
   db do aparelho) ficam em Firestore: usuarios/{uid}, compactados
   (gzip + base64). Vale o salvamento mais recente; ao entrar pela
   primeira vez num aparelho com dados, o usuário escolhe qual manter.
   Sem login, o app continua funcionando só no aparelho.
   ========================================================= */

// Config pública do projeto Firebase (não é segredo; a proteção são as regras do Firestore).
const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCeUscJ3TUmNe0HwXlPqrwf8Eakj2DVs7U',
  authDomain: 'evolui-9f462.firebaseapp.com',
  projectId: 'evolui-9f462',
  appId: '1:1084127663592:web:3a423bc2b80561d83fc05d',
};
const FB_VER = '10.14.1';
const NUVEM_LS = 'evolui:nuvem'; // { uid, mod } do último sync neste aparelho

const nuvem = {
  ok: !!FIREBASE_CONFIG.apiKey,
  carregando: false,
  user: null,        // { uid, email, nome }
  estado: 'off',     // off | sync | ok | erro | offline
  ultimo: 0,         // ms do último envio/recebimento
  conflito: null,    // { remoto, modRemoto } aguardando escolha
  erroLogin: '',
  timer: null,
  unsub: null,
};

const lsNuvem = () => { try { return JSON.parse(localStorage.getItem(NUVEM_LS)) || {}; } catch (e) { return {}; } };
const gravaNuvemLS = v => { try { localStorage.setItem(NUVEM_LS, JSON.stringify(v)); } catch (e) { /* bloqueado */ } };

// ---------- compactação ----------
async function gz(txt) {
  if (typeof CompressionStream === 'undefined') return { bruto: txt };
  const s = new Blob([txt]).stream().pipeThrough(new CompressionStream('gzip'));
  const buf = new Uint8Array(await new Response(s).arrayBuffer());
  let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  return { gz: btoa(bin) };
}
async function ungz(doc) {
  if (doc.bruto) return doc.bruto;
  const bin = atob(doc.gz), buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  const s = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(s).text();
}

// ---------- SDK sob demanda ----------
function carregaScript(src) {
  return new Promise((ok, falha) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = falha; document.head.appendChild(s); });
}
let fbPronto = null;
function iniciaFirebase() {
  if (!fbPronto) fbPronto = (async () => {
    const base = `https://www.gstatic.com/firebasejs/${FB_VER}/`;
    await carregaScript(base + 'firebase-app-compat.js');
    await Promise.all([carregaScript(base + 'firebase-auth-compat.js'), carregaScript(base + 'firebase-firestore-compat.js')]);
    firebase.initializeApp(FIREBASE_CONFIG);
    const fs = firebase.firestore();
    try { await fs.enablePersistence({ synchronizeTabs: true }); } catch (e) { /* outra aba ou sem suporte */ }
    await firebase.auth().setPersistence(firebase.auth.Auth.Persistence.LOCAL);
    try { await firebase.auth().getRedirectResult(); } catch (e) { nuvem.erroLogin = msgErroLogin(e); }
    firebase.auth().onAuthStateChanged(entrou);
  })();
  return fbPronto;
}
const docUser = () => firebase.firestore().collection('usuarios').doc(nuvem.user.uid);

// ---------- sincronização ----------
const temDados = d => !!(d.pesos.length || d.doses.length || d.treinos.length || d.avaliacoes.length || Object.keys(d.dias).length || d.perfil.nome);

async function entrou(u) {
  if (nuvem.unsub) { nuvem.unsub(); nuvem.unsub = null; }
  if (!u) { nuvem.user = null; nuvem.estado = 'off'; if (aba === 'perfil' || aba === 'conta') render(); return; }
  nuvem.user = { uid: u.uid, email: u.email, nome: u.displayName || '' };
  nuvem.erroLogin = '';
  nuvem.estado = 'sync'; render();
  try {
    const snap = await docUser().get();
    const ls = lsNuvem();
    if (!snap.exists) {
      await enviar(); // conta nova: sobe o que tem aqui
    } else {
      const r = snap.data();
      if (ls.uid === u.uid) {
        // aparelho já sincronizado com esta conta: fica o mais recente
        if ((r.mod || 0) > (db._mod || 0)) await aplicarRemoto(r); else if ((db._mod || 0) > (r.mod || 0)) await enviar();
      } else if (!temDados(db)) {
        await aplicarRemoto(r);   // aparelho vazio: só puxa
      } else {
        nuvem.conflito = { remoto: r }; // os dois têm dados: o usuário escolhe
        nuvem.estado = 'ok'; irPara('conta'); return;
      }
    }
    escutar();
    nuvem.estado = 'ok';
  } catch (e) { console.error(e); nuvem.estado = navigator.onLine ? 'erro' : 'offline'; }
  render();
}

function escutar() {
  nuvem.unsub = docUser().onSnapshot(s => {
    if (!s.exists || s.metadata.hasPendingWrites) return;
    const r = s.data();
    if ((r.mod || 0) > (db._mod || 0)) aplicarRemoto(r).then(() => {
      toast('☁️ Dados atualizados de outro aparelho');
      // não redesenha no meio de uma digitação; espera sair do campo
      const foco = document.activeElement;
      if (foco && /INPUT|TEXTAREA|SELECT/.test(foco.tagName)) foco.addEventListener('blur', () => setTimeout(render, 50), { once: true });
      else render();
    });
  }, () => { nuvem.estado = 'erro'; });
}

async function aplicarRemoto(r) {
  const txt = await ungz(r);
  const novoDb = JSON.parse(txt);
  if (novoDb.v !== 1) throw new Error('formato');
  localStorage.setItem(KEY, txt);
  db = carregar();
  db._mod = r.mod;
  localStorage.setItem(KEY, JSON.stringify(db));
  gravaNuvemLS({ uid: nuvem.user.uid, mod: r.mod });
  nuvem.ultimo = Date.now();
}

async function enviar() {
  if (!nuvem.user) return;
  clearTimeout(nuvem.timer);
  db._mod ||= Date.now();
  const mod = db._mod;
  nuvem.estado = 'sync'; atualizaSelo();
  try {
    const pacote = await gz(JSON.stringify(db));
    const envio = docUser().set({ ...pacote, mod, email: nuvem.user.email || '', em: firebase.firestore.FieldValue.serverTimestamp() });
    if (!navigator.onLine) { // fica na fila do Firestore e sobe sozinho quando voltar a internet
      envio.then(() => { nuvem.estado = 'ok'; nuvem.ultimo = Date.now(); atualizaSelo(); }).catch(() => {});
      gravaNuvemLS({ uid: nuvem.user.uid, mod }); nuvem.estado = 'offline'; return atualizaSelo();
    }
    await envio;
    gravaNuvemLS({ uid: nuvem.user.uid, mod });
    nuvem.ultimo = Date.now(); nuvem.estado = 'ok';
  } catch (e) { console.error(e); nuvem.estado = navigator.onLine ? 'erro' : 'offline'; }
  atualizaSelo();
}

// chamado pelo salvar() do app: marca a hora e envia 2 s depois da última mudança
function nuvemMudou() {
  db._mod = Date.now();
  if (!nuvem.user || nuvem.conflito) return;
  clearTimeout(nuvem.timer);
  nuvem.timer = setTimeout(() => { localStorage.setItem(KEY, JSON.stringify(db)); enviar(); }, 2000);
}

// envia na hora se o app for fechado/minimizado com mudança pendente
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && nuvem.timer) enviar();
});
window.addEventListener('online', () => { if (nuvem.user && nuvem.estado !== 'ok') enviar(); });

// ---------- login ----------
function msgErroLogin(e) {
  const c = e && e.code || '';
  return ({
    'auth/invalid-credential': 'E-mail ou senha incorretos.',
    'auth/wrong-password': 'Senha incorreta.',
    'auth/user-not-found': 'Não achei conta com esse e-mail. Toque em "Criar conta".',
    'auth/email-already-in-use': 'Esse e-mail já tem conta. Toque em "Entrar".',
    'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.',
    'auth/invalid-email': 'E-mail inválido.',
    'auth/popup-closed-by-user': '',
    'auth/cancelled-popup-request': '',
    'auth/network-request-failed': 'Sem internet. Tente de novo quando conectar.',
    'auth/unauthorized-domain': 'Este endereço ainda não foi liberado no Firebase (Authentication → Settings → Authorized domains).',
    'auth/too-many-requests': 'Muitas tentativas. Espere um pouco.',
  })[c] ?? 'Não deu para entrar. Tente de novo.';
}
const ehIOSInstalado = () => /iphone|ipad|ipod/i.test(navigator.userAgent) && (navigator.standalone || matchMedia('(display-mode: standalone)').matches);

async function loginGoogle() {
  await iniciaFirebase();
  const prov = new firebase.auth.GoogleAuthProvider();
  prov.setCustomParameters({ prompt: 'select_account' });
  try { await firebase.auth().signInWithPopup(prov); }
  catch (e) {
    if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') {
      gravaNuvemLS({ ...lsNuvem(), redir: 1 });
      return firebase.auth().signInWithRedirect(prov);
    }
    nuvem.erroLogin = msgErroLogin(e); render();
  }
}
async function loginEmail(criar) {
  const email = ($('#nvEmail')?.value || '').trim(), senha = $('#nvSenha')?.value || '';
  if (!email || !senha) { nuvem.erroLogin = 'Preencha e-mail e senha.'; return render(); }
  await iniciaFirebase();
  try {
    const a = firebase.auth();
    if (criar) await a.createUserWithEmailAndPassword(email, senha); else await a.signInWithEmailAndPassword(email, senha);
  } catch (e) { nuvem.erroLogin = msgErroLogin(e); render(); }
}

// ---------- tela ----------
function seloNuvem() {
  if (!nuvem.ok) return '';
  if (!nuvem.user) return '☁️ Entrar';
  return { sync: '☁️ Salvando…', ok: '☁️ Sincronizado', erro: '⚠️ Erro na nuvem', offline: '📴 Offline (envia depois)', off: '☁️' }[nuvem.estado] || '☁️';
}
function atualizaSelo() { const s = $('#seloNuvem'); if (s) s.textContent = seloNuvem(); }

function cardConta() {
  if (!nuvem.ok) return `<section class="card"><h2>☁️ Conta e nuvem</h2><p class="suave">A nuvem ainda não foi configurada neste app.</p></section>`;
  if (!nuvem.user) return `
  <section class="card">
    <h2>☁️ Conta e nuvem</h2>
    <p class="suave">Entre para guardar seus dados na nuvem e ver tudo igual no celular e no PC. Sem entrar, os dados ficam só neste aparelho.</p>
    <button class="btn azul largo" data-acao="nvGoogle">Entrar com Google</button>
    <p class="suave" style="text-align:center;margin:10px 0 4px">ou com e-mail</p>
    <div class="grade2">
      <label>E-mail<input id="nvEmail" type="email" autocomplete="email" inputmode="email"></label>
      <label>Senha<input id="nvSenha" type="password" autocomplete="current-password" minlength="6"></label>
    </div>
    <div class="linha" style="margin-top:8px">
      <button class="btn" data-acao="nvEntrar">Entrar</button>
      <button class="btn fantasma" data-acao="nvCriar">Criar conta</button>
      <button class="btn fantasma" data-acao="nvEsqueci">Esqueci a senha</button>
    </div>
    ${nuvem.erroLogin ? `<p class="alerta">${esc(nuvem.erroLogin)}</p>` : ''}
    ${ehIOSInstalado() ? '<p class="suave">No iPhone com o app instalado, se o Google não abrir, use e-mail e senha.</p>' : ''}
  </section>`;
  const u = nuvem.user, quando = nuvem.ultimo ? new Date(nuvem.ultimo).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
  return `
  <section class="card">
    <h2>☁️ Conta e nuvem</h2>
    <p>Conectado como <b>${esc(u.nome || u.email || 'você')}</b>${u.nome && u.email ? `<br><span class="suave">${esc(u.email)}</span>` : ''}</p>
    <p class="suave"><span id="seloNuvem">${seloNuvem()}</span>${quando ? ` · última sincronização ${quando}` : ''}</p>
    <p class="suave">Tudo que você registra vai para a nuvem em segundos e aparece nos outros aparelhos em que você entrou com a mesma conta. Sem internet, salva aqui e envia quando voltar.</p>
    <div class="linha">
      <button class="btn fantasma" data-acao="nvAgora">Sincronizar agora</button>
      <button class="btn fantasma" data-acao="nvSair">Sair</button>
    </div>
  </section>`;
}

function telaConta() {
  const c = nuvem.conflito;
  if (!c) return cardConta();
  return `
  <section class="card">
    <h2>☁️ Qual versão manter?</h2>
    <p>Sua conta já tem dados na nuvem, e este aparelho também tem dados. Escolha qual fica. A outra é substituída.</p>
    <p class="suave">Nuvem: salva em ${new Date(c.remoto.mod || 0).toLocaleString('pt-BR')}<br>
    Este aparelho: ${db.pesos.length} pesagens, ${db.doses.length} doses, ${Object.keys(db.dias).length} dias registrados</p>
    <button class="btn azul largo" data-acao="nvUsarNuvem">Usar os dados da nuvem</button>
    <button class="btn fantasma largo" style="margin-top:8px" data-acao="nvUsarAqui">Usar os dados deste aparelho</button>
    <p class="suave">Dica: antes de escolher, você pode tocar em Exportar no Perfil para guardar uma cópia deste aparelho.</p>
  </section>`;
}
TELAS.conta = ['Conta', telaConta];

Object.assign(ACOES, {
  nvGoogle: () => { nuvem.erroLogin = ''; loginGoogle(); },
  nvEntrar: () => { nuvem.erroLogin = ''; loginEmail(false); },
  nvCriar: () => { nuvem.erroLogin = ''; loginEmail(true); },
  nvEsqueci: async () => {
    const email = ($('#nvEmail')?.value || '').trim();
    if (!email) { nuvem.erroLogin = 'Digite seu e-mail acima e toque de novo.'; return render(); }
    await iniciaFirebase();
    try { await firebase.auth().sendPasswordResetEmail(email); toast('📧 Enviei um link para trocar a senha'); }
    catch (e) { nuvem.erroLogin = msgErroLogin(e); render(); }
  },
  nvSair: async () => {
    if (!confirm('Sair da conta? Os dados continuam neste aparelho, mas param de sincronizar.')) return;
    if (nuvem.timer) await enviar();
    await firebase.auth().signOut();
    gravaNuvemLS({});
    render();
  },
  nvAgora: () => enviar().then(() => toast(nuvem.estado === 'ok' ? '☁️ Sincronizado' : '⚠️ Não consegui sincronizar')),
  nvUsarNuvem: async () => {
    const r = nuvem.conflito.remoto; nuvem.conflito = null;
    await aplicarRemoto(r); escutar(); nuvem.estado = 'ok'; toast('☁️ Dados da nuvem carregados'); irPara('hoje');
  },
  nvUsarAqui: async () => {
    if (!confirm('Substituir os dados da nuvem pelos deste aparelho?')) return;
    nuvem.conflito = null; db._mod = Date.now(); salvar(); await enviar(); escutar(); toast('☁️ Dados deste aparelho enviados'); irPara('hoje');
  },
});

// login: se já entrou antes neste aparelho, liga o Firebase no início
document.addEventListener('DOMContentLoaded', () => {
  if (!nuvem.ok) return;
  const ls = lsNuvem();
  if (ls.uid || ls.redir) iniciaFirebase().catch(() => { nuvem.estado = 'offline'; });
});
