// Boutique : liste des produits avec recherche, filtres (dans l'URL), tri et compteur de résultats.
import {
  chargerDonnees, produitsVisibles, nomSousCategorie, nomCategorie, prixMin, aUnPrix, formatPrix,
  dispoProduit, carteProduit, enPromotion, aDesPrixExemple, mentionExemple, ajouterAuPanier, quantiteMax, escapeHtml, toast, annoncer, enApercu,
} from './shop-core.js';

const $ = (s) => document.querySelector(s);
let B; let tous = [];
const etat = { q: '', cat: '', sous: [], offre: [], dispo: '', promo: false, pmin: '', pmax: '', tri: 'nom' };

function lireURL() {
  const p = new URLSearchParams(location.search);
  etat.q = p.get('q') || '';
  etat.cat = ['oiseaux', 'plants'].includes(p.get('cat')) ? p.get('cat') : '';
  etat.sous = (p.get('sous') || '').split(',').filter(Boolean);
  etat.offre = (p.get('offre') || '').split(',').filter(Boolean);
  etat.dispo = ['disponible', 'a-confirmer'].includes(p.get('dispo')) ? p.get('dispo') : '';
  etat.promo = p.get('promo') === '1';
  etat.pmin = p.get('pmin') || ''; etat.pmax = p.get('pmax') || '';
  etat.tri = ['nom', 'nom-desc', 'prix', 'prix-desc'].includes(p.get('tri')) ? p.get('tri') : 'nom';
}
function ecrireURL() {
  const p = new URLSearchParams();
  if (enApercu) p.set('apercu', '1');
  if (etat.q) p.set('q', etat.q);
  if (etat.cat) p.set('cat', etat.cat);
  if (etat.sous.length) p.set('sous', etat.sous.join(','));
  if (etat.offre.length) p.set('offre', etat.offre.join(','));
  if (etat.dispo) p.set('dispo', etat.dispo);
  if (etat.promo) p.set('promo', '1');
  if (etat.pmin) p.set('pmin', etat.pmin);
  if (etat.pmax) p.set('pmax', etat.pmax);
  if (etat.tri !== 'nom') p.set('tri', etat.tri);
  const qs = p.toString();
  history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
}

const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function correspond(p, sauf = '') {
  if (etat.q) {
    const t = norm([p.nom, p.nomScientifique, p.nomLocal, p.description, nomSousCategorie(B, p.sousCategorie)].join(' '));
    if (!norm(etat.q).split(/\s+/).filter(Boolean).every((m) => t.includes(m))) return false;
  }
  if (sauf !== 'cat' && etat.cat && p.categorie !== etat.cat) return false;
  if (sauf !== 'sous' && etat.sous.length && !etat.sous.includes(p.sousCategorie)) return false;
  if (sauf !== 'offre' && etat.offre.length && !p.offres.some((o) => etat.offre.includes(o.id))) return false;
  if (sauf !== 'dispo' && etat.dispo) {
    const d = dispoProduit(p);
    if (etat.dispo === 'disponible' && d !== true) return false;
    if (etat.dispo === 'a-confirmer' && d !== null) return false;
  }
  if (sauf !== 'promo' && etat.promo && !enPromotion(p)) return false;
  if (sauf !== 'prix' && (etat.pmin || etat.pmax)) {
    const pm = prixMin(p);
    if (pm == null) return false;
    if (etat.pmin && pm < Number(etat.pmin)) return false;
    if (etat.pmax && pm > Number(etat.pmax)) return false;
  }
  return true;
}
function trier(liste) {
  const col = new Intl.Collator('fr', { sensitivity: 'base' });
  const prix = (p) => prixMin(p);
  return liste.sort((a, b) => {
    if (etat.tri.startsWith('prix')) {
      const pa = prix(a); const pb = prix(b);
      if (pa == null && pb != null) return 1;
      if (pb == null && pa != null) return -1;
      if (pa != null && pb != null && pa !== pb) return etat.tri === 'prix' ? pa - pb : pb - pa;
    }
    return etat.tri === 'nom-desc' ? col.compare(b.nom, a.nom) : col.compare(a.nom, b.nom);
  });
}

