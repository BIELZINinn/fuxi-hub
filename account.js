'use strict';
// Conta do Fuxi Hub: "Entrar com Google" pelo Supabase (PKCE, no navegador padrão) e sincronização automática do backup na tabela
// fuxi_backups. Sem bibliotecas. A URL e a chave "publishable" são públicas por natureza: quem protege os dados são as regras (RLS)
// do banco, que só deixam cada pessoa ler e gravar a própria linha. NUNCA colocar aqui a chave secreta.
const fs = require('fs'), path = require('path'), http = require('http'), crypto = require('crypto');

const URL_BASE = 'https://nyzxifgbobxbacqgdrvt.supabase.co';
const KEY = 'sb_publishable_-Az1uaOUYGL2c4gC8jgpcQ_6m_pXMMk';
const PORT = 53682;                                              // o retorno do login precisa estar liberado no painel: http://127.0.0.1:53682/**

let D = null, store = {}, access = null, accessExp = 0, refreshing = null, busy = false, logging = null, timer = null, poll = null, lastError = null, started = false;

const storeFile = () => path.join(D.app.getPath('userData'), 'account.json');
const loadStore = () => { try { store = JSON.parse(fs.readFileSync(storeFile(), 'utf8')) || {}; } catch { store = {}; } };
const saveStore = () => { try { fs.writeFileSync(storeFile(), JSON.stringify(store, null, 2)); } catch {} };
const enc = s => { try { if (D.safeStorage.isEncryptionAvailable()) return 'e:' + D.safeStorage.encryptString(s).toString('base64'); } catch {} return 'p:' + Buffer.from(s, 'utf8').toString('base64'); };
const dec = s => { try { if (typeof s !== 'string') return ''; const b = Buffer.from(s.slice(2), 'base64'); return s[0] === 'e' ? D.safeStorage.decryptString(b) : b.toString('utf8'); } catch { return ''; } };
const b64u = b => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

// ---- hash estável do conteúdo (ordem das chaves não importa) ----
const canon = v => Array.isArray(v) ? '[' + v.map(canon).join(',') + ']' : (v && typeof v === 'object') ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}' : JSON.stringify(v);
const hashOf = b => crypto.createHash('sha1').update(canon((b && b.settings) || {})).digest('hex');

const status = () => ({ email: store.refreshEnc ? (store.email || '') : '', name: store.refreshEnc ? (store.name || '') : '', loggedIn: !!store.refreshEnc, busy: busy || !!logging, last: store.last || null, error: lastError });
const changed = () => { try { D.onChange(); } catch {} };
const fail = m => { lastError = m; changed(); return { ok: false, error: m }; };

// ---- API do Supabase ----
async function call(url, opt) {
  let r;
  try { r = await fetch(URL_BASE + url, { signal: AbortSignal.timeout(20000), ...opt, headers: { apikey: KEY, 'Content-Type': 'application/json', ...(opt.headers || {}) } }); }
  catch { throw Object.assign(new Error('Sem conexão. Tento de novo mais tarde.'), { code: 'network' }); }
  const text = await r.text(); let j = null; try { j = text ? JSON.parse(text) : null; } catch {}
  if (!r.ok) throw Object.assign(new Error((j && (j.msg || j.message || j.error_description)) || ('HTTP ' + r.status)), { status: r.status, code: j && (j.error_code || j.code || j.error) });
  return j;
}
function keep(j) {                                               // o Supabase troca o refresh token a cada renovação: guardar sempre o novo
  access = j.access_token; accessExp = Date.now() + (j.expires_in || 3600) * 1000;
  store.refreshEnc = enc(j.refresh_token);
  const u = j.user || {}; store.userId = u.id || store.userId; store.email = u.email || store.email || ''; store.name = (u.user_metadata && u.user_metadata.full_name) || store.name || '';
  saveStore();
}
async function getToken() {
  if (access && Date.now() < accessExp - 60000) return access;
  if (refreshing) return refreshing;                             // duas renovações ao mesmo tempo invalidariam a sessão
  const rt = store.refreshEnc ? dec(store.refreshEnc) : '';
  if (!rt) throw Object.assign(new Error('Sem login'), { code: 'no_login' });
  refreshing = (async () => {
    try { keep(await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: rt }) })); return access; }
    catch (e) { if (e.status === 400 || e.status === 401 || e.status === 403) e.code = 'expired'; throw e; }
    finally { refreshing = null; }
  })();
  return refreshing;
}
async function db(method, query, body, prefer) {
  const t = await getToken();
  return call('/rest/v1/fuxi_backups' + query, { method, headers: { Authorization: 'Bearer ' + t, ...(prefer ? { Prefer: prefer } : {}) }, body: body ? JSON.stringify(body) : undefined });
}

