// Interface de gestion (maquette) : produits, coordonnées, visites, aperçu, téléchargement et publication GitHub.
// Aucun mot de passe ni jeton dans le code : le jeton GitHub est collé par l'utilisateur et gardé en sessionStorage.
import {
  CLE_BROUILLON_BOUTIQUE, CLE_BROUILLON_CONFIG, CLE_BROUILLON_FAQ, CLE_COMMANDES, carteProduit, libellePrix, dispoProduit, libelleDispo,
  classeDispo, htmlPhoto, infoPrix, promoActive, nomSousCategorie, nomCategorie, escapeHtml, manquesIdentification, PARTIES_ARBRE,
} from '../assets/shop-core.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const CLE_JETON = 'urubes.admin.jeton';
const CLE_RESAS = 'urubes.bookings.v1';
let B; let C; let F; let enCours = null; // produit édité (copie)

// ---------- chargement et brouillon ----------
const lire = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
async function charger(forcer = false) {
  const [b, c, f] = await Promise.all([
    fetch('../data/boutique.json', { cache: 'no-store' }).then((r) => r.json()),
    fetch('../config/site.config.json', { cache: 'no-store' }).then((r) => r.json()),
    fetch('../data/faq.json', { cache: 'no-store' }).then((r) => r.json()),
  ]);
  const db = forcer ? null : lire(CLE_BROUILLON_BOUTIQUE); const dc = forcer ? null : lire(CLE_BROUILLON_CONFIG);
  const df = forcer ? null : lire(CLE_BROUILLON_FAQ);
  B = db || b; C = dc || c; F = df || f;
  etat(db || dc || df ? 'Brouillon local en cours (non publié).' : 'Version publiée chargée.');
}
function etat(t) { $('#etat-brouillon').textContent = t; }
function sauverB() { localStorage.setItem(CLE_BROUILLON_BOUTIQUE, JSON.stringify(B)); etat(`Brouillon enregistré sur cet appareil à ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} (non publié).`); }
function sauverF() { localStorage.setItem(CLE_BROUILLON_FAQ, JSON.stringify(F)); etat(`Brouillon enregistré sur cet appareil à ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} (non publié).`); }
function sauverC() { localStorage.setItem(CLE_BROUILLON_CONFIG, JSON.stringify(C)); etat(`Brouillon enregistré sur cet appareil à ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} (non publié).`); }

// ---------- onglets ----------
function onglets() {
  const tabs = $$('[role=tab]');
  const ouvrir = (t) => {
    tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; $(`#${x.getAttribute('aria-controls')}`).hidden = !on; });
    if (t.id === 't-apercu') majApercu();
    if (t.id === 't-demo') rendreDemo();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => ouvrir(t));
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
      const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); ouvrir(n);
    });
  });
}

// ---------- produits : liste ----------
function rendreTable() {
  const q = $('#a-q').value.trim().toLowerCase(); const cat = $('#a-cat').value; const vis = $('#a-vis').value;
  const liste = B.produits.filter((p) => (!q || `${p.nom} ${p.id} ${p.nomScientifique || ''}`.toLowerCase().includes(q))
    && (!cat || p.categorie === cat) && (vis === '' || String(p.visible !== false ? 1 : 0) === vis));
  const nv = B.produits.filter((p) => p.visible !== false).length;
  $('#a-compte').textContent = `${liste.length} produit(s) affiché(s) · ${nv} visible(s) dans la boutique · ${B.produits.length - nv} masqué(s)`;
  $('#a-table tbody').innerHTML = liste.map((p) => `<tr data-id="${escapeHtml(p.id)}" class="${p.visible === false ? 'is-hidden' : ''}">
    <td class="thumb">${htmlPhoto(p, { prefixe: '../', sizes: '64px' })}</td>
    <td><strong>${escapeHtml(p.nom)}</strong><br><span class="hint">${escapeHtml(p.id)}</span>${p.prixExemple ? ' <span class="badge-exemple">Prix d’exemple</span>' : ''}${p.promo?.active ? ` <span class="badge-promo">Promo${promoActive(p.promo) ? '' : ' (hors dates)'}</span>` : ''}${p.visible === false && p.motifMasquage ? `<br><span class="motif">Masqué : ${escapeHtml(p.motifMasquage)}</span>` : ''}</td>
    <td>${escapeHtml(nomCategorie(B, p.categorie))}<br><span class="hint">${escapeHtml(nomSousCategorie(B, p.sousCategorie))}</span></td>
    <td>${p.offres.map((o) => `${escapeHtml(o.nom)} : <span class="price-cell" data-offre="${escapeHtml(o.id)}">${escapeHtml(libellePrix(o, B))}</span>${infoPrix(p, o).promo ? ` <span class="badge-promo">−${infoPrix(p, o).pct}\u00a0% → ${escapeHtml(String(infoPrix(p, o).final))}</span>` : ''}`).join('<br>')}</td>
    <td><span class="badge badge-${classeDispo(dispoProduit(p))}">${libelleDispo(dispoProduit(p))}</span></td>
    <td><label class="switch"><input type="checkbox" data-visible${p.visible !== false ? ' checked' : ''} aria-label="Visible : ${escapeHtml(p.nom)}"><span></span></label></td>
    <td><button type="button" class="btn btn-ghost btn-small" data-modifier aria-label="Modifier ${escapeHtml(p.nom)}">Modifier</button></td>
  </tr>`).join('');
}
function complet(p) {
  const m = [];
  if (!p.photo) m.push('photo');
  if (!p.credit || !p.credit.auteur || !p.credit.licence || !p.credit.source) m.push('crédit photo complet (auteur, licence, source)');
  if (!p.description) m.push('description');
  if (!p.nom) m.push('nom');
  // Un plant peut être visible sans fiche (décision de Franck, 11/12/2026). Mais une fiche commencée doit être complète.
  if (p.categorie === 'plants' && p.identification && manquesIdentification(p.identification).length) m.push(`fiche d’identification de l’arbre complète (${manquesIdentification(p.identification).join(', ')})`);
  return m;
}

