// Fonctions communes de la boutique : données, panier (localStorage), prix, images, message de commande.
export const CLE_PANIER = 'urubes.panier.v2';
export const CLE_COMMANDES = 'urubes.commandes.v1';
export const CLE_BROUILLON_BOUTIQUE = 'urubes.admin.brouillon.boutique';
export const CLE_BROUILLON_CONFIG = 'urubes.admin.brouillon.config';

const params = new URLSearchParams(location.search);
export const enApercu = params.get('apercu') === '1';

function lireJSON(cle, defaut) {
  try { const v = JSON.parse(localStorage.getItem(cle) || 'null'); return v ?? defaut; } catch { return defaut; }
}

/** Charge le catalogue et la configuration (brouillon de l'admin si ?apercu=1). */
export async function chargerDonnees(prefixe = '') {
  const [b, c] = await Promise.all([
    fetch(prefixe + 'data/boutique.json', { cache: 'no-store' }).then((r) => r.json()),
    fetch(prefixe + 'config/site.config.json', { cache: 'no-store' }).then((r) => r.json()),
  ]);
  let boutique = b; let config = c;
  if (enApercu) {
    boutique = lireJSON(CLE_BROUILLON_BOUTIQUE, null) || b;
    config = lireJSON(CLE_BROUILLON_CONFIG, null) || c;
    afficherBandeauApercu();
  }
  return { boutique, config };
}

function afficherBandeauApercu() {
  if (document.querySelector('.apercu-banner')) return;
  const d = document.createElement('p');
  d.className = 'apercu-banner';
  d.setAttribute('role', 'status');
  d.textContent = 'Aperçu du brouillon de l’interface de gestion : ces modifications ne sont pas encore publiées.';
  document.body.prepend(d);
}

export const produitsVisibles = (boutique) => (boutique.produits || []).filter((p) => p.visible !== false);
export const trouverProduit = (boutique, id) => (boutique.produits || []).find((p) => p.id === id);
export const nomSousCategorie = (boutique, id) => {
  for (const c of boutique.categories || []) for (const s of c.sousCategories || []) if (s.id === id) return s.nom;
  return '';
};
export const nomCategorie = (boutique, id) => (boutique.categories || []).find((c) => c.id === id)?.nom || '';

// ---------- prix et disponibilité ----------
const nf = new Intl.NumberFormat('fr-FR');
export const aUnPrix = (o) => typeof o?.prix === 'number' && o.prix > 0;
export function formatPrix(montant, devise = 'FCFA') { return `${nf.format(montant).replace(/\u202f/g, '\u00a0')}\u00a0${devise}`; }
export function libellePrix(offre, boutique) { return aUnPrix(offre) ? formatPrix(offre.prix, boutique.devise) : (boutique.libellePrixVide || 'Prix sur demande'); }
export function prixMin(p) {
  const v = (p.offres || []).filter(aUnPrix).map((o) => o.prix);
  return v.length ? Math.min(...v) : null;
}
/** true = disponible, false = épuisé, null = à confirmer. L'offre l'emporte sur le produit. */
export function dispoOffre(p, o) {
  if (p.disponible === false) return false;
  if (o && (o.disponible === false || o.stock === 0)) return false;
  if (o && o.disponible === true) return true;
  if (p.disponible === true) return true;
  return null;
}
export function dispoProduit(p) {
  const etats = (p.offres || []).map((o) => dispoOffre(p, o));
  if (etats.includes(true)) return true;
  if (etats.length && etats.every((e) => e === false)) return false;
  return null;
}
export const libelleDispo = (d) => (d === true ? 'Disponible' : d === false ? 'Épuisé' : 'Disponibilité à confirmer');
export const classeDispo = (d) => (d === true ? 'ok' : d === false ? 'out' : 'tbc');
export function quantiteMax(p, o) {
  const m = p.quantiteMax || 50;
  return typeof o?.stock === 'number' && o.stock >= 0 ? Math.min(m, o.stock) : m;
}

