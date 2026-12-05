// Panier et commande en étapes : panier → coordonnées → retrait ou livraison → récapitulatif → WhatsApp / copier.
import {
  chargerDonnees, detaillerPanier, sousTotal, formatPrix, changerQuantite, retirerDuPanier, viderPanier, quantiteMax,
  htmlPhoto, escapeHtml, htmlPrix, htmlBadgesPrix, texteBadgePromo, mentionExemple, referenceCommande, messageCommande, lienWhatsApp, enregistrerCommandeLocale, telephoneValide, annoncer,
} from './shop-core.js';

const $ = (s) => document.querySelector(s);
const ETAPES = ['panier', 'coordonnees', 'mode', 'recap'];
const CLE_CLIENT = 'urubes.checkout.v1';
let B; let C;
let client = (() => { try { return JSON.parse(sessionStorage.getItem(CLE_CLIENT) || '{}'); } catch { return {}; } })();
client = { nom: '', tel: '', email: '', mode: 'retrait', commune: '', note: '', ...client };
let reference = client.reference || '';
const sauver = () => { try { sessionStorage.setItem(CLE_CLIENT, JSON.stringify({ ...client, reference })); } catch { /* ignore */ } };

const etapeCourante = () => { const h = location.hash.replace('#', ''); return ETAPES.includes(h) ? h : 'panier'; };
function aller(e, push = true) {
  if (push) history.pushState(null, '', `#${e}`); else history.replaceState(null, '', `#${e}`);
  rendre(true);
}
const prixTxt = (v) => (v == null ? escapeHtml(B.libellePrixVide) : formatPrix(v, B.devise));
const totalLigne = (l) => (l.total == null ? prixTxt(null) : l.info.promo ? `<span class="sr-only">Prix initial </span><s class="prix-barre">${formatPrix(l.totalBase, B.devise)}</s> <span class="sr-only">Prix promotionnel </span><strong class="prix-promo">${formatPrix(l.total, B.devise)}</strong>` : formatPrix(l.total, B.devise));
const aExemple = (lignes) => lignes.some((l) => l.info.exemple && l.total != null);
const noteExemple = (lignes) => (aExemple(lignes) ? `<p class="note-exemple">${escapeHtml(mentionExemple(B))}</p>` : '');

const economie = (lignes) => lignes.reduce((s, l) => s + (l.total != null && l.info.promo ? l.totalBase - l.total : 0), 0);

function resume(lignes) {
  const st = sousTotal(lignes);
  const n = lignes.reduce((s, l) => s + l.qte, 0);
  $('#resume').innerHTML = `<h2 class="h3">Résumé</h2>
    <p>${n} article${n > 1 ? 's' : ''}</p>
    <dl class="sum-dl"><dt>Sous-total</dt><dd>${st == null ? `${escapeHtml(B.libellePrixVide)}<br><span class="hint">Le total s’affiche quand tous les articles ont un prix.</span>` : formatPrix(st, B.devise)}${st != null && aExemple(lignes) ? ' <span class="badge-exemple">Prix d’exemple</span>' : ''}</dd>
      ${economie(lignes) ? `<dt>Promotions</dt><dd class="eco">− ${formatPrix(economie(lignes), B.devise)}</dd>` : ''}</dl>
    ${noteExemple(lignes)}
    <p class="pay-note"><strong>${escapeHtml(B.mentionPaiement)}</strong></p>
    <p class="hint">Pas de paiement en ligne. La commande est envoyée au domaine par WhatsApp&nbsp;; il vous rappelle pour confirmer le prix, la disponibilité et le rendez-vous.</p>`;
}

function etapesUI(e) {
  const i = ETAPES.indexOf(e);
  document.querySelectorAll('#etapes li').forEach((li, k) => {
    li.classList.toggle('done', k < i); li.classList.toggle('current', k === i);
    if (k === i) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
  });
}

