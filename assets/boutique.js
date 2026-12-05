// Boutique du Domaine des Urubés : catalogue, panier (localStorage) et commande par WhatsApp.
// Les prix et stocks se règlent dans data/boutique.json ; le numéro WhatsApp dans config/site.config.json.
const PANIER = 'urubes.panier.v1';
const $ = (s, r = document) => r.querySelector(s);
function el(tag, attrs = {}, kids = []) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, '');
    else e.setAttribute(k, String(v));
  }
  for (const c of [].concat(kids)) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c)));
  return e;
}
let B = null, CFG = null, PLANTS = [], MANIFEST = {}, cart = [], ref = '';
const fmt = (n) => new Intl.NumberFormat('fr-FR').format(n) + ' ' + (B.devise || 'FCFA');
const prixOk = (p) => typeof p === 'number' && isFinite(p) && p > 0;
const vide = () => B.libellePrixVide || 'Prix sur demande';
function dispoLabel(d) { return d === true ? 'Disponible' : d === false ? 'Épuisé pour le moment' : 'Disponibilité à confirmer'; }

function picture(img, alt) {
  if (!img) return null;
  const sizes = '(min-width: 900px) 30vw, (min-width: 720px) 45vw, 100vw';
  if (img.base) {
    return el('picture', {}, [
      el('source', { type: 'image/webp', srcset: img.largeurs.map(([s, w]) => `${img.base}-${s}.webp ${w}w`).join(', '), sizes }),
      el('img', { src: `${img.base}-720.jpg`, srcset: img.largeurs.map(([s, w]) => `${img.base}-${s}.jpg ${w}w`).join(', '), sizes, alt, width: img.w, height: img.h, loading: 'lazy', decoding: 'async' }),
    ]);
  }
  const big = [...(img.jpeg || [])].sort((a, b) => b.w - a.w)[0];
  return el('picture', {}, [
    img.webp && img.webp.length ? el('source', { type: 'image/webp', srcset: img.webp.map((o) => `${o.src} ${o.w}w`).join(', '), sizes }) : null,
    el('img', { src: big ? big.src : img.src, srcset: (img.jpeg || []).map((o) => `${o.src} ${o.w}w`).join(', '), sizes, alt, width: img.width || 1200, height: img.height || 800, loading: 'lazy', decoding: 'async' }),
  ]);
}
function placeholder(nom) {
  return el('div', { class: 'shop-ph', role: 'img', 'aria-label': `Photo à venir pour ${nom}` }, [el('span', { class: 'shop-ph-letter', text: nom.charAt(0) }), el('span', { text: 'Photo à venir' })]);
}

// ---------- panier ----------
function load() { try { cart = JSON.parse(localStorage.getItem(PANIER) || '[]').filter((l) => l && l.key && l.qty > 0); } catch { cart = []; } }
function save() { try { localStorage.setItem(PANIER, JSON.stringify(cart)); } catch {} ref = ''; renderCart(); }
function findItem(line) {
  if (line.type === 'oiseau') {
    const o = B.oiseaux.find((x) => x.id === line.id && x.visible !== false); if (!o) return null;
    const off = (o.offres || []).find((f) => f.id === line.offre); if (!off) return null;
    return { nom: o.nom, detail: `${off.nom} (${off.detail})`, prix: off.prix, stock: off.stock, dispo: off.disponible ?? o.disponible };
  }
  const p = PLANTS.find((x) => x.id === line.id); if (!p) return null;
  return { nom: p.name, detail: `au pied`, prix: p.shop.prix, stock: p.shop.stock, dispo: p.shop.disponible, unite: B.plants.unite || 'pied' };
}
function maxQty(it) { return Number.isInteger(it?.stock) && it.stock >= 0 ? it.stock : (B.plants.quantiteMaxParDefaut || 50); }
function add(line, qty) {
  const it = findItem(line); if (!it || it.dispo === false) return;
  const cur = cart.find((l) => l.key === line.key);
  const max = maxQty(it);
  if (cur) cur.qty = Math.min(max, cur.qty + qty); else cart.push({ ...line, qty: Math.min(max, qty) });
  save();
  announce(`${it.nom} ajouté au panier.`);
}
function announce(t) { const s = $('#shop-status'); if (s) { s.textContent = t; } const c = $('#cart-count-float'); if (c) c.classList.add('bump'); setTimeout(() => c && c.classList.remove('bump'), 400); }
function setQty(key, q) { const l = cart.find((x) => x.key === key); if (!l) return; const it = findItem(l); l.qty = Math.max(0, Math.min(maxQty(it), q)); cart = cart.filter((x) => x.qty > 0); save(); }
function count() { return cart.reduce((s, l) => s + l.qty, 0); }
function lines() { return cart.map((l) => ({ l, it: findItem(l) })).filter((x) => x.it); }
function total() { const ls = lines(); if (!ls.length || !ls.every((x) => prixOk(x.it.prix))) return null; return ls.reduce((s, x) => s + x.it.prix * x.l.qty, 0); }