// ---- login (navegador padrão + servidor local temporário) ----
const page = msg => '<meta charset="utf-8"><title>Fuxi Hub</title><body style="font-family:Segoe UI,sans-serif;background:#050507;color:#e8f1f8;text-align:center;padding-top:22vh"><h2>' + msg + '</h2>';
async function login() {
  if (logging) { logging(); }                                    // clicou de novo: cancela a tentativa anterior e abre outra
  lastError = null;
  let srv;
  try {
    const settings = await call('/auth/v1/settings', { method: 'GET' });
    if (!settings.external || !settings.external.google) return fail('O login com Google ainda não está ligado no servidor do Fuxi.');
    const verifier = b64u(crypto.randomBytes(48)), challenge = b64u(crypto.createHash('sha256').update(verifier).digest());
    const code = await new Promise((resolve, reject) => {
      const to = setTimeout(() => reject(new Error('Tempo esgotado. Tente entrar de novo.')), 180000); if (to.unref) to.unref();
      logging = () => { clearTimeout(to); try { srv.close(); } catch {} reject(Object.assign(new Error('cancelado'), { code: 'cancel' })); };
      srv = http.createServer((req, res) => {
        const u = new URL(req.url, 'http://127.0.0.1');
        if (u.pathname !== '/callback') { res.writeHead(404); res.end(); return; }
        const c = u.searchParams.get('code'), err = u.searchParams.get('error_description') || u.searchParams.get('error');
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', Connection: 'close' });
        res.end(page(c ? 'Pronto! Pode fechar esta aba e voltar ao Fuxi Hub.' : 'Não foi possível entrar. Volte ao Fuxi Hub e tente de novo.'));
        clearTimeout(to); if (c) resolve(c); else reject(new Error(err || 'Login cancelado'));
      });
      srv.on('error', () => reject(new Error('Não consegui abrir o retorno do login (porta ' + PORT + ' ocupada).')));
      srv.listen(PORT, '127.0.0.1', () => {
        const q = new URLSearchParams({ provider: 'google', redirect_to: 'http://127.0.0.1:' + PORT + '/callback', code_challenge: challenge, code_challenge_method: 's256' });
        D.shell.openExternal(URL_BASE + '/auth/v1/authorize?' + q); changed();
      });
    });
    const j = await call('/auth/v1/token?grant_type=pkce', { method: 'POST', body: JSON.stringify({ auth_code: code, code_verifier: verifier }) });
    store = {}; keep(j);
  } catch (e) { if (e.code === 'cancel') return { ok: false }; return fail(e.message || 'Falha no login'); }
  finally { logging = null; try { srv && srv.close(); } catch {} }
  changed(); startPolling();
  return sync();
}

async function logout() {
  try { const t = await getToken(); await call('/auth/v1/logout?scope=local', { method: 'POST', headers: { Authorization: 'Bearer ' + t } }); } catch {}
  store = {}; access = null; lastError = null; clearTimeout(timer); clearInterval(poll); poll = null; started = false; saveStore(); changed(); return { ok: true };
}

