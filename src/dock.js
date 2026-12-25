// Barra inferior: o ícone sob o mouse cresce e os vizinhos acompanham conforme a distância (como a dock do Nexus Control / macOS)
(() => {
  const rail = document.querySelector('nav.rail'); if (!rail) return;
  const items = [...rail.querySelectorAll('.nav')];
  items.forEach(b => b.appendChild(Object.assign(document.createElement('i'), { className: 'dot' })));
  const REACH = 120, GROW = 22;
  let raf = 0, x = 0;
  const reset = () => { cancelAnimationFrame(raf); raf = 0; items.forEach(b => { b.style.width = b.style.height = ''; }); };
  function apply() {
    raf = 0;
    const base = window.innerWidth <= 720 ? 38 : 42;
    const sizes = items.map(b => { const r = b.getBoundingClientRect(); return base + GROW * Math.max(0, 1 - Math.abs(x - r.left - r.width / 2) / REACH); });
    items.forEach((b, i) => { b.style.width = b.style.height = sizes[i].toFixed(1) + 'px'; });
  }
  rail.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;          // vale também sem aceleração por GPU (classe "sw"): é leve, só muda o tamanho de 9 botões enquanto o mouse está em cima
    x = e.clientX; if (!raf) raf = requestAnimationFrame(apply);
  });
  rail.addEventListener('pointerleave', reset);
})();