// ---------- images ----------
export function htmlPhoto(p, { prefixe = '', sizes = '(min-width: 900px) 30vw, 100vw', eager = false, classe = '' } = {}) {
  const ph = p.photo;
  if (!ph) return `<div class="photo-vide ${classe}" aria-hidden="true"></div>`;
  const alt = escapeHtml(ph.alt || p.nom);
  const lazy = eager ? 'eager' : 'lazy';
  if (ph.src) return `<img class="${classe}" src="${escapeAttr(prefixe + ph.src)}" alt="${alt}" loading="${lazy}" decoding="async">`;
  const larg = ph.largeurs?.length ? ph.largeurs : [720];
  const srcset = (ext) => larg.map((w) => `${escapeAttr(prefixe + ph.base)}-${w}.${ext} ${w}w`).join(', ');
  const w = ph.w || 720; const h = ph.h || 480;
  const webp = (ph.formats || ['jpg']).includes('webp') ? `<source type="image/webp" srcset="${srcset('webp')}" sizes="${sizes}">` : '';
  return `<picture>${webp}<img class="${classe}" src="${escapeAttr(prefixe + ph.base)}-${larg[0]}.jpg" srcset="${srcset('jpg')}" sizes="${sizes}" alt="${alt}" width="${w}" height="${h}" loading="${lazy}" decoding="async"></picture>`;
}
export function htmlCredit(p) {
  const c = p.credit; if (!c) return '';
  const lic = c.licenceUrl ? `<a href="${escapeAttr(c.licenceUrl)}" rel="noopener">${escapeHtml(c.licence)}</a>` : escapeHtml(c.licence || '');
  const src = c.source ? ` · <a href="${escapeAttr(c.source)}" rel="noopener">source</a>` : '';
  return `Photo d’illustration : ${escapeHtml(c.auteur || '')}, ${lic}${src}`;
}

// ---------- panier ----------
export function lirePanier() {
  const v = lireJSON(CLE_PANIER, []);
  return Array.isArray(v) ? v.filter((l) => l && l.id && l.offre && l.qte > 0) : [];
}
export function ecrirePanier(lignes) {
  try { localStorage.setItem(CLE_PANIER, JSON.stringify(lignes)); } catch { /* stockage indisponible */ }
  window.dispatchEvent(new CustomEvent('panier:maj'));
}
export function ajouterAuPanier(id, offre, qte = 1, max = 99) {
  const lignes = lirePanier();
  const l = lignes.find((x) => x.id === id && x.offre === offre);
  if (l) l.qte = Math.min(max, l.qte + qte); else lignes.push({ id, offre, qte: Math.min(max, qte) });
  ecrirePanier(lignes);
}
export function changerQuantite(id, offre, qte) {
  let lignes = lirePanier();
  lignes = lignes.map((l) => (l.id === id && l.offre === offre ? { ...l, qte } : l)).filter((l) => l.qte > 0);
  ecrirePanier(lignes);
}
export const retirerDuPanier = (id, offre) => ecrirePanier(lirePanier().filter((l) => !(l.id === id && l.offre === offre)));
export const viderPanier = () => ecrirePanier([]);

/** Lignes du panier enrichies (produit, offre, prix). Ignore les produits disparus ou masqués. */
export function detaillerPanier(boutique) {
  return lirePanier().map((l) => {
    const p = trouverProduit(boutique, l.id);
    const o = p?.offres?.find((x) => x.id === l.offre);
    if (!p || !o || p.visible === false) return null;
    return { ...l, produit: p, offreObj: o, prixUnitaire: aUnPrix(o) ? o.prix : null, total: aUnPrix(o) ? o.prix * l.qte : null };
  }).filter(Boolean);
}
export function sousTotal(lignes) {
  if (!lignes.length || lignes.some((l) => l.prixUnitaire == null)) return null;
  return lignes.reduce((s, l) => s + l.total, 0);
}