// ---------- produits : édition ----------
const slug = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function remplirSous(cat, val) {
  const c = B.categories.find((x) => x.id === cat) || B.categories[0];
  $('#e-sous').innerHTML = c.sousCategories.map((s) => `<option value="${s.id}"${s.id === val ? ' selected' : ''}>${escapeHtml(s.nom)}</option>`).join('');
}
function champsPromo(promo, titre) {
  const pr = promo || {}; const type = pr.type === 'prix' ? 'prix' : 'pourcentage';
  const valeur = type === 'prix' ? (pr.prixPromo ?? '') : (pr.pourcentage ?? '');
  return `<details class="promo-box"${pr.active ? ' open' : ''}><summary>${escapeHtml(titre)}${pr.active ? ' <span class="badge-promo">active</span>' : ''}</summary>
    <div class="promo-grid">
      <label class="check"><input type="checkbox" data-pr="active"${pr.active ? ' checked' : ''}> Promotion active</label>
      <div class="field"><label>Type</label><select data-pr="type"><option value="pourcentage"${type === 'pourcentage' ? ' selected' : ''}>Réduction en %</option><option value="prix"${type === 'prix' ? ' selected' : ''}>Prix promo fixe (FCFA)</option></select></div>
      <div class="field"><label>Valeur (% ou FCFA)</label><input data-pr="valeur" type="number" min="1" step="1" inputmode="numeric" value="${escapeHtml(String(valeur))}"></div>
      <div class="field"><label>Libellé du badge</label><input data-pr="label" value="${escapeHtml(pr.label || 'Promo')}" maxlength="20"></div>
      <div class="field"><label>Début (facultatif)</label><input data-pr="dateDebut" type="date" value="${escapeHtml(pr.dateDebut || '')}"></div>
      <div class="field"><label>Fin (facultatif)</label><input data-pr="dateFin" type="date" value="${escapeHtml(pr.dateFin || '')}"></div>
    </div>
    <p class="hint">Hors des dates, la promotion disparaît automatiquement de la boutique, du panier et du message WhatsApp.</p></details>`;
}
function lirePromo(box) {
  if (!box) return undefined;
  const g = (k) => $(`[data-pr=${k}]`, box);
  const v = num(g('valeur').value); const type = g('type').value;
  if (!v && !g('active').checked) return undefined;
  const o = { active: g('active').checked, type, label: g('label').value.trim() || 'Promo', dateDebut: g('dateDebut').value || '', dateFin: g('dateFin').value || '' };
  if (type === 'prix') o.prixPromo = v; else o.pourcentage = v;
  return o;
}
function ligneOffre(o) {
  const d = o.disponible === true ? 'true' : o.disponible === false ? 'false' : '';
  return `<div class="offer-row">
    <div class="field"><label>Type</label><select data-o="id">${B.typesOffres.map((t) => `<option value="${t.id}"${t.id === o.id ? ' selected' : ''}>${escapeHtml(t.nom)}</option>`).join('')}</select></div>
    <div class="field"><label>Détail</label><input data-o="detail" value="${escapeHtml(o.detail || '')}"></div>
    <div class="field"><label>Prix (FCFA)</label><input data-o="prix" type="number" min="0" step="500" inputmode="numeric" value="${o.prix ?? ''}" placeholder="Sur demande"></div>
    <div class="field"><label>Stock</label><input data-o="stock" type="number" min="0" step="1" inputmode="numeric" value="${o.stock ?? ''}" placeholder="—"></div>
    <div class="field"><label>Disponibilité</label><select data-o="disponible"><option value=""${d === '' ? ' selected' : ''}>À confirmer</option><option value="true"${d === 'true' ? ' selected' : ''}>Disponible</option><option value="false"${d === 'false' ? ' selected' : ''}>Épuisé</option></select></div>
    <button type="button" class="linkish" data-o-retirer aria-label="Retirer cette offre">Retirer</button>
    <div class="promo-wrap">${champsPromo(o.promo, 'Promotion sur cette offre')}</div>
  </div>`;
}
function majDefaut(val) {
  const ids = $$('#e-offres [data-o=id]').map((s) => s.value);
  $('#e-def').innerHTML = ids.map((id) => `<option value="${id}"${id === val ? ' selected' : ''}>${escapeHtml(B.typesOffres.find((t) => t.id === id)?.nom || id)}</option>`).join('');
}
function ouvrirEdition(p, nouveau = false) {
  enCours = { original: nouveau ? null : p.id };
  const f = $('#f-prod');
  $('#e-titre').textContent = nouveau ? 'Ajouter un produit' : `Modifier : ${p.nom}`;
  f.nom.value = p.nom || ''; f.id.value = p.id || ''; f.nomScientifique.value = p.nomScientifique || '';
  $('#e-cat').innerHTML = B.categories.map((c) => `<option value="${c.id}"${c.id === p.categorie ? ' selected' : ''}>${escapeHtml(c.nom)}</option>`).join('');
  remplirSous(p.categorie, p.sousCategorie);
  f.quantiteMax.value = p.quantiteMax || '';
  f.description.value = p.description || '';
  f.photoBase.value = p.photo?.base || ''; f.photoSrc.value = p.photo?.src || '';
  f.largeurs.value = (p.photo?.largeurs || []).join(', '); f.webp.checked = (p.photo?.formats || []).includes('webp');
  f.alt.value = p.photo?.alt || '';
  f.auteur.value = p.credit?.auteur || ''; f.licence.value = p.credit?.licence || ''; f.licenceUrl.value = p.credit?.licenceUrl || ''; f.source.value = p.credit?.source || '';
  $('#e-offres').innerHTML = (p.offres || []).map(ligneOffre).join('');
  majDefaut(p.offreParDefaut);
  f.prixExemple.checked = p.prixExemple === true;
  $('#e-promo').innerHTML = champsPromo(p.promo, 'Promotion sur tout le produit (toutes les offres)');
  f.disponible.value = p.disponible === true ? 'true' : p.disponible === false ? 'false' : '';
  f.visible.checked = p.visible !== false; f.motifMasquage.value = p.motifMasquage || '';
  const idf = p.identification || {};
  f.idfSci.value = idf.nomScientifique || ''; f.idfSyn.value = idf.synonymes || ''; f.idfFam.value = idf.famille || ''; f.idfNom.value = idf.nomCourant || '';
  f.idfAutres.value = idf.autresNoms || ''; f.idfAire.value = idf.aireOrigine || '';
  for (const [k] of PARTIES_ARBRE) f[`u_${k}`].value = idf.utilites?.[k] || '';
  $('#e-idf').hidden = p.categorie !== 'plants';
  $('#e-photos').innerHTML = [...new Set(B.produits.map((x) => x.photo?.base).filter(Boolean))].map((b) => `<option value="${escapeHtml(b)}">`).join('');
  $('#e-erreurs').hidden = true;
  f.id.readOnly = !nouveau;
  apercuCarte();
  $('#edit').showModal();
  f.nom.focus();
}
const num = (v) => (v === '' || v == null ? null : Math.max(0, Math.round(Number(v))));
const tri = (v) => (v === 'true' ? true : v === 'false' ? false : null);
function lireFormulaire() {
  const f = $('#f-prod');
  const largeurs = f.largeurs.value.split(/[ ,;]+/).map(Number).filter((n) => n > 0);
  const base = f.photoBase.value.trim().replace(/-(\d+)\.(jpe?g|webp)$/i, '');
  const src = f.photoSrc.value.trim();
  const ancien = enCours.original ? B.produits.find((x) => x.id === enCours.original) : null;
  const photo = src ? { src, alt: f.alt.value.trim() } : base ? { base, largeurs: largeurs.length ? largeurs : [720], w: ancien?.photo?.w || 720, h: ancien?.photo?.h || 480, formats: f.webp.checked ? ['webp', 'jpg'] : ['jpg'], alt: f.alt.value.trim() } : null;
  const credit = [f.auteur, f.licence, f.licenceUrl, f.source].some((x) => x.value.trim()) ? { auteur: f.auteur.value.trim(), licence: f.licence.value.trim(), licenceUrl: f.licenceUrl.value.trim(), source: f.source.value.trim() } : null;
  const offres = $$('#e-offres .offer-row').map((r) => {
    const id = $('[data-o=id]', r).value;
    return { id, nom: B.typesOffres.find((t) => t.id === id)?.nom || id, detail: $('[data-o=detail]', r).value.trim(), prix: num($('[data-o=prix]', r).value), disponible: tri($('[data-o=disponible]', r).value), stock: num($('[data-o=stock]', r).value), ...(lirePromo($('.promo-box', r)) ? { promo: lirePromo($('.promo-box', r)) } : {}) };
  });
  const promoProduit = lirePromo($('#e-promo .promo-box'));
  const p = {
    ...(ancien || {}), id: f.id.value.trim(), categorie: f.categorie.value, sousCategorie: f.sousCategorie.value, nom: f.nom.value.trim(),
    nomScientifique: f.nomScientifique.value.trim(), description: f.description.value.trim(), photo, credit, offres,
    offreParDefaut: f.offreParDefaut.value || offres[0]?.id || '', quantiteMax: num(f.quantiteMax.value) || (f.categorie.value === 'plants' ? 50 : 10),
    prixExemple: f.prixExemple.checked, promo: promoProduit, disponible: tri(f.disponible.value), visible: f.visible.checked, motifMasquage: f.visible.checked ? '' : f.motifMasquage.value.trim(),
  };
  const utilites = {};
  for (const [k] of PARTIES_ARBRE) { const v = f[`u_${k}`].value.trim(); if (v) utilites[k] = v; }
  const idf = { nomScientifique: f.idfSci.value.trim(), synonymes: f.idfSyn.value.trim(), famille: f.idfFam.value.trim(), nomCourant: f.idfNom.value.trim(), autresNoms: f.idfAutres.value.trim(), aireOrigine: f.idfAire.value.trim(), utilites };
  const idfVide = !idf.nomScientifique && !idf.synonymes && !idf.famille && !idf.nomCourant && !idf.autresNoms && !idf.aireOrigine && !Object.keys(utilites).length;
  if (p.categorie === 'plants' && !idfVide) p.identification = idf; else delete p.identification;
  return p;
}
function valider(p) {
  const e = [];
  if (!p.nom) e.push('Le nom est obligatoire.');
  if (!/^[a-z0-9-]+$/.test(p.id)) e.push('L’identifiant doit contenir seulement des minuscules, des chiffres et des tirets.');
  if (p.id !== enCours.original && B.produits.some((x) => x.id === p.id)) e.push('Cet identifiant est déjà utilisé.');
  if (!p.offres.length) e.push('Ajoutez au moins une offre.');
  if (new Set(p.offres.map((o) => o.id)).size !== p.offres.length) e.push('Chaque type d’offre ne peut apparaître qu’une fois.');
  const verifPromo = (pr, prix, nom) => {
    if (!pr) return;
    if (pr.type === 'prix' ? !(pr.prixPromo > 0) : !(pr.pourcentage >= 1 && pr.pourcentage <= 95)) e.push(`${nom} : indiquez un pourcentage entre 1 et 95, ou un prix promo.`);
    if (pr.type === 'prix' && prix != null && pr.prixPromo >= prix) e.push(`${nom} : le prix promo doit être inférieur au prix normal.`);
    if (pr.dateDebut && pr.dateFin && pr.dateFin < pr.dateDebut) e.push(`${nom} : la date de fin précède la date de début.`);
  };
  verifPromo(p.promo, null, 'Promotion du produit');
  p.offres.forEach((o) => verifPromo(o.promo, o.prix, `Promotion de l’offre « ${o.nom} »`));
  if (p.visible) { const m = complet(p); if (m.length) e.push(`Pour être visible, il manque : ${m.join(', ')}. Décochez « Visible » et indiquez un motif, ou complétez la fiche.`); }
  if (!p.visible && !p.motifMasquage) e.push('Indiquez le motif du masquage.');
  return e;
}
function apercuCarte() {
  try { const p = lireFormulaire(); $('#e-apercu').innerHTML = carteProduit({ ...p, offres: p.offres.length ? p.offres : [{ id: 'sujet', nom: '—', prix: null }] }, B, '../'); } catch { /* formulaire incomplet */ }
}
function brancherEdition() {
  const f = $('#f-prod');
  f.addEventListener('input', () => apercuCarte());
  f.addEventListener('change', (e) => {
    if (e.target.id === 'e-cat') { remplirSous(e.target.value); $('#e-idf').hidden = e.target.value !== 'plants'; }
    if (e.target.matches('[data-o=id]')) majDefaut($('#e-def').value);
    if (e.target.id === 'e-nom' && !f.id.readOnly && !f.id.value) f.id.value = slug(e.target.value);
    apercuCarte();
  });
  $('#e-offre-plus').addEventListener('click', () => {
    const cat = $('#e-cat').value;
    $('#e-offres').insertAdjacentHTML('beforeend', ligneOffre(cat === 'plants' ? { id: 'pied', detail: '1 plant' } : { id: 'sujet', detail: '1 oiseau' }));
    majDefaut($('#e-def').value); apercuCarte();
  });
  $('#e-offres').addEventListener('click', (e) => { if (e.target.closest('[data-o-retirer]')) { e.target.closest('.offer-row').remove(); majDefaut($('#e-def').value); apercuCarte(); } });
  $$('[data-fermer]').forEach((b) => b.addEventListener('click', () => $('#edit').close()));
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const p = lireFormulaire(); const err = valider(p);
    if (err.length) { const box = $('#e-erreurs'); box.innerHTML = `<p><strong>À corriger :</strong></p><ul>${err.map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ul>`; box.hidden = false; box.focus(); return; }
    const i = B.produits.findIndex((x) => x.id === enCours.original);
    if (i >= 0) B.produits[i] = p; else B.produits.push(p);
    sauverB(); $('#edit').close(); rendreTable();
  });
}