// ---- sincronização ----
const fmtDate = s => { try { return new Date(s).toLocaleString(D.lang() === 'en' ? 'en-US' : D.lang() === 'es' ? 'es-ES' : 'pt-BR'); } catch { return String(s || ''); } };
async function ask(remote, first) {
  const tm = D.tm, when = remote && remote.exportedAt ? fmtDate(remote.exportedAt) : '';
  const r = await D.dialog.showMessageBox(D.getWin(), {
    type: 'question', buttons: [tm('Usar o da nuvem'), tm('Usar o deste PC'), tm('Decidir depois')], defaultId: first ? 1 : 2, cancelId: 2, title: tm('Sua conta'),
    message: first ? tm('Encontrei um backup do Fuxi Hub na sua conta.') : tm('Este PC e a nuvem têm configurações diferentes.'),
    detail: (when ? tm('Backup na nuvem: ') + when + '\n\n' : '') + tm('“Usar o da nuvem” restaura o backup neste PC. “Usar o deste PC” substitui o da nuvem pelo que está aqui.')
  });
  return r.response === 0 ? 'cloud' : r.response === 1 ? 'local' : 'skip';
}
async function sync(opt) {
  opt = opt || {};
  if (!store.refreshEnc) return { ok: false, error: 'Sem login' };
  if (busy) return { ok: true, busy: true };
  busy = true; lastError = null; changed();
  const mark = (localH, remoteH) => { store.baseLocal = localH; store.baseRemote = remoteH; store.last = new Date().toISOString(); saveStore(); };
  try {
    const rows = await db('GET', '?select=data&limit=1'), rem = rows && rows[0] && rows[0].data;
    const push = async () => { const o = D.makeBackup(); await db('POST', '?on_conflict=user_id', { user_id: store.userId, data: o, updated_at: new Date().toISOString() }, 'resolution=merge-duplicates,return=minimal'); mark(hashOf(o), hashOf(o)); };
    const pull = () => { if (!D.applyBackup(rem)) throw new Error('O backup da nuvem não é válido'); mark(hashOf(D.makeBackup()), hashOf(rem)); };
    if (!rem) { await push(); return { ok: true, action: 'enviado' }; }
    const lh = hashOf(D.makeBackup()), rh = hashOf(rem);
    if (opt.forcePull) { pull(); return { ok: true, action: 'restaurado' }; }
    if (rh === lh) { mark(lh, rh); return { ok: true, action: 'igual' }; }
    const hasBase = !!(store.baseLocal && store.baseRemote), localChanged = !hasBase || lh !== store.baseLocal, remoteChanged = !hasBase || rh !== store.baseRemote;
    if (hasBase && localChanged && !remoteChanged) { await push(); return { ok: true, action: 'enviado' }; }
    if (hasBase && remoteChanged && !localChanged) { pull(); return { ok: true, action: 'restaurado' }; }
    const c = await ask(rem, !hasBase);                          // primeiro login, ou os dois lados mudaram
    if (c === 'cloud') { pull(); return { ok: true, action: 'restaurado' }; }
    if (c === 'local') { await push(); return { ok: true, action: 'enviado' }; }
    return { ok: true, action: 'adiado' };
  } catch (e) {
    if (e.code === 'expired') { for (const k of ['refreshEnc', 'email', 'name']) delete store[k]; access = null; saveStore(); lastError = 'Sua sessão expirou. Entre de novo.'; }
    else lastError = e.message || 'Falha ao sincronizar';
    return { ok: false, error: lastError };
  } finally { busy = false; changed(); }
}

function schedule() {                                           // chamado a cada saveSettings: envia ~45 s depois da última mudança
  if (!store.refreshEnc) return;
  clearTimeout(timer); timer = setTimeout(() => { sync().catch(() => {}); }, 45000); if (timer.unref) timer.unref();
}
function startPolling() { clearInterval(poll); poll = setInterval(() => sync().catch(() => {}), 15 * 60000); if (poll.unref) poll.unref(); started = true; }
function start() {                                              // ao abrir o app: confere a nuvem e passa a conferir a cada 15 min
  if (!store.refreshEnc || started) return;
  setTimeout(() => sync().catch(() => {}), 8000); startPolling();
}
function init(deps) { D = deps; loadStore(); }

module.exports = { init, start, schedule, status, login, logout, sync, hashOf };
