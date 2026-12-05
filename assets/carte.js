// Plan illustré du parcours : un clic (ou Entrée / Espace) sur un numéro ouvre une bulle avec le nom et la description.
// Les descriptions viennent de la liste des étapes de la page (texte visible, lisible sans le plan).
(function () {
  const wrap = document.querySelector('[data-carte]');
  if (!wrap) return;
  const bulle = wrap.querySelector('.carte-bulle');
  const liste = document.querySelector('[data-carte-liste]');
  const points = [...wrap.querySelectorAll('.pt[data-step]')];
  let ouvert = null;

  function fermer(rendreFocus) {
    if (!ouvert) return;
    const p = ouvert; ouvert = null;
    p.setAttribute('aria-expanded', 'false');
    bulle.hidden = true;
    liste && liste.querySelectorAll('li.actif').forEach((li) => li.classList.remove('actif'));
    if (rendreFocus) p.focus();
  }
  function placer(p) {
    const w = wrap.getBoundingClientRect();
    const c = p.querySelector('.pin').getBoundingClientRect();
    const cx = c.left + c.width / 2 - w.left; const cy = c.top + c.height / 2 - w.top;
    const bw = bulle.offsetWidth; const bh = bulle.offsetHeight;
    const gauche = Math.min(Math.max(cx, bw / 2 + 6), w.width - bw / 2 - 6);
    const dessous = cy < bh + 56;
    bulle.classList.toggle('sous', dessous);
    bulle.style.left = gauche + 'px'; bulle.style.top = cy + 'px';
    bulle.style.setProperty('--ax', Math.min(Math.max(cx - gauche + bw / 2, 22), bw - 22) + 'px');
  }
  function ouvrir(p) {
    if (ouvert === p) { fermer(false); return; }
    fermer(false);
    const n = p.dataset.step;
    const li = liste && liste.querySelector(`li[data-step="${n}"]`);
    const nom = li ? li.querySelector('strong').textContent : p.getAttribute('aria-label');
    const desc = li ? li.querySelector('span').textContent : '';
    bulle.replaceChildren();
    const num = document.createElement('p'); num.className = 'b-num'; num.textContent = 'Étape ' + n + ' sur ' + points.length;
    const t = document.createElement('strong'); t.textContent = nom;
    const d = document.createElement('span'); d.textContent = desc;
    const x = document.createElement('button'); x.type = 'button'; x.className = 'b-x'; x.setAttribute('aria-label', 'Fermer la description'); x.textContent = '×';
    x.addEventListener('click', () => fermer(true));
    bulle.append(num, t, d, x);
    bulle.hidden = false; bulle.style.visibility = 'hidden';
    ouvert = p; p.setAttribute('aria-expanded', 'true');
    placer(p); bulle.style.visibility = '';
    if (li) li.classList.add('actif');
  }
  points.forEach((p) => {
    p.addEventListener('click', (e) => { e.stopPropagation(); ouvrir(p); });
    p.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ouvrir(p); } });
  });
  document.addEventListener('click', (e) => { if (ouvert && !bulle.contains(e.target)) fermer(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fermer(true); });
  window.addEventListener('resize', () => { if (ouvert) placer(ouvert); });
})();