// ---------- cartes ----------
function birdCard(o) {
  const offres = (o.offres || []);
  const def = offres.find((f) => f.id === o.offreParDefaut) || offres[0];
  let choix = def ? def.id : null;
  const priceEl = el('p', { class: 'shop-price' });
  const dispoEl = el('p', { class: 'shop-dispo' });
  const btn = el('button', { type: 'button', class: 'pill shop-add' }, 'Ajouter au panier');
  function refresh() {
    const f = offres.find((x) => x.id === choix);
    priceEl.textContent = f && prixOk(f.prix) ? fmt(f.prix) : vide();
    const d = f?.disponible ?? o.disponible;
    dispoEl.textContent = dispoLabel(d); dispoEl.dataset.dispo = String(d);
    btn.disabled = d === false;
  }
  const fs = el('fieldset', { class: 'shop-offers' }, [el('legend', { text: 'Choisir une offre' })]);
  for (const f of offres) {
    const id = `offre-${o.id}-${f.id}`;
    const input = el('input', { type: 'radio', name: `offre-${o.id}`, id, value: f.id, checked: f.id === choix, onchange: () => { choix = f.id; refresh(); } });
    fs.append(el('label', { class: 'shop-offer' + (f.id === 'couple' ? ' is-reco' : ''), for: id }, [
      input,
      el('span', { class: 'shop-offer-text' }, [el('strong', { text: f.nom }), el('span', { text: f.detail })]),
      f.id === 'couple' ? el('span', { class: 'shop-reco', text: 'Conseillé' }) : null,
    ]));
  }
  btn.addEventListener('click', () => add({ key: `oiseau:${o.id}:${choix}`, type: 'oiseau', id: o.id, offre: choix }, 1));
  refresh();
  const alt = `${o.nom} : photo d’illustration de la race, pas un oiseau du domaine`;
  return el('article', { class: 'plant shop-card', id: `oiseau-${o.id}`, 'data-groupe': o.groupe }, [
    picture(o.image, alt) || placeholder(o.nom),
    el('div', { class: 'pad' }, [
      el('p', { class: 'tag', text: o.groupe === 'poules' ? 'Poule d’ornement' : 'Oiseau d’ornement' }),
      el('h3', { text: o.nom }),
      el('p', { class: 'latin', text: o.nomScientifique }),
      o.identification ? el('p', {}, el('span', { class: 'chip-confirm', text: o.identification.charAt(0).toUpperCase() + o.identification.slice(1) })) : null,
      !o.image ? el('p', {}, el('span', { class: 'chip-confirm', text: 'Photo à venir' })) : null,
      el('p', { text: o.description }),
      fs, priceEl, dispoEl, btn,
      o.credit ? el('p', { class: 'hint photo-credit' }, ['Photo d’illustration : ' + o.credit + ', ', el('a', { href: o.creditUrl, target: '_blank', rel: 'noopener noreferrer', text: 'Wikimedia Commons' })]) : null,
    ]),
  ]);
}
const CATS = { 'agrumes': 'Agrumes', 'fruitiers-sauvages': 'Fruitiers sauvages', 'autres-fruitiers': 'Autres fruitiers' };
function short(t, n = 150) { t = String(t || ''); if (t.length <= n) return t; const c = t.slice(0, n); return c.slice(0, c.lastIndexOf(' ')) + '…'; }
function plantCard(p) {
  let q = 1;
  const val = el('span', { class: 'stepper-value', 'aria-live': 'polite', text: '1' });
  const max = () => maxQty(p.shop);
  const upd = () => { val.textContent = String(q); };
  const btn = el('button', { type: 'button', class: 'pill shop-add', disabled: p.shop.disponible === false, onclick: () => add({ key: `plant:${p.id}`, type: 'plant', id: p.id }, q) }, 'Ajouter au panier');
  return el('article', { class: 'plant shop-card', id: `plant-${p.id}` }, [
    picture(p.image, (p.image && p.image.alt) || `Photo de ${p.name}`) || placeholder(p.name),
    el('div', { class: 'pad' }, [
      el('p', { class: 'tag', text: CATS[p.category] || 'Fruitier' }),
      el('h3', { text: p.name }),
      p.scientific ? el('p', { class: 'latin', text: p.scientific }) : null,
      el('p', { text: short(p.description) }),
      el('p', { class: 'shop-unit', text: 'Vendu au pied' }),
      el('div', { class: 'stepper shop-qty' }, [
        el('span', { text: 'Quantité (pieds)' }),
        el('div', { class: 'stepper-controls' }, [
          el('button', { type: 'button', 'aria-label': `Retirer un pied de ${p.name}`, text: '–', onclick: () => { q = Math.max(1, q - 1); upd(); } }),
          val,
          el('button', { type: 'button', 'aria-label': `Ajouter un pied de ${p.name}`, text: '+', onclick: () => { q = Math.min(max(), q + 1); upd(); } }),
        ]),
      ]),
      el('p', { class: 'shop-price', text: prixOk(p.shop.prix) ? `${fmt(p.shop.prix)} le pied` : vide() }),
      el('p', { class: 'shop-dispo', 'data-dispo': String(p.shop.disponible), text: dispoLabel(p.shop.disponible) }),
      btn,
    ]),
  ]);
}