function option(type, name, value, label, checked, n) {
  const id = `f-${name}-${value || 'tous'}`;
  return `<label class="fopt" for="${id}"><input type="${type}" id="${id}" name="${name}" value="${escapeHtml(value)}"${checked ? ' checked' : ''}><span>${escapeHtml(label)}</span>${n != null ? `<span class="fopt-n">${n}</span>` : ''}</label>`;
}
function rendreFiltres() {
  const nb = (f) => tous.filter((p) => correspond(p, f));
  // catégories
  const baseCat = nb('cat');
  $('#f-cat').innerHTML = option('radio', 'cat', '', 'Tout', !etat.cat, baseCat.length)
    + B.categories.map((c) => option('radio', 'cat', c.id, c.nom, etat.cat === c.id, baseCat.filter((p) => p.categorie === c.id).length)).join('');
  // sous-catégories (selon la catégorie)
  const baseSous = nb('sous');
  const cats = B.categories.filter((c) => !etat.cat || c.id === etat.cat);
  $('#f-sous').innerHTML = cats.map((c) => `${cats.length > 1 ? `<p class="fsub">${escapeHtml(c.nom)}</p>` : ''}${c.sousCategories.map((s) => {
    const n = baseSous.filter((p) => p.sousCategorie === s.id).length;
    return n || etat.sous.includes(s.id) ? option('checkbox', 'sous', s.id, s.nom, etat.sous.includes(s.id), n) : '';
  }).join('')}`).join('');
  // offres
  const baseOffre = nb('offre');
  $('#f-offre').innerHTML = B.typesOffres.map((t) => {
    const n = baseOffre.filter((p) => p.offres.some((o) => o.id === t.id)).length;
    return n || etat.offre.includes(t.id) ? option('checkbox', 'offre', t.id, t.nom, etat.offre.includes(t.id), n) : '';
  }).join('');
  // disponibilité
  const baseD = nb('dispo');
  $('#f-dispo').innerHTML = option('radio', 'dispo', '', 'Toutes', !etat.dispo, baseD.length)
    + option('radio', 'dispo', 'disponible', 'Disponible', etat.dispo === 'disponible', baseD.filter((p) => dispoProduit(p) === true).length)
    + option('radio', 'dispo', 'a-confirmer', 'À confirmer', etat.dispo === 'a-confirmer', baseD.filter((p) => dispoProduit(p) === null).length);
  // promotions
  const basePromo = nb('promo');
  $('#f-promo').innerHTML = option('checkbox', 'promo', '1', 'En promotion', etat.promo, basePromo.filter(enPromotion).length);
  // prix : seulement si au moins un prix est renseigné
  const avecPrix = tous.some((p) => p.offres.some(aUnPrix));
  $('#f-prix').innerHTML = avecPrix
    ? `<div class="price-range"><label for="f-pmin">Min</label><input id="f-pmin" name="pmin" type="number" inputmode="numeric" min="0" step="500" value="${escapeHtml(etat.pmin)}"><label for="f-pmax">Max</label><input id="f-pmax" name="pmax" type="number" inputmode="numeric" min="0" step="500" value="${escapeHtml(etat.pmax)}"></div>`
    : `<p class="hint">Les prix ne sont pas encore renseignés&nbsp;: « ${escapeHtml(B.libellePrixVide)} » pour tous les produits. Ce filtre apparaîtra dès qu’un prix sera saisi.</p>`;
  $('#f-q').value = etat.q;
  $('#f-tri').value = etat.tri;
  const o = $('#f-tri').querySelectorAll('option[value^="prix"]');
  o.forEach((x) => { x.disabled = !avecPrix; });
}