// ---------- coordonnées ----------
function rendreContact() {
  const f = $('#f-contact'); const k = C.contact || {};
  ['phoneDisplay', 'email', 'note', 'address', 'mapUrl', 'hours'].forEach((n) => { f[n].value = k[n] || ''; });
  f.whatsappNumber.value = C.booking?.whatsappNumber || '';
  if (f.dataset.branche) return; f.dataset.branche = '1';
  f.addEventListener('input', (e) => {
    const n = e.target.name; if (!n) return;
    if (n === 'whatsappNumber') {
      const v = e.target.value.replace(/\D/g, ''); const ok = /^225\d{10}$/.test(v);
      $('#k-wa-err').textContent = ok ? '' : 'Format attendu : 225 suivi des 10 chiffres (ex. 2250545975475).'; $('#k-wa-err').hidden = ok;
      if (ok) { C.booking.whatsappNumber = v; sauverC(); }
      return;
    }
    C.contact = C.contact || {}; C.contact[n] = e.target.value.trim(); sauverC();
    $('#k-status').textContent = 'Modification enregistrée dans le brouillon.';
  });
}

// ---------- visites et options ----------
function rendreVisites() {
  const v = C.booking.visits || []; const o = C.booking.options || [];
  $('#v-liste').innerHTML = v.map((x, i) => `<div class="row-card" data-i="${i}">
    <div class="grid3">
      <div class="field"><label>Nom</label><input data-v="name" value="${escapeHtml(x.name)}"></div>
      <div class="field"><label>Identifiant</label><input data-v="id" value="${escapeHtml(x.id)}" pattern="[a-z0-9-]+"></div>
      <div class="field"><label>Public</label><input data-v="audience" value="${escapeHtml(x.audience || '')}"></div>
      <div class="field"><label>Durée (minutes)</label><input data-v="durationMinutes" type="number" min="15" step="15" value="${x.durationMinutes || ''}"></div>
      <div class="field"><label>Prix affiché</label><input data-v="priceLabel" value="${escapeHtml(x.priceLabel || '')}" placeholder="Sur devis"></div>
    </div>
    <div class="field"><label>Résumé</label><textarea data-v="summary" rows="2">${escapeHtml(x.summary || '')}</textarea></div>
    <button type="button" class="linkish" data-v-retirer>Retirer ce type de visite</button></div>`).join('');
  $('#o-liste').innerHTML = o.map((x, i) => `<div class="row-card" data-i="${i}"><div class="grid3">
      <div class="field"><label>Libellé</label><input data-op="label" value="${escapeHtml(x.label)}"></div>
      <div class="field"><label>Identifiant</label><input data-op="id" value="${escapeHtml(x.id)}"></div>
      <div class="field"><label>Précision</label><input data-op="hint" value="${escapeHtml(x.hint || '')}"></div>
    </div><button type="button" class="linkish" data-op-retirer>Retirer cette option</button></div>`).join('');
}
function brancherVisites() {
  const p = $('#p-visites');
  p.addEventListener('input', (e) => {
    const card = e.target.closest('.row-card'); if (!card) return; const i = Number(card.dataset.i);
    if (e.target.dataset.v) { const k = e.target.dataset.v; C.booking.visits[i][k] = k === 'durationMinutes' ? Number(e.target.value) || 0 : e.target.value; }
    if (e.target.dataset.op) C.booking.options[i][e.target.dataset.op] = e.target.value;
    sauverC(); $('#v-status').textContent = 'Modification enregistrée dans le brouillon.';
  });
  p.addEventListener('click', (e) => {
    const card = e.target.closest('.row-card');
    if (e.target.closest('[data-v-retirer]')) { C.booking.visits.splice(Number(card.dataset.i), 1); sauverC(); rendreVisites(); }
    if (e.target.closest('[data-op-retirer]')) { C.booking.options.splice(Number(card.dataset.i), 1); sauverC(); rendreVisites(); }
  });
  $('#v-ajouter').addEventListener('click', () => { C.booking.visits.push({ id: `visite-${C.booking.visits.length + 1}`, name: 'Nouvelle visite', audience: '', durationMinutes: 120, priceFcfa: null, priceLabel: 'Sur devis', summary: '' }); sauverC(); rendreVisites(); });
  $('#o-ajouter').addEventListener('click', () => { C.booking.options = C.booking.options || []; C.booking.options.push({ id: `option-${C.booking.options.length + 1}`, label: 'Nouvelle option', hint: '' }); sauverC(); rendreVisites(); });
}

