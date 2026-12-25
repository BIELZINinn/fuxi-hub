// Perfil personalizado (aba "Seu perfil"): avatar entre os que vêm no app, nome, cor, habilidades e jogo favorito. Fica na conta junto com o resto.
(() => {
  // desenhos próprios, feitos em código: [cor de cima, cor de baixo, traço]
  const AV = {
    fone: ['#2ef2ff', '#1b4fd8', '<path d="M14 36v-6a18 18 0 0136 0v6"/><rect x="12" y="34" width="9" height="14" rx="4"/><rect x="43" y="34" width="9" height="14" rx="4"/>'],
    coroa: ['#ffd24d', '#d9480f', '<path d="M14 42l-2-22 12 10 8-14 8 14 12-10-2 22z"/><path d="M16 49h32"/>'],
    fogo: ['#ff8a2e', '#b3123b', '<path d="M32 10c2 10 16 16 16 28a16 16 0 01-32 0c0-8 6-12 8-18 3 4 4 7 4 10 3-4 5-11 4-20z"/>'],
    raio: ['#ffe14d', '#7a3cff', '<path d="M36 8L18 36h12l-3 20 19-30H34z"/>'],
    fantasma: ['#b9a6ff', '#3d2a8c', '<path d="M16 52V28a16 16 0 0132 0v24l-6-5-5 5-5-5-5 5-5-5z"/><circle cx="26" cy="28" r="2.5"/><circle cx="38" cy="28" r="2.5"/>'],
    robo: ['#5ee0a0', '#0f6b6b', '<rect x="14" y="20" width="36" height="28" rx="8"/><path d="M32 20v-9M22 40h20"/><circle cx="24" cy="31" r="3"/><circle cx="40" cy="31" r="3"/>'],
    gato: ['#ff9ecb', '#8a2a78', '<path d="M16 46V14l10 9h12l10-9v32c-6 8-26 8-32 0z"/><path d="M26 35h.1M38 35h.1M29 43q3 2 6 0"/>'],
    caveira: ['#cfd8dc', '#37474f', '<path d="M14 28a18 18 0 0136 0c0 8-5 10-7 13v9H21v-9c-2-3-7-5-7-13z"/><circle cx="25" cy="30" r="4"/><circle cx="39" cy="30" r="4"/><path d="M28 50v-5M36 50v-5"/>'],
    bola: ['#7ed957', '#146c3c', '<circle cx="32" cy="32" r="20"/><path d="M32 22l9 7-3 11H26l-3-11zM32 22V12M41 29l10-4M38 40l6 9M26 40l-6 9M23 29l-10-4"/>'],
    volante: ['#ff5c5c', '#5a0f1c', '<circle cx="32" cy="32" r="20"/><circle cx="32" cy="32" r="5"/><path d="M12 30h15M37 30h15M32 37v15"/>'],
    mira: ['#4dd2ff', '#12315c', '<circle cx="32" cy="32" r="17"/><path d="M32 8v14M32 42v14M8 32h14M42 32h14"/>'],
    foguete: ['#ff7a8a', '#3a2a9c', '<path d="M32 8c11 9 12 22 8 34H24c-4-12-3-25 8-34z"/><circle cx="32" cy="26" r="5"/><path d="M24 34l-9 12 10-2M40 34l9 12-10-2M28 48l4 8 4-8"/>']
  };
  const SKILLS = ['Rusher', 'Sniper', 'Suporte', 'Estrategista', 'Construtor', 'Furtivo', 'Clutch', 'Líder', 'Piloto', 'Artilheiro', 'Explorador', 'Sobrevivente'];
  const COLORS = ['#2ef2ff', '#b57bff', '#ff4d8d', '#ff8a2e', '#ffd24d', '#5ee0a0', '#4d8bff', '#ff4d4d'];
  const avatar = (id, size) => { const [a, b, d] = AV[id] || AV.fone; return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" style="border-radius:50%;background:linear-gradient(150deg,${a},${b});flex:none"><g transform="translate(6.4 6.4) scale(.8)" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`; };

  let box = null, editing = false, draft = null, sig = '';
  const current = () => ({ avatar: 'fone', name: '', color: COLORS[0], skills: [], fav: '', ...(S.profile || {}) });
  const nameOf = p => p.name || (S.account && S.account.name) || 'Jogador';
  const games = () => (S.profiles || []).filter(p => p.exe);

  function view(p) {
    const g = games().find(x => x.id === p.fav);
    return `<div class="pfhead"><span class="pfring" style="--c:${esc(p.color)}">${avatar(p.avatar, 84)}</span>
      <div class="pfinfo"><h2>${esc(nameOf(p))}</h2><div class="pfchips">${p.skills.length ? p.skills.map(s => `<i style="--c:${esc(p.color)}">${esc(s)}</i>`).join('') : '<em>Escolha até 3 habilidades</em>'}</div>${g ? `<small>Jogo favorito: <b>${esc(g.name)}</b></small>` : ''}</div>
      <button class="ghost" id="pfEdit">Personalizar</button></div>`;
  }
  function form(p) {
    return `<h3>Seu perfil</h3>
      <div class="pflab">Foto</div><div class="pfavs">${Object.keys(AV).map(k => `<button class="pfav${p.avatar === k ? ' on' : ''}" data-av="${k}" style="--c:${esc(p.color)}" aria-label="${k}">${avatar(k, 52)}</button>`).join('')}</div>
      <div class="pflab">Nome</div><input class="inp" id="pfName" maxlength="24" placeholder="${esc(nameOf({ name: '' }))}" value="${esc(p.name)}">
      <div class="pflab">Cor</div><div class="pfcolors">${COLORS.map(c => `<button class="${p.color === c ? 'on' : ''}" data-color="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div>
      <div class="pflab">Habilidades (até 3)</div><div class="pfskills">${SKILLS.map(s => `<button class="${p.skills.includes(s) ? 'on' : ''}" data-skill="${s}">${s}</button>`).join('')}</div>
      <div class="pflab">Jogo favorito</div><select class="sel" id="pfFav"><option value="">Nenhum</option>${games().map(g => `<option value="${g.id}"${p.fav === g.id ? ' selected' : ''}>${esc(g.name)}</option>`).join('')}</select>
      <div class="pfbtns"><button class="ghost" id="pfCancel">Cancelar</button><button class="solid" id="pfSave">Salvar</button></div>`;
  }
  function render(force) {
    if (typeof S === 'undefined' || !S || !S.account) return;
    if (!box) { const page = document.querySelector('#p-stats'); if (!page) return; box = Object.assign(document.createElement('div'), { id: 'pfBox', className: 'card' }); page.insertBefore(box, document.querySelector('#stBox')); }
    if (editing && !force) return;                                              // não apaga o que você está escolhendo
    const logged = S.account.loggedIn, k = JSON.stringify([logged, current(), S.account.name, editing]);
    if (!force && k === sig) return; sig = k;
    box.innerHTML = !logged ? `<div class="pfhead"><span class="pfring">${avatar('fone', 84)}</span><div class="pfinfo"><h2>Monte seu perfil</h2><small>Entre com o Google para escolher foto, nome e habilidades.</small></div><button class="ghost" id="pfLogin">Entrar</button></div>`
      : editing ? form(draft) : view(current());
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('#pfBox button'); if (!b) return;
    if (b.id === 'pfLogin') return window.go('settings');
    if (b.id === 'pfEdit') { editing = true; draft = current(); draft.skills = [...draft.skills]; return render(true); }
    if (b.id === 'pfCancel') { editing = false; return render(true); }
    if (b.id === 'pfSave') { const r = await hub.profileSet(draft); if (r) S.profile = r; editing = false; window.toast('Perfil salvo'); return render(true); }
    if (b.dataset.av) draft.avatar = b.dataset.av;
    else if (b.dataset.color) draft.color = b.dataset.color;
    else if (b.dataset.skill) { const s = b.dataset.skill; if (draft.skills.includes(s)) draft.skills = draft.skills.filter(x => x !== s); else if (draft.skills.length < 3) draft.skills.push(s); else return window.toast('Você pode escolher até 3'); }
    render(true);
  });
  document.addEventListener('input', e => { if (draft && e.target.id === 'pfName') draft.name = e.target.value; if (draft && e.target.id === 'pfFav') draft.fav = e.target.value; });
  setInterval(() => render(), 700);

  // textos novos em inglês e espanhol (perfil e frases dos jogos novos)
  const T = {
    'Personalizar': ['Customize', 'Personalizar'], 'Escolha até 3 habilidades': ['Pick up to 3 skills', 'Elige hasta 3 habilidades'], 'Jogo favorito': ['Favorite game', 'Juego favorito'], 'Jogo favorito:': ['Favorite game:', 'Juego favorito:'],
    'Foto': ['Picture', 'Foto'], 'Nome': ['Name', 'Nombre'], 'Cor': ['Color', 'Color'], 'Habilidades (até 3)': ['Skills (up to 3)', 'Habilidades (hasta 3)'], 'Perfil salvo': ['Profile saved', 'Perfil guardado'], 'Monte seu perfil': ['Build your profile', 'Crea tu perfil'],
    'Entre com o Google para escolher foto, nome e habilidades.': ['Sign in with Google to choose a picture, name and skills.', 'Inicia sesión con Google para elegir foto, nombre y habilidades.'],
    'Terror': ['Horror', 'Terror'], 'Corrida': ['Racing', 'Carreras'], 'Torcida e narração': ['Crowd and commentary', 'Público y narración'], 'Motor e pista': ['Engine and track', 'Motor y pista'], 'Estrada e motor': ['Road and engine', 'Carretera y motor'],
    'Sussurros e passos': ['Whispers and footsteps', 'Susurros y pasos'], 'Terror em equipe': ['Team horror', 'Terror en equipo'], 'Sobrevivência': ['Survival', 'Supervivencia'], 'Zumbis e impacto': ['Zombies and impact', 'Zombis e impacto'], 'Vozes e suspense': ['Voices and suspense', 'Voces y suspenso'],
    'Passos e tiros': ['Footsteps and shots', 'Pasos y disparos'], 'Portais e tiros': ['Portals and shots', 'Portales y disparos'], 'Passos e equipe': ['Footsteps and team', 'Pasos y equipo'], 'Tiro rápido': ['Fast shooting', 'Disparo rápido'], 'Ação espacial': ['Space action', 'Acción espacial'],
    'Golpes e impacto': ['Hits and impact', 'Golpes e impacto'], 'Golpes rápidos': ['Fast hits', 'Golpes rápidos'], 'Aventura em família': ['Family adventure', 'Aventura en familia'], 'Heróis e impacto': ['Heroes and impact', 'Héroes e impacto'], 'Voz e trilha': ['Voice and score', 'Voz y música'],
    'Leve e divertido': ['Light and fun', 'Ligero y divertido'], 'Relaxante': ['Relaxing', 'Relajante'], 'Voz em primeiro lugar': ['Voice first', 'La voz primero'], 'Cozinha maluca': ['Crazy kitchen', 'Cocina loca'], 'Battle royale maluco': ['Wacky battle royale', 'Battle royale loco']
  };
  const d = window.I18N_DICT || {};
  ['en', 'es'].forEach((l, i) => { if (d[l]) Object.entries(T).forEach(([k, v]) => { if (d[l].D[k] === undefined) d[l].D[k] = v[i]; }); });
})();