function puces() {
  const l = [];
  if (etat.q) l.push(['q', '', `« ${etat.q} »`]);
  if (etat.cat) l.push(['cat', '', nomCategorie(B, etat.cat)]);
  etat.sous.forEach((s) => l.push(['sous', s, nomSousCategorie(B, s)]));
  etat.offre.forEach((s) => l.push(['offre', s, B.typesOffres.find((t) => t.id === s)?.nom || s]));
  if (etat.dispo) l.push(['dispo', '', etat.dispo === 'disponible' ? 'Disponible' : 'À confirmer']);
  if (etat.promo) l.push(['promo', '', 'En promotion']);
  if (etat.pmin) l.push(['pmin', '', `≥ ${formatPrix(Number(etat.pmin), B.devise)}`]);
  if (etat.pmax) l.push(['pmax', '', `≤ ${formatPrix(Number(etat.pmax), B.devise)}`]);
  $('#filtres-actifs').innerHTML = l.map(([k, v, t]) => `<button type="button" class="chip chip-x" data-k="${k}" data-v="${escapeHtml(v)}" aria-label="Retirer le filtre ${escapeHtml(t)}">${escapeHtml(t)} <span aria-hidden="true">×</span></button>`).join('')
    + (l.length > 1 ? '<button type="button" class="linkish" data-k="*">Tout effacer</button>' : '');
  const n = l.filter(([k]) => k !== 'q').length;
  const badge = document.querySelector('[data-filtres-actifs]');
  badge.textContent = String(n); badge.hidden = !n;
}

function rendre() {
  const liste = trier(tous.filter((p) => correspond(p)));
  $('#grille').innerHTML = liste.map((p) => carteProduit(p, B)).join('');
  $('#vide').hidden = liste.length > 0;
  $('#resultats').textContent = `${liste.length} produit${liste.length > 1 ? 's' : ''}${liste.length !== tous.length ? ` sur ${tous.length}` : ''}`;
  rendreFiltres(); puces(); ecrireURL();
}

function brancher() {
  const form = $('#filtres-corps');
  form.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'cat') { etat.cat = t.value; etat.sous = etat.sous.filter((s) => !etat.cat || B.categories.find((c) => c.id === etat.cat).sousCategories.some((x) => x.id === s)); }
    if (t.name === 'sous' || t.name === 'offre') etat[t.name] = [...form.querySelectorAll(`input[name=${t.name}]:checked`)].map((x) => x.value);
    if (t.name === 'dispo') etat.dispo = t.value;
    if (t.name === 'promo') etat.promo = t.checked;
    if (t.name === 'pmin' || t.name === 'pmax') etat[t.name] = t.value.replace(/\D/g, '');
    rendre();
  });
  let tempo;
  $('#f-q').addEventListener('input', (e) => { clearTimeout(tempo); tempo = setTimeout(() => { etat.q = e.target.value.trim(); rendre(); }, 200); });
  $('#f-tri').addEventListener('change', (e) => { etat.tri = e.target.value; rendre(); });
  const reset = () => { Object.assign(etat, { q: '', cat: '', sous: [], offre: [], dispo: '', promo: false, pmin: '', pmax: '', tri: 'nom' }); rendre(); annoncer('Filtres effacés'); };
  $('#f-reset').addEventListener('click', reset);
  $('#vide-reset').addEventListener('click', reset);
  $('#filtres-actifs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    const { k, v } = b.dataset;
    if (k === '*') return reset();
    if (Array.isArray(etat[k])) etat[k] = etat[k].filter((x) => x !== v); else etat[k] = k === 'promo' ? false : '';
    if (k === 'cat') etat.sous = [];
    rendre();
  });
  const tg = document.querySelector('.filters-toggle');
  tg.addEventListener('click', () => {
    const o = tg.getAttribute('aria-expanded') !== 'true';
    tg.setAttribute('aria-expanded', String(o));
    document.getElementById('filtres').classList.toggle('is-open', o);
  });
  $('#grille').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ajout]'); if (!b) return;
    const p = tous.find((x) => x.id === b.dataset.ajout);
    const o = p.offres.find((x) => x.id === b.dataset.offre);
    ajouterAuPanier(p.id, o.id, 1, quantiteMax(p, o));
    toast(`<strong>${escapeHtml(p.nom)}</strong> (${escapeHtml(o.nom)}) ajouté au panier. <a href="panier.html">Voir le panier</a>`);
  });
  window.addEventListener('popstate', () => { lireURL(); rendre(); });
}

(async () => {
  try {
    ({ boutique: B } = await chargerDonnees());
  } catch (e) {
    $('#resultats').textContent = 'Le catalogue n’a pas pu être chargé. Réessayez dans un instant.';
    return;
  }
  tous = produitsVisibles(B);
  { const n = document.getElementById('note-exemple'); if (n && aDesPrixExemple(B)) { n.textContent = mentionExemple(B); n.hidden = false; } }
  lireURL(); brancher(); rendre();
})();
