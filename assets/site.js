// Commun à toutes les pages : menu mobile, compteur du panier, coordonnées depuis la configuration.
(function () {
  const racine = document.documentElement.dataset.root || '';
  const CLE_PANIER = 'urubes.panier.v2';

  function compterPanier() {
    try {
      const l = JSON.parse(localStorage.getItem(CLE_PANIER) || '[]');
      return Array.isArray(l) ? l.reduce((s, x) => s + (x && x.qte > 0 ? x.qte : 0), 0) : 0;
    } catch (e) { return 0; }
  }
  function majPanier() {
    const n = compterPanier();
    document.querySelectorAll('[data-cart-count]').forEach((el) => { el.textContent = String(n); el.hidden = n === 0 && el.classList.contains('cart-badge'); });
    document.querySelectorAll('.cart-btn').forEach((a) => a.setAttribute('aria-label', n ? `Panier, ${n} article${n > 1 ? 's' : ''}` : 'Panier, vide'));
  }

  function menu() {
    const top = document.querySelector('.top');
    const btn = document.querySelector('.menu-toggle');
    if (!top || !btn) return;
    btn.addEventListener('click', () => {
      const open = !top.classList.contains('is-open');
      top.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && top.classList.contains('is-open')) { top.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); btn.focus(); }
    });
  }

  function lien(href, texte) { const a = document.createElement('a'); a.href = href; a.textContent = texte; return a; }
  function remplir(sel, noeud) { document.querySelectorAll(sel).forEach((el) => { el.replaceChildren(noeud.cloneNode(true)); el.hidden = false; }); }

  async function contacts() {
    if (!document.querySelector('[data-contact]')) return;
    let c;
    try { c = await fetch(racine + 'config/site.config.json', { cache: 'no-store' }).then((r) => r.json()); } catch (e) { return; }
    const k = c.contact || {};
    const tel = String(k.phoneDisplay || '').trim();
    const e164 = '+' + tel.replace(/\D/g, '');
    if (tel) remplir('[data-contact="phone"]', lien('tel:' + e164, tel));
    if (k.email) remplir('[data-contact="email"]', lien('mailto:' + k.email, k.email));
    if (k.address) remplir('[data-contact="address"]', document.createTextNode(k.address));
    if (k.hours) remplir('[data-contact="hours"]', document.createTextNode(k.hours));
    document.querySelectorAll('[data-contact="note"]').forEach((el) => { el.textContent = k.note || ''; el.hidden = !k.note; });
    document.querySelectorAll('[data-contact="map"]').forEach((el) => {
      if (k.mapUrl) { el.replaceChildren(lien(k.mapUrl, k.mapLabel || 'Plan d’accès')); el.hidden = false; } else el.hidden = true;
    });
    const wa = String((c.booking || {}).whatsappNumber || '').replace(/\D/g, '');
    document.querySelectorAll('a[data-contact="whatsapp"]').forEach((a) => {
      if (/^225\d{10}$/.test(wa)) { a.href = 'https://wa.me/' + wa + '?text=' + encodeURIComponent('Bonjour, j’ai une question pour le Domaine des Urubés.'); a.hidden = false; } else a.hidden = true;
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    menu(); majPanier(); contacts();
    document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });
  });
  window.addEventListener('panier:maj', majPanier);
  window.addEventListener('storage', (e) => { if (e.key === CLE_PANIER) majPanier(); });
})();