function vuePanier(lignes) {
  if (!lignes.length) {
    return `<h2>Votre panier est vide</h2><p>Ajoutez des oiseaux (le couple est conseillé) ou des plants au pied depuis la boutique.</p>
      <p class="fun-more"><a class="pill pill-green" href="boutique.html?cat=oiseaux">Voir les oiseaux</a> <a class="pill pill-ghost" href="boutique.html?cat=plants">Voir les plants</a></p>`;
  }
  return `<h2>Articles</h2>
    <ul class="cart-lines">${lignes.map((l) => {
      const max = quantiteMax(l.produit, l.offreObj);
      const offre = l.offreObj.id === 'pied' ? 'Au pied' : `${l.offreObj.nom}${l.offreObj.detail ? ` (${l.offreObj.detail})` : ''}`;
      return `<li class="cart-line" data-id="${escapeHtml(l.id)}" data-offre="${escapeHtml(l.offre)}">
        <a href="produit.html?id=${encodeURIComponent(l.id)}" class="cart-thumb" tabindex="-1" aria-hidden="true">${htmlPhoto(l.produit, { sizes: '96px' })}</a>
        <div class="cart-info"><a href="produit.html?id=${encodeURIComponent(l.id)}"><strong>${escapeHtml(l.produit.nom)}</strong></a><br><span class="hint">${escapeHtml(offre)}</span>${l.prixUnitaire == null ? '' : `<br><span class="price">${htmlPrix(l.info, B)} l’unité</span>`}${htmlBadgesPrix(l.info) ? `<br>${htmlBadgesPrix(l.info)}` : ''}</div>
        <div class="cart-qty stepper-controls">
          <button type="button" class="cart-minus" aria-label="Diminuer la quantité de ${escapeHtml(l.produit.nom)}">−</button>
          <input type="number" class="qty-input cart-input" min="1" max="${max}" value="${l.qte}" aria-label="Quantité de ${escapeHtml(l.produit.nom)}">
          <button type="button" class="cart-plus" aria-label="Augmenter la quantité de ${escapeHtml(l.produit.nom)}"${l.qte >= max ? ' disabled' : ''}>+</button>
        </div>
        <p class="cart-total">${totalLigne(l)}</p>
        <button type="button" class="linkish cart-remove" aria-label="Retirer ${escapeHtml(l.produit.nom)} du panier">Retirer</button>
      </li>`;
    }).join('')}</ul>
    ${noteExemple(lignes)}
    <div class="step-actions"><a class="btn btn-ghost" href="boutique.html">Continuer mes achats</a><button type="button" class="btn btn-palm" data-aller="coordonnees">Passer la commande</button></div>
    <p><button type="button" class="linkish" id="vider">Vider le panier</button></p>`;
}

function champ(id, label, attrs, valeur, aide = '') {
  return `<div class="field"><label for="${id}">${label}</label><input id="${id}" ${attrs} value="${escapeHtml(valeur)}">${aide ? `<p class="hint">${aide}</p>` : ''}<p class="error" id="${id}-err" hidden></p></div>`;
}
const vueCoord = () => `<h2>Vos coordonnées</h2>
  <form id="f-coord" novalidate>
    ${champ('c-nom', 'Nom et prénom', 'name="nom" autocomplete="name" required', client.nom)}
    ${champ('c-tel', 'Téléphone (WhatsApp de préférence)', 'name="tel" type="tel" inputmode="tel" autocomplete="tel" required placeholder="07 00 00 00 00"', client.tel, '10 chiffres commençant par 0, ou +225 suivi de ces 10 chiffres.')}
    ${champ('c-email', 'E-mail (facultatif)', 'name="email" type="email" autocomplete="email"', client.email)}
    <div class="step-actions"><button type="button" class="btn btn-ghost" data-aller="panier">Retour au panier</button><button type="submit" class="btn btn-palm">Continuer</button></div>
  </form>`;
const vueMode = () => `<h2>Retrait ou livraison</h2>
  <form id="f-mode" novalidate>
    <fieldset class="offers"><legend>Comment récupérer votre commande&nbsp;?</legend>
      <label class="choice"><input type="radio" name="mode" value="retrait"${client.mode !== 'livraison' ? ' checked' : ''}><span><strong>Retrait au domaine</strong><br><span class="hint">À Abbé-Begnini (Azaguié), au rendez-vous fixé par le domaine.</span></span></label>
      <label class="choice"><input type="radio" name="mode" value="livraison"${client.mode === 'livraison' ? ' checked' : ''}><span><strong>Livraison</strong><br><span class="hint">Conditions et frais confirmés par le domaine selon la commune.</span></span></label>
    </fieldset>
    ${champ('c-commune', client.mode === 'livraison' ? 'Commune ou ville de livraison' : 'Votre commune ou ville', 'name="commune" autocomplete="address-level2" required', client.commune)}
    <div class="field"><label for="c-note">Note (facultatif)</label><textarea id="c-note" name="note" rows="3" placeholder="Créneau souhaité, précisions…">${escapeHtml(client.note)}</textarea></div>
    <div class="step-actions"><button type="button" class="btn btn-ghost" data-aller="coordonnees">Retour</button><button type="submit" class="btn btn-palm">Voir le récapitulatif</button></div>
  </form>`;