// ---------- commande ----------
export function referenceCommande(d = new Date()) {
  const j = d.toISOString().slice(0, 10).replace(/-/g, '');
  const a = Array.from(crypto.getRandomValues(new Uint8Array(4)), (x) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x % 32]).join('');
  return `CMD-${j}-${a}`;
}
export function libelleLigne(l, boutique) {
  const o = l.offreObj;
  const offre = o.id === 'pied' ? 'au pied' : `${o.nom}${o.detail ? ` (${o.detail})` : ''}`;
  const prix = l.prixUnitaire == null ? (boutique.libellePrixVide || 'Prix sur demande') : `${formatPrix(l.total, boutique.devise)}`;
  return `- ${l.produit.nom} — ${offre} × ${l.qte} — ${prix}`;
}
export function messageCommande({ reference, lignes, client, boutique }) {
  const st = sousTotal(lignes);
  const out = [
    'Bonjour, je souhaite passer une commande au Domaine des Urubés.',
    `Référence : ${reference}`,
    '',
    'Articles :',
    ...lignes.map((l) => libelleLigne(l, boutique)),
  ];
  if (st != null) out.push(`Sous-total : ${formatPrix(st, boutique.devise)}`);
  out.push('', `Nom : ${client.nom}`, `Téléphone : ${client.tel}`);
  if (client.email) out.push(`E-mail : ${client.email}`);
  out.push(`Mode : ${client.mode === 'livraison' ? 'Livraison' : 'Retrait au domaine'}`, `Commune ou ville : ${client.commune}`);
  if (client.note) out.push(`Note : ${client.note}`);
  out.push('', boutique.mentionPaiement || 'Paiement à la livraison ou au retrait, confirmation par le domaine.');
  return out.join('\n');
}
export function lienWhatsApp(config, texte) {
  const n = String(config?.booking?.whatsappNumber || '').replace(/\D/g, '');
  return /^225\d{10}$/.test(n) ? `https://wa.me/${n}?text=${encodeURIComponent(texte)}` : null;
}
export function enregistrerCommandeLocale(cmd) {
  const liste = lireJSON(CLE_COMMANDES, []);
  const l = Array.isArray(liste) ? liste.filter((c) => c.reference !== cmd.reference) : [];
  l.push(cmd);
  try { localStorage.setItem(CLE_COMMANDES, JSON.stringify(l.slice(-200))); } catch { /* ignore */ }
}
/** Téléphone ivoirien : 10 chiffres commençant par 0, éventuellement précédé de +225. */
export function telephoneValide(v) {
  const s = String(v || '').replace(/[\s.\-()]/g, '');
  return /^(\+?225)?0\d{9}$/.test(s);
}

// ---------- utilitaires ----------
export function escapeHtml(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
export const escapeAttr = escapeHtml;
export function annoncer(texte) {
  let r = document.getElementById('annonce');
  if (!r) { r = document.createElement('p'); r.id = 'annonce'; r.className = 'sr-only'; r.setAttribute('role', 'status'); r.setAttribute('aria-live', 'polite'); document.body.append(r); }
  r.textContent = ''; setTimeout(() => { r.textContent = texte; }, 30);
}
export function toast(html) {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
  t.innerHTML = html; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 4000);
}

// ---------- carte produit (liste et produits similaires) ----------
export function carteProduit(p, boutique, prefixe = '') {
  const def = p.offres.find((o) => o.id === p.offreParDefaut) || p.offres[0];
  const d = dispoProduit(p);
  const pm = prixMin(p);
  const prix = pm == null ? escapeHtml(boutique.libellePrixVide) : `${p.offres.length > 1 ? 'À partir de ' : ''}${formatPrix(pm, boutique.devise)}`;
  const offres = p.categorie === 'plants' ? 'Vendu au pied' : p.offres.map((o) => o.nom).join(' · ');
  const lien = `${prefixe}produit.html?id=${encodeURIComponent(p.id)}${enApercu ? '&apercu=1' : ''}`;
  return `<li><article class="product-card">
    <a class="product-link" href="${lien}">
      ${htmlPhoto(p, { prefixe, sizes: '(min-width: 1100px) 230px, (min-width: 600px) 45vw, 100vw', classe: 'product-img' })}
      <span class="product-body">
        <span class="tag">${escapeHtml(nomSousCategorie(boutique, p.sousCategorie))}</span>
        <span class="product-name">${escapeHtml(p.nom)}</span>
        ${p.nomScientifique ? `<span class="latin">${escapeHtml(p.nomScientifique)}</span>` : ''}
        <span class="product-offers">${escapeHtml(offres)}</span>
      </span>
    </a>
    <div class="product-foot">
      <p class="price">${prix}</p>
      <p class="badge badge-${classeDispo(d)}">${libelleDispo(d)}</p>
      <button type="button" class="btn btn-palm btn-small" data-ajout="${escapeHtml(p.id)}" data-offre="${escapeHtml(def.id)}"${d === false ? ' disabled' : ''} aria-label="Ajouter au panier : ${escapeHtml(p.nom)}, ${escapeHtml(def.nom)}">${d === false ? 'Épuisé' : `Ajouter · ${escapeHtml(def.nom)}`}</button>
    </div>
  </article></li>`;
}