// ---------- FAQ ----------
function rendreFaq() {
  const q = F.questions;
  $('#faq-liste').innerHTML = q.map((x, i) => `<div class="row-card" data-i="${i}">
    <div class="field"><label>Question ${i + 1}</label><input data-f="question" value="${escapeHtml(x.question)}"></div>
    <div class="field"><label>Réponse</label><textarea data-f="reponse" rows="3">${escapeHtml(x.reponse)}</textarea></div>
    <p class="fun-more"><label class="check"><input type="checkbox" data-f="visible" ${x.visible !== false ? 'checked' : ''}> Affichée sur la page Contact</label>
    <button type="button" class="linkish" data-f-haut ${i === 0 ? 'disabled' : ''}>Monter</button>
    <button type="button" class="linkish" data-f-bas ${i === q.length - 1 ? 'disabled' : ''}>Descendre</button>
    <button type="button" class="linkish" data-f-retirer>Retirer</button></p></div>`).join('');
}
function brancherFaq() {
  const l = $('#faq-liste');
  l.addEventListener('input', (e) => {
    const c = e.target.closest('[data-f]'); if (!c) return;
    const x = F.questions[Number(c.closest('.row-card').dataset.i)];
    x[c.dataset.f] = c.type === 'checkbox' ? c.checked : c.value; sauverF();
  });
  l.addEventListener('click', (e) => {
    const card = e.target.closest('.row-card'); if (!card) return; const i = Number(card.dataset.i); const q = F.questions;
    if (e.target.closest('[data-f-retirer]')) { if (!confirm('Retirer cette question ?')) return; q.splice(i, 1); }
    else if (e.target.closest('[data-f-haut]') && i > 0) [q[i - 1], q[i]] = [q[i], q[i - 1]];
    else if (e.target.closest('[data-f-bas]') && i < q.length - 1) [q[i + 1], q[i]] = [q[i], q[i + 1]];
    else return;
    sauverF(); rendreFaq();
  });
  $('#faq-ajouter').addEventListener('click', () => { F.questions.push({ id: `question-${Date.now().toString(36)}`, question: 'Nouvelle question ?', reponse: 'À préciser, contactez-nous sur {whatsapp}.', visible: true }); sauverF(); rendreFaq(); });
}