function vueRecap(lignes) {
  if (!reference) { reference = referenceCommande(); sauver(); }
  const msg = messageCommande({ reference, lignes, client, boutique: B });
  const wa = lienWhatsApp(C, msg);
  return `<h2>Récapitulatif</h2>
    <p>Référence de la commande&nbsp;:</p><p class="reference" id="order-ref">${escapeHtml(reference)}</p>
    <dl class="recap-dl">
      <dt>Articles</dt><dd><ul class="plain">${lignes.map((l) => `<li>${escapeHtml(l.produit.nom)} — ${escapeHtml(l.offreObj.id === 'pied' ? 'au pied' : l.offreObj.nom)} × ${l.qte} — ${totalLigne(l)}${l.info.promo ? ` <span class="badge-promo">${escapeHtml(texteBadgePromo(l.info))}</span>` : ''}${l.info.exemple && l.total != null ? ' <span class="badge-exemple">Prix d’exemple</span>' : ''}</li>`).join('')}</ul></dd>
      <dt>Sous-total</dt><dd>${prixTxt(sousTotal(lignes))}${aExemple(lignes) ? ' (prix d’exemple)' : ''}</dd>
      <dt>Nom</dt><dd>${escapeHtml(client.nom)}</dd>
      <dt>Téléphone</dt><dd>${escapeHtml(client.tel)}</dd>
      ${client.email ? `<dt>E-mail</dt><dd>${escapeHtml(client.email)}</dd>` : ''}
      <dt>Mode</dt><dd>${client.mode === 'livraison' ? 'Livraison' : 'Retrait au domaine'} — ${escapeHtml(client.commune)}</dd>
      ${client.note ? `<dt>Note</dt><dd>${escapeHtml(client.note)}</dd>` : ''}
    </dl>
    ${noteExemple(lignes)}
    <p class="pay-note"><strong>${escapeHtml(B.mentionPaiement)}</strong></p>
    <div class="step-actions">
      ${wa ? `<a class="btn btn-palm" id="order-whatsapp" href="${wa}" target="_blank" rel="noopener">Envoyer la commande sur WhatsApp</a>` : '<p class="status-warn">Le numéro WhatsApp du domaine n’est pas encore configuré. Copiez la commande et envoyez-la par téléphone ou par e-mail.</p>'}
      <button type="button" class="btn btn-ghost" id="order-copy">Copier la commande</button>
    </div>
    <p class="hint" id="copy-status" role="status" aria-live="polite"></p>
    <details class="preview-box"><summary>Voir le message envoyé</summary><pre class="order-preview">${escapeHtml(msg)}</pre></details>
    <div class="step-actions"><button type="button" class="btn btn-ghost" data-aller="mode">Modifier</button><button type="button" class="linkish" id="terminer">Commande envoyée : vider le panier</button></div>`;
}

function erreur(id, txt) { const e = $(`#${id}-err`); const i = $(`#${id}`); e.textContent = txt; e.hidden = !txt; i.setAttribute('aria-invalid', txt ? 'true' : 'false'); if (txt) i.setAttribute('aria-describedby', `${id}-err`); return !txt; }

