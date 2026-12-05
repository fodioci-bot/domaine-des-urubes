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
  let dernierNombre = null;
  function rebond(el) {
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
    el.addEventListener('animationend', () => el.classList.remove('bump'), { once: true });
  }
  function majPanier() {
    const n = compterPanier();
    const monte = dernierNombre !== null && n > dernierNombre; dernierNombre = n;
    if (monte) document.querySelectorAll('.cart-btn, [data-cart-count]').forEach(rebond);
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

  let configPromise = null;
  function configuration() {
    if (!configPromise) configPromise = fetch(racine + 'config/site.config.json', { cache: 'no-store' }).then((r) => r.json()).catch(() => null);
    return configPromise;
  }
  window.urubesConfig = configuration;

  function lien(href, texte) { const a = document.createElement('a'); a.href = href; a.textContent = texte; return a; }
  function remplir(sel, noeud) { document.querySelectorAll(sel).forEach((el) => { el.replaceChildren(noeud.cloneNode(true)); el.hidden = false; }); }

  async function contacts() {
    if (!document.querySelector('[data-contact]')) return;
    const c = await configuration();
    if (!c) return;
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
      if (/^225\d{10}$/.test(wa)) { a.href = 'https://wa.me/' + wa + '?text=' + encodeURIComponent('Bonjour, j’ai une question pour le Domaine des Ouroubés.'); a.hidden = false; } else a.hidden = true;
    });
  }

  const MESSAGE_WHATSAPP = 'Bonjour, je souhaite des informations sur le Domaine des Ouroubés';
  async function boutonWhatsApp() {
    if (document.body.classList.contains('admin') || document.querySelector('.wa-float')) return;
    const c = await configuration();
    const numero = String(((c || {}).booking || {}).whatsappNumber || '').replace(/\D/g, '');
    if (!/^225\d{10}$/.test(numero)) return;
    const a = document.createElement('a');
    a.className = 'wa-float';
    a.href = 'https://wa.me/' + numero + '?text=' + encodeURIComponent(MESSAGE_WHATSAPP);
    a.target = '_blank'; a.rel = 'noopener';
    a.setAttribute('aria-label', 'Écrire au domaine sur WhatsApp (nouvelle fenêtre)');
    a.innerHTML = '<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" focusable="false"><path fill="#fff" d="M16 3.2A12.7 12.7 0 0 0 5.1 22.4L3.4 28.8l6.6-1.7A12.7 12.7 0 1 0 16 3.2zm0 2.3a10.4 10.4 0 1 1-5.3 19.4l-.4-.2-3.9 1 1-3.8-.3-.4A10.4 10.4 0 0 1 16 5.5zm-4.1 5.3c-.3 0-.7.1-1 .5-.4.4-1.3 1.3-1.3 3.1s1.3 3.6 1.5 3.9c.2.2 2.6 4.1 6.5 5.6 3.2 1.2 3.9 1 4.6.9.7-.1 2.3-.9 2.6-1.8.3-.9.3-1.6.2-1.8-.1-.2-.3-.3-.7-.5l-2.3-1.1c-.3-.1-.5-.2-.8.2l-1 1.2c-.2.2-.4.3-.7.1-.4-.2-1.4-.5-2.7-1.6a10 10 0 0 1-1.9-2.4c-.2-.3 0-.5.2-.7l.5-.6.3-.5c.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.5z"/></svg>';
    document.body.append(a);
  }

  document.addEventListener('DOMContentLoaded', () => {
    menu(); majPanier(); contacts(); boutonWhatsApp();
    document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });
  });
  window.addEventListener('panier:maj', majPanier);
  window.addEventListener('storage', (e) => { if (e.key === CLE_PANIER) majPanier(); });
})();
