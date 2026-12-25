// Interface simples: os erros aparecem como "tipo do problema + o que fazer" (com um botão para a tela certa), sem mensagens técnicas;
// o ajuste fino do equalizador fica escondido até pedir.
(() => {
  const KINDS = [
    [/sess[aã]o|expirou|entre de novo|login|google|porta \d+|conta/i, 'Problema na sua conta', 'Vá em Configurações → Geral e clique em "Entrar com Google" de novo.', 'settings', 'Abrir Configurações'],
    [/sem conex|sem internet|fetch failed|ENOTFOUND|ETIMEDOUT|network|tempo esgotado|verificar agora|baixar/i, 'Problema de internet', 'Confira a conexão e tente de novo.', null, null],
    [/desligad/i, 'Clipes desligados', 'Ligue o interruptor na aba Clipes.', 'clips', 'Abrir Clipes'],
    [/ainda n[aã]o h[aá]|iniciando|j[aá] estou salvando/i, 'Aguarde um instante', 'A gravação está se preparando. Tente de novo em alguns segundos.', null, null],
    [/sem jogo|jogo detectado/i, 'Nenhum jogo aberto', 'Na aba Clipes, abra "Avançado" e desligue "Só enquanto um jogo estiver aberto".', 'clips', 'Abrir Clipes'],
    [/grava|ffmpeg|clipe|buffer|codific|corte|cortar|encoder|nvenc/i, 'Problema na gravação', 'Na aba Clipes, troque a opção "Gravar usando" e ligue de novo.', 'clips', 'Abrir Clipes'],
    [/microfone|APO|equalizador|motor|device selector/i, 'Problema no som', 'Abra a aba Dispositivo e siga o passo indicado.', 'device', 'Abrir Dispositivo']
  ];
  const DEFAULT = ['Algo não deu certo', 'Feche e abra o Fuxi Hub. Se continuar, atualize em Configurações → Sobre.', 'settings', 'Abrir Configurações'];
  function friendly(msg) { const k = KINDS.find(k => k[0].test(String(msg || ''))); const [type, tip, page, label] = k ? k.slice(1) : DEFAULT; return { type, tip, page, label }; }
  const html = msg => { const f = friendly(msg); return `<div class="ferr"><div><b>${f.type}</b><span>${f.tip}</span></div>${f.page ? `<button class="ghost" data-errgo="${f.page}">${f.label}</button>` : ''}</div>`; };
  window.FuxiErr = { friendly, html, show: (el, msg) => { el.hidden = !msg; const h = msg ? html(msg) : ''; if (el.dataset.err !== h) { el.dataset.err = h; el.innerHTML = h; } }, toast: msg => { const f = friendly(msg); window.toast(f.type + ': ' + f.tip); clearTimeout(window.toast.t); window.toast.t = setTimeout(() => document.querySelector('#toast').classList.remove('show'), 6000); } };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-errgo]'); if (b) window.go(b.dataset.errgo); });

  // Equalizador: só frequência e ganho; Q e tipo de filtro ficam em "Ajuste fino"
  const panel = document.querySelector('.bandpanel');
  if (panel) {
    const btn = Object.assign(document.createElement('button'), { className: 'ghost finebtn', textContent: 'Ajuste fino' });
    btn.onclick = () => panel.classList.toggle('fine');
    panel.insertBefore(btn, document.querySelector('#bpReset'));
  }

  // textos novos em inglês e espanhol
  const T = {
    'Problema na sua conta': ['Account problem', 'Problema en tu cuenta'], 'Problema de internet': ['Internet problem', 'Problema de internet'], 'Clipes desligados': ['Clips are off', 'Clips apagados'],
    'Aguarde um instante': ['Give it a moment', 'Espera un momento'], 'Nenhum jogo aberto': ['No game open', 'Ningún juego abierto'], 'Problema na gravação': ['Recording problem', 'Problema en la grabación'],
    'Problema no som': ['Sound problem', 'Problema de sonido'], 'Algo não deu certo': ['Something went wrong', 'Algo salió mal'], 'Ajuste fino': ['Fine tune', 'Ajuste fino'],
    'Abrir Configurações': ['Open Settings', 'Abrir Configuración'], 'Abrir Clipes': ['Open Clips', 'Abrir Clips'], 'Abrir Dispositivo': ['Open Device', 'Abrir Dispositivo'],
    'Confira a conexão e tente de novo.': ['Check your connection and try again.', 'Revisa la conexión e inténtalo de nuevo.'],
    'Ligue o interruptor na aba Clipes.': ['Turn on the switch in the Clips tab.', 'Activa el interruptor en la pestaña Clips.'],
    'Vá em Configurações → Geral e clique em "Entrar com Google" de novo.': ['Go to Settings → General and click the Google sign-in button again.', 'Ve a Configuración → General y vuelve a iniciar sesión con Google.'],
    'A gravação está se preparando. Tente de novo em alguns segundos.': ['The recording is getting ready. Try again in a few seconds.', 'La grabación se está preparando. Inténtalo en unos segundos.'],
    'Na aba Clipes, abra "Avançado" e desligue "Só enquanto um jogo estiver aberto".': ['In the Clips tab, open Advanced and turn off game-only recording.', 'En Clips, abre Avanzado y desactiva grabar solo con juegos.'],
    'Na aba Clipes, troque a opção "Gravar usando" e ligue de novo.': ['In the Clips tab, change the recording device and turn it on again.', 'En Clips, cambia con qué se graba y actívalo de nuevo.'],
    'Abra a aba Dispositivo e siga o passo indicado.': ['Open the Device tab and follow the step shown.', 'Abre la pestaña Dispositivo y sigue el paso indicado.'],
    'Feche e abra o Fuxi Hub. Se continuar, atualize em Configurações → Sobre.': ['Close and reopen Fuxi Hub. If it persists, update in Settings → About.', 'Cierra y abre Fuxi Hub. Si continúa, actualiza en Configuración → Acerca de.'],
    'Problema de internet: confira a conexão e clique em verificar de novo.': ['Internet problem: check your connection and check again.', 'Problema de internet: revisa la conexión y verifica de nuevo.'],
    'O hub baixa a versão nova sozinho. Você escolhe quando instalar.': ['The hub downloads new versions by itself. You choose when to install.', 'El hub descarga las versiones nuevas solo. Tú eliges cuándo instalar.'],
    'Animações mais suaves, usando mais memória. O app reinicia ao mudar.': ['Smoother animations, using more memory. The app restarts when changed.', 'Animaciones más suaves, con más memoria. La app se reinicia al cambiar.'],
    'Melhora a sua voz no microfone do fone. O som que você ouve não muda.': ['Improves your voice on the headset mic. What you hear does not change.', 'Mejora tu voz en el micrófono. Lo que escuchas no cambia.'],
    'por clipe salvo': ['per saved clip', 'por clip guardado'], 'Ativar no fone': ['Enable on headset', 'Activar en el auricular'], 'Instalar equalizador': ['Install equalizer', 'Instalar ecualizador']
  };
  const d = window.I18N_DICT || {};
  ['en', 'es'].forEach((l, i) => { if (d[l]) Object.entries(T).forEach(([k, v]) => { if (d[l].D[k] === undefined) d[l].D[k] = v[i]; }); });
})();