// ---------- panier / commande ----------
function renderCart() {
  const n = count();
  document.querySelectorAll('[data-cart-count]').forEach((e) => { e.textContent = String(n); });
  const root = $('#cart-lines'); if (!root) return;
  root.replaceChildren();
  const ls = lines();
  if (!ls.length) { root.append(el('p', { class: 'hint', text: 'Votre panier est vide. Choisissez un couple d’oiseaux ou des plants au pied.' })); }
  for (const { l, it } of ls) {
    root.append(el('div', { class: 'cart-line', 'data-key': l.key }, [
      el('div', { class: 'cart-line-text' }, [el('strong', { text: it.nom }), el('span', { class: 'hint', text: it.detail }), el('span', { class: 'cart-line-price', text: prixOk(it.prix) ? fmt(it.prix * l.qty) : vide() })]),
      el('div', { class: 'stepper-controls' }, [
        el('button', { type: 'button', class: 'cart-minus', 'aria-label': `Retirer un ${it.nom}`, text: '–', onclick: () => setQty(l.key, l.qty - 1) }),
        el('span', { class: 'stepper-value', text: String(l.qty) }),
        el('button', { type: 'button', class: 'cart-plus', 'aria-label': `Ajouter un ${it.nom}`, text: '+', onclick: () => setQty(l.key, l.qty + 1) }),
        el('button', { type: 'button', class: 'cart-remove', 'aria-label': `Supprimer ${it.nom} du panier`, text: 'Retirer', onclick: () => setQty(l.key, 0) }),
      ]),
    ]));
  }
  const t = total();
  const tot = $('#cart-total');
  tot.replaceChildren();
  if (t != null) tot.append(el('strong', { text: `Total : ${fmt(t)}` }));
  else if (ls.length) tot.append(el('span', { class: 'hint', text: 'Les prix sont communiqués sur demande : le domaine vous répond avec le montant.' }));
  $('#order-form').hidden = !ls.length;
  $('#order-result').replaceChildren();
}
function newRef() {
  const d = new Date(); const p = (x) => String(x).padStart(2, '0');
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let r = '';
  const rnd = new Uint32Array(4); (crypto || window.msCrypto).getRandomValues(rnd); for (const v of rnd) r += a[v % a.length];
  return `CMD-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${r}`;
}
function phoneOk(v) { const d = String(v || '').replace(/\D/g, ''); return d.length >= 8 && d.length <= 15; }
function message(f) {
  const ls = lines(); const t = total();
  const L = ['Bonjour, je souhaite passer une commande au Domaine des Urubés.', `Référence : ${ref}`, '', 'Articles :'];
  for (const { l, it } of ls) L.push(`- ${it.nom} — ${it.detail} × ${l.qty} — ${prixOk(it.prix) ? fmt(it.prix * l.qty) : vide()}`);
  if (t != null) L.push(`Total : ${fmt(t)}`);
  L.push('', `Nom : ${f.nom}`, `Téléphone : ${f.tel}`, `Commune ou ville : ${f.ville}`, `Mode : ${f.mode === 'livraison' ? 'Livraison' : 'Retrait au domaine'}`, `Note : ${f.note || '—'}`);
  return L.join('\n');
}
function waNumber() { const d = String(CFG?.booking?.whatsappNumber || '').replace(/\D/g, ''); return /^225\d{10}$/.test(d) ? d : null; }
function readForm(showErrors) {
  const f = { nom: $('#o-nom').value.trim(), tel: $('#o-tel').value.trim(), ville: $('#o-ville').value.trim(), mode: ($('input[name="o-mode"]:checked') || {}).value || '', note: $('#o-note').value.trim() };
  const err = [];
  if (!f.nom) err.push(['o-nom', 'Indiquez votre nom.']);
  if (!phoneOk(f.tel)) err.push(['o-tel', 'Indiquez un numéro de téléphone valide.']);
  if (!f.ville) err.push(['o-ville', 'Indiquez votre commune ou votre ville.']);
  if (!f.mode) err.push(['o-mode-retrait', 'Choisissez le retrait au domaine ou la livraison.']);
  document.querySelectorAll('#order-form .error').forEach((e) => e.remove());
  document.querySelectorAll('#order-form [aria-invalid]').forEach((e) => e.removeAttribute('aria-invalid'));
  if (showErrors) for (const [id, t] of err) { const i = document.getElementById(id); i.setAttribute('aria-invalid', 'true'); i.closest('.field, fieldset').append(el('p', { class: 'error', text: t })); }
  if (err.length && showErrors) document.getElementById(err[0][0]).focus();
  return err.length ? null : f;
}
function submitOrder(e) {
  e.preventDefault();
  const f = readForm(true); if (!f || !lines().length) return;
  if (!ref) ref = newRef();
  const msg = message(f); const n = waNumber();
  const out = $('#order-result'); out.replaceChildren();
  out.append(
    el('p', { class: 'note', text: 'Votre commande n’est pas encore envoyée automatiquement : confirmez-la avec le bouton WhatsApp, ou copiez le message pour l’envoyer vous-même.' }),
    el('p', { class: 'reference', text: ref }),
    el('div', { class: 'order-actions' }, [
      n ? el('a', { class: 'pill btn-palm', id: 'order-whatsapp', href: `https://wa.me/${n}?text=${encodeURIComponent(msg)}`, target: '_blank', rel: 'noopener noreferrer', text: 'Commander sur WhatsApp' })
        : el('button', { type: 'button', class: 'pill', disabled: true, text: 'Commander sur WhatsApp' }),
      el('button', { type: 'button', class: 'pill pill-ghost', id: 'order-copy', text: 'Copier la commande', onclick: async (ev) => {
        try { await navigator.clipboard.writeText(msg); ev.target.textContent = 'Commande copiée'; }
        catch { const ta = el('textarea', { class: 'order-text', readonly: true }); ta.value = msg; out.append(ta); ta.select(); }
      } }),
    ]),
    el('pre', { class: 'order-preview', text: msg }),
  );
  out.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function init() {
  const root = $('#shop-root');
  try {
    const [b, c, p, m] = await Promise.all([
      fetch('data/boutique.json', { cache: 'no-store' }).then((r) => r.json()),
      fetch('config/site.config.json', { cache: 'no-store' }).then((r) => r.json()).catch(() => ({})),
      fetch('data/plants.json', { cache: 'no-store' }).then((r) => r.json()),
      fetch('images/manifest.json', { cache: 'no-store' }).then((r) => r.json()).catch(() => ({})),
    ]);
    B = b; CFG = c; MANIFEST = m;
    const prix = new Map((B.plants.items || []).map((i) => [i.id, i]));
    PLANTS = (Array.isArray(p) ? p : []).map((x) => ({ ...x, image: (m.plants || {})[x.id] || null, shop: prix.get(x.id) || { prix: null, disponible: null, visible: true, stock: null } })).filter((x) => x.shop.visible !== false);
  } catch {
    root.replaceChildren(el('p', { class: 'note', role: 'alert', text: 'La boutique n’a pas pu être chargée. Réessayez dans un instant.' }));
    return;
  }
  const vis = B.oiseaux.filter((o) => o.visible !== false && (o.offres || []).length);
  const g1 = vis.filter((o) => o.groupe !== 'poules'), g2 = vis.filter((o) => o.groupe === 'poules');
  $('#grid-oiseaux').replaceChildren(...g1.map(birdCard));
  $('#grid-poules').replaceChildren(...g2.map(birdCard));
  $('#grid-plants').replaceChildren(...PLANTS.map(plantCard));
  $('#count-oiseaux').textContent = `${vis.length} races et espèces`;
  $('#count-plants').textContent = `${PLANTS.length} plants`;
  load(); renderCart();
  $('#order-form').addEventListener('submit', submitOrder);
  $('#cart-clear').addEventListener('click', () => { cart = []; save(); });
  if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
}
init();