function rendre(focus = false) {
  const lignes = detaillerPanier(B);
  let e = etapeCourante();
  if (e !== 'panier' && !lignes.length) e = 'panier';
  if ((e === 'mode' || e === 'recap') && (!client.nom || !telephoneValide(client.tel))) e = 'coordonnees';
  if (e === 'recap' && !client.commune) e = 'mode';
  if (e !== etapeCourante() && location.hash) history.replaceState(null, '', `#${e}`);
  etapesUI(e); resume(lignes);
  const root = $('#etape-root');
  root.innerHTML = e === 'panier' ? vuePanier(lignes) : e === 'coordonnees' ? vueCoord() : e === 'mode' ? vueMode() : vueRecap(lignes);
  if (e === 'recap') {
    const msg = messageCommande({ reference, lignes, client, boutique: B });
    const log = () => enregistrerCommandeLocale({ reference, date: new Date().toISOString(), client: { ...client }, lignes: lignes.map((l) => ({ id: l.id, nom: l.produit.nom, offre: l.offreObj.nom, qte: l.qte, prix: l.prixUnitaire, prixInitial: l.info.base, promo: l.info.promo ? texteBadgePromo(l.info) : null, prixExemple: l.info.exemple })), sousTotal: sousTotal(lignes), message: msg });
    $('#order-whatsapp')?.addEventListener('click', log);
    $('#order-copy').addEventListener('click', async () => {
      log();
      try { await navigator.clipboard.writeText(msg); $('#copy-status').textContent = 'Commande copiée : collez-la dans WhatsApp, un SMS ou un e-mail.'; } catch { $('#copy-status').textContent = 'La copie automatique n’est pas disponible : ouvrez « Voir le message envoyé » et copiez le texte.'; }
    });
    $('#terminer').addEventListener('click', () => { viderPanier(); reference = ''; client.note = ''; sauver(); aller('panier'); annoncer('Panier vidé'); });
  }
  if (focus) { root.focus({ preventScroll: true }); root.scrollIntoView({ block: 'start' }); }
}

function brancher() {
  const root = $('#etape-root');
  root.addEventListener('click', (ev) => {
    const go = ev.target.closest('[data-aller]'); if (go) { aller(go.dataset.aller); return; }
    if (ev.target.id === 'vider') { viderPanier(); reference = ''; sauver(); rendre(); annoncer('Panier vidé'); return; }
    const li = ev.target.closest('.cart-line'); if (!li) return;
    const { id, offre } = li.dataset; const input = li.querySelector('.cart-input');
    const max = Number(input.max) || 99; const v = Number(input.value) || 1;
    if (ev.target.closest('.cart-minus')) { changerQuantite(id, offre, v - 1); reference = ''; sauver(); rendre(); annoncer(v - 1 ? `Quantité : ${v - 1}` : 'Article retiré'); }
    if (ev.target.closest('.cart-plus')) { changerQuantite(id, offre, Math.min(max, v + 1)); reference = ''; sauver(); rendre(); annoncer(`Quantité : ${Math.min(max, v + 1)}`); }
    if (ev.target.closest('.cart-remove')) { retirerDuPanier(id, offre); reference = ''; sauver(); rendre(); annoncer('Article retiré du panier'); }
  });
  root.addEventListener('change', (ev) => {
    if (ev.target.classList.contains('cart-input')) {
      const li = ev.target.closest('.cart-line'); const max = Number(ev.target.max) || 99;
      changerQuantite(li.dataset.id, li.dataset.offre, Math.max(1, Math.min(max, Math.floor(Number(ev.target.value) || 1)))); reference = ''; sauver(); rendre();
    }
    if (ev.target.name === 'mode') { client.mode = ev.target.value; sauver(); const l = document.querySelector('label[for="c-commune"]'); if (l) l.textContent = client.mode === 'livraison' ? 'Commune ou ville de livraison' : 'Votre commune ou ville'; }
  });
  root.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = ev.target;
    if (f.id === 'f-coord') {
      client.nom = f.nom.value.trim(); client.tel = f.tel.value.trim(); client.email = f.email.value.trim();
      const ok = [erreur('c-nom', client.nom ? '' : 'Indiquez votre nom.'),
        erreur('c-tel', telephoneValide(client.tel) ? '' : 'Indiquez un numéro ivoirien à 10 chiffres (il commence par 0), ou +225 suivi de ces 10 chiffres.'),
        erreur('c-email', !client.email || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(client.email) ? '' : 'Adresse e-mail invalide.')].every(Boolean);
      reference = ''; sauver();
      if (ok) aller('mode'); else f.querySelector('[aria-invalid="true"]').focus();
    }
    if (f.id === 'f-mode') {
      client.mode = f.mode.value; client.commune = f.commune.value.trim(); client.note = f.note.value.trim();
      reference = ''; sauver();
      if (erreur('c-commune', client.commune ? '' : 'Indiquez votre commune ou ville.')) aller('recap'); else $('#c-commune').focus();
    }
  });
  window.addEventListener('popstate', () => rendre(true));
  window.addEventListener('panier:maj', () => {});
}

(async () => {
  try { ({ boutique: B, config: C } = await chargerDonnees()); } catch { $('#etape-root').innerHTML = '<p>Le panier n’a pas pu être chargé. Réessayez dans un instant.</p>'; return; }
  brancher(); rendre();
})();
