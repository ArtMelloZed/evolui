'use strict';
/* =========================================================
   Evolui — instalar o app (Android/PC: botão nativo;
   iPhone: passo a passo; PC: QR code para abrir no celular)
   ========================================================= */

const LINK_APP = 'https://artmellozed.github.io/evolui/';
let promptInstalar = null;
const instalado = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ehIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const ehCelular = ehIOS || /android|mobile/i.test(navigator.userAgent);

window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptInstalar = e; render(); });
window.addEventListener('appinstalled', () => { promptInstalar = null; toast('📲 Evolui instalado! Procure o ícone verde.'); render(); });

function cardInstalar(local) {
  if (instalado()) return local === 'perfil' ? '<section class="card"><h2>📲 App</h2><p class="suave">✅ Você está usando o app instalado.</p></section>' : '';
  if (local === 'hoje' && db.perfil.instalarDispensado) return '';
  const depois = local === 'hoje' ? '<button class="btn fantasma" data-acao="instalarDepois">Agora não</button>' : '';
  let corpo;
  if (promptInstalar && ehCelular && !ehIOS) {
    corpo = `<p>Instale o Evolui no celular: abre em tela cheia, com ícone próprio e funciona sem internet.</p>
      <div class="linha"><button class="btn" data-acao="instalar">📲 Instalar o app</button>${depois}</div>`;
  } else if (ehIOS) {
    corpo = `<p>Para instalar no iPhone:</p>
      <ol class="itens"><li>Abra este link no <b>Safari</b></li>
      <li>Toque em <b>Compartilhar</b> (quadrado com a seta ↑)</li>
      <li>Toque em <b>Adicionar à Tela de Início</b> → <b>Adicionar</b></li></ol>${depois}`;
  } else if (ehCelular) {
    corpo = `<p>Para instalar no celular:</p>
      <ol class="itens"><li>Abra este link no <b>Chrome</b></li>
      <li>Toque nos <b>3 pontinhos ⋮</b> lá em cima</li>
      <li>Toque em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b></li></ol>${depois}`;
  } else {
    corpo = `<div class="qr"><img src="img/qr.png" alt="QR code do app" width="132" height="132">
        <div><p><b>Instale no celular:</b> aponte a câmera do celular para o QR code e abra o link.</p>
        <p class="suave">${LINK_APP}</p>
        <button class="chip" data-acao="copiarLink">📋 Copiar link</button></div></div>
      ${promptInstalar ? '<button class="btn largo" style="margin-top:10px" data-acao="instalar">💻 Instalar também neste PC</button>' : ''}
      ${depois}`;
  }
  return `<section class="card destaque"><h2>📲 Baixar o app</h2>${corpo}</section>`;
}

Object.assign(ACOES, {
  instalar: async () => {
    if (!promptInstalar) return;
    promptInstalar.prompt();
    try { await promptInstalar.userChoice; } catch (e) { }
    promptInstalar = null; render();
  },
  instalarDepois: () => { db.perfil.instalarDispensado = true; salvar(); render(); toast('Você acha a opção depois em ⚙️ Perfil'); },
  copiarLink: async () => {
    try { await navigator.clipboard.writeText(LINK_APP); toast('Link copiado! Mande no seu WhatsApp e abra no celular.'); }
    catch (e) { toast(LINK_APP); }
  },
});