// ---------- aperçu ----------
function majApercu() {
  sauverB(); sauverC(); sauverF();
  const page = $('#ap-page').value; $('#ap-prod-champ').hidden = page !== 'produit';
  const url = page === 'produit' ? `produit.html?id=${encodeURIComponent($('#ap-prod').value)}&apercu=1` : page;
  $('#ap-frame').src = `../${url}`; $('#ap-ouvrir').href = `../${url}`;
}
function brancherApercu() {
  $('#ap-prod').innerHTML = B.produits.filter((p) => p.visible !== false).map((p) => `<option value="${p.id}">${escapeHtml(p.nom)}</option>`).join('');
  if ($('#ap-page').dataset.branche) return; $('#ap-page').dataset.branche = '1';
  ['#ap-page', '#ap-prod'].forEach((s) => $(s).addEventListener('change', majApercu));
  $('#ap-recharger').addEventListener('click', majApercu);
}

// ---------- téléchargement et GitHub ----------
const texteJSON = (o) => `${JSON.stringify(o, null, 2)}\n`;
function telecharger(nom, obj) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([texteJSON(obj)], { type: 'application/json' }));
  a.download = nom; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
const base64utf8 = (s) => { const b = new TextEncoder().encode(s); let r = ''; for (let i = 0; i < b.length; i += 0x8000) r += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(r); };
async function publier(quoi) {
  const st = $('#gh-status');
  const jeton = $('#gh-token').value.trim();
  if (!jeton) { st.textContent = 'Collez d’abord votre jeton personnel GitHub.'; $('#gh-token').focus(); return; }
  sessionStorage.setItem(CLE_JETON, jeton);
  const owner = $('#gh-owner').value.trim(); const repo = $('#gh-repo').value.trim(); const branch = $('#gh-branch').value.trim() || 'main';
  const path = { boutique: 'data/boutique.json', config: 'config/site.config.json', faq: 'data/faq.json' }[quoi];
  const obj = { boutique: B, config: C, faq: F }[quoi];
  if (quoi === 'config' && !/^225\d{10}$/.test(String(C.booking?.whatsappNumber || ''))) { st.textContent = 'Le numéro WhatsApp est invalide : corrigez-le avant de publier.'; return; }
  const api = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${path}`;
  const h = { Accept: 'application/vnd.github+json', Authorization: `Bearer ${jeton}`, 'X-GitHub-Api-Version': '2022-11-28' };
  st.textContent = `Publication de ${path}…`;
  try {
    const cur = await fetch(`${api}?ref=${encodeURIComponent(branch)}`, { headers: h, cache: 'no-store' });
    if (cur.status === 401) throw new Error('jeton refusé (401)');
    const sha = cur.ok ? (await cur.json()).sha : undefined;
    const r = await fetch(api, { method: 'PUT', headers: { ...h, 'Content-Type': 'application/json' }, body: JSON.stringify({ message: $('#gh-msg').value.trim() || `Mise à jour de ${path}`, content: base64utf8(texteJSON(obj)), sha, branch }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.message || `erreur ${r.status}`);
    localStorage.removeItem({ boutique: CLE_BROUILLON_BOUTIQUE, config: CLE_BROUILLON_CONFIG, faq: CLE_BROUILLON_FAQ }[quoi]);
    st.innerHTML = `Publié : <a href="${escapeHtml(j.commit?.html_url || '#')}" target="_blank" rel="noopener">voir le commit ${escapeHtml((j.commit?.sha || '').slice(0, 7))}</a>. Le site sera à jour dans 1 à 2 minutes.`;
    etat('Publié sur GitHub.');
  } catch (e) {
    st.textContent = `Échec de la publication : ${e.message}. Vérifiez le jeton (droit Contents en écriture sur ce dépôt), le compte, le dépôt et la branche.`;
  }
}
function brancherPublier() {
  $('#gh-token').value = sessionStorage.getItem(CLE_JETON) || '';
  $('#dl-boutique').addEventListener('click', () => telecharger('boutique.json', B));
  $('#dl-config').addEventListener('click', () => telecharger('site.config.json', C));
  $('#dl-faq').addEventListener('click', () => telecharger('faq.json', F));
  $$('[data-publier]').forEach((b) => b.addEventListener('click', () => publier(b.dataset.publier)));
  $('#gh-oublier').addEventListener('click', () => { sessionStorage.removeItem(CLE_JETON); $('#gh-token').value = ''; $('#gh-status').textContent = 'Jeton oublié pour cet onglet.'; });
  $('#br-abandon').addEventListener('click', async () => {
    if (!confirm('Abandonner toutes les modifications non publiées de cet appareil ?')) return;
    localStorage.removeItem(CLE_BROUILLON_BOUTIQUE); localStorage.removeItem(CLE_BROUILLON_CONFIG); localStorage.removeItem(CLE_BROUILLON_FAQ);
    await charger(true); toutRendre();
  });
}

// ---------- démo : commandes et réservations locales ----------
const dateFr = (d) => { const x = new Date(d); return Number.isNaN(x.getTime()) ? '—' : x.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Africa/Abidjan' }); };
function rendreDemo() {
  const cmd = (lire(CLE_COMMANDES) || []).slice().reverse();
  $('#d-commandes tbody').innerHTML = cmd.length ? cmd.map((c) => `<tr><td>${dateFr(c.date)}</td><td>${escapeHtml(c.reference)}</td><td>${escapeHtml(c.client?.nom || '')}<br><span class="hint">${escapeHtml(c.client?.tel || '')}</span></td><td>${(c.lignes || []).map((l) => `${escapeHtml(l.nom)} — ${escapeHtml(l.offre)} × ${l.qte}`).join('<br>')}</td><td>${c.client?.mode === 'livraison' ? 'Livraison' : 'Retrait'} — ${escapeHtml(c.client?.commune || '')}</td></tr>`).join('') : '<tr><td colspan="5">Aucune commande enregistrée sur cet appareil.</td></tr>';
  const res = (lire(CLE_RESAS) || []).slice().reverse();
  $('#d-resas tbody').innerHTML = res.length ? res.map((r) => { const s = r.summary || r; return `<tr><td>${escapeHtml(s.date || '')} ${escapeHtml(s.time || '')}</td><td>${escapeHtml(r.reference || '')}</td><td>${escapeHtml(s.visit || '')}${s.options && s.options !== 'Aucune' ? `<br><span class="hint">Options : ${escapeHtml(s.options)}</span>` : ''}</td><td>${escapeHtml(s.name || '')} ${escapeHtml(s.phone || '')}<br><span class="hint">${escapeHtml(String(s.adults ?? ''))} adulte(s), ${escapeHtml(String(s.children ?? ''))} enfant(s)</span></td></tr>`; }).join('') : '<tr><td colspan="4">Aucune demande de visite enregistrée sur cet appareil.</td></tr>';
}

function toutRendre() { rendreTable(); rendreContact(); rendreVisites(); rendreFaq(); brancherApercu(); }

(async () => {
  try { await charger(); } catch (e) { etat('Impossible de charger les données du site.'); return; }
  $('#a-cat').insertAdjacentHTML('beforeend', B.categories.map((c) => `<option value="${c.id}">${escapeHtml(c.nom)}</option>`).join(''));
  onglets(); brancherEdition(); brancherVisites(); brancherPublier(); brancherFaq(); toutRendre();
  ['#a-q', '#a-cat', '#a-vis'].forEach((s) => $(s).addEventListener('input', rendreTable));
  $('#a-table').addEventListener('click', (e) => {
    const tr = e.target.closest('tr[data-id]'); if (!tr) return;
    const p = B.produits.find((x) => x.id === tr.dataset.id);
    if (e.target.closest('[data-modifier]')) ouvrirEdition(p);
  });
  $('#a-table').addEventListener('change', (e) => {
    if (!e.target.matches('[data-visible]')) return;
    const p = B.produits.find((x) => x.id === e.target.closest('tr').dataset.id);
    if (e.target.checked) {
      const m = complet(p);
      if (m.length) { e.target.checked = false; alert(`« ${p.nom} » ne peut pas être rendu visible : il manque ${m.join(', ')}.`); return; }
      p.visible = true; p.motifMasquage = '';
    } else {
      const motif = prompt(`Motif du masquage de « ${p.nom} » :`, p.motifMasquage || '');
      if (motif === null) { e.target.checked = true; return; }
      p.visible = false; p.motifMasquage = motif.trim() || 'Masqué depuis l’interface de gestion.';
    }
    sauverB(); rendreTable();
  });
  $('#a-ajouter').addEventListener('click', () => ouvrirEdition({ id: '', nom: '', categorie: 'oiseaux', sousCategorie: 'poules', offres: [{ id: 'couple', nom: 'Couple', detail: '1 mâle + 1 femelle', prix: null, disponible: null, stock: null }, { id: 'trio', nom: 'Trio', detail: '1 mâle + 2 femelles', prix: null, disponible: null, stock: null }, { id: 'sujet', nom: 'Sujet seul', detail: '1 oiseau', prix: null, disponible: null, stock: null }], offreParDefaut: 'couple', visible: false, motifMasquage: 'Nouveau produit à compléter' }, true));
})();
