// Configurações: títulos dos grupos recolhem/expandem ao clicar (lembra o estado)
(() => {
  const KEY = 'fuxi.fold'; let st = {}; try { st = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch {}
  const id = h => { const sec = h.closest('.cfgsec'); return (sec ? sec.dataset.s : '') + ':' + h.textContent.trim().slice(0, 30); };
  function mark() {
    document.querySelectorAll('#p-settings .cfgbody .card > h3').forEach(h => {
      if (h.dataset.fold) return; h.dataset.fold = '1';
      const card = h.parentElement, k = id(h); if (st[k]) card.classList.add('fold');
      h.addEventListener('click', () => { card.classList.toggle('fold'); st[k] = card.classList.contains('fold') ? 1 : 0; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} });
    });
  }
  const t = document.querySelector('#p-settings'); if (!t) return;
  new MutationObserver(mark).observe(t, { childList: true, subtree: true }); mark();
})();