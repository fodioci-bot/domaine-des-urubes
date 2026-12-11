// Fiche produit : photo, description, choix de l'offre (couple par défaut), quantité, ajout au panier, produits similaires.
import {
  chargerDonnees, trouverProduit, produitsVisibles, nomSousCategorie, nomCategorie, libellePrix, dispoOffre,
  libelleDispo, classeDispo, quantiteMax, infoPrix, htmlPrix, htmlBadgesPrix, mentionExemple, aUnPrix, htmlPhoto, htmlCredit, ajouterAuPanier, carteProduit, escapeHtml, toast, enApercu, ficheComplete, PARTIES_ARBRE,
} from './shop-core.js';

const $ = (s) => document.querySelector(s);
const id = new URLSearchParams(location.search).get('id') || '';
const sfx = enApercu ? '&apercu=1' : '';

function htmlIdentification(p) {
  if (p.categorie !== 'plants' || !ficheComplete(p)) return '';
  const i = p.identification; const u = i.utilites || {};
  const lignes = PARTIES_ARBRE.filter(([k, , oblig]) => oblig || (u[k] && u[k].trim()))
    .map(([k, l]) => `<div class="idf-use idf-${k}"><dt>${escapeHtml(l)}</dt><dd>${escapeHtml(u[k])}</dd></div>`).join('');
  return `<section class="band identification-band" id="identification" aria-labelledby="idf-titre">
    <div class="wrap"><div class="idf-card">
      <p class="idf-kicker">Fiche de l’arbre · plaque QR</p>
      <h2 id="idf-titre">Identification de l’arbre</h2>
      <dl class="idf-main">
        <div class="idf-row"><dt>Nom scientifique (famille)</dt><dd><em class="idf-latin">${escapeHtml(i.nomScientifique)}</em> <span class="idf-fam">(${escapeHtml(i.famille)})</span>${i.synonymes ? `<span class="idf-autres">Synonyme : <em>${escapeHtml(i.synonymes)}</em></span>` : ''}</dd></div>
        <div class="idf-row"><dt>Nom vernaculaire ou courant</dt><dd><strong>${escapeHtml(i.nomCourant)}</strong>${i.autresNoms ? `<span class="idf-autres">Autres noms : ${escapeHtml(i.autresNoms)}</span>` : ''}</dd></div>
        <div class="idf-row"><dt>Aire d’origine</dt><dd>${escapeHtml(i.aireOrigine)}</dd></div>
      </dl>
      <h3 class="idf-sub">Utilité</h3>
      <dl class="idf-uses">${lignes}</dl>
      <p class="idf-avert" role="note">Usages traditionnels, ne remplacent pas un avis médical.</p>
    </div></div>
  </section>`;
}

function introuvable() {
  document.title = 'Produit introuvable — Domaine du Ouroubey';
  $('#fiche').innerHTML = '<div class="panel"><h1>Produit introuvable</h1><p>Ce produit n’existe pas ou n’est plus proposé pour le moment.</p><p><a class="pill pill-green" href="boutique.html">Retour à la boutique</a></p></div>';
}

(async () => {
  let B;
  try { ({ boutique: B } = await chargerDonnees()); } catch { $('#fiche').innerHTML = '<p>La fiche n’a pas pu être chargée. Réessayez dans un instant.</p>'; return; }
  const p = trouverProduit(B, id);
  if (!p || p.visible === false) return introuvable();

  document.title = `${p.nom} — Boutique du Domaine du Ouroubey`;
  const md = document.querySelector('meta[name="description"]');
  if (md) md.setAttribute('content', `${p.nom} : ${p.description}`.slice(0, 160));
  const sous = nomSousCategorie(B, p.sousCategorie);
  $('#fil').innerHTML = `<a href="boutique.html${enApercu ? '?apercu=1' : ''}">Boutique</a> <span aria-hidden="true">›</span> <a href="boutique.html?cat=${p.categorie}${sfx}">${escapeHtml(nomCategorie(B, p.categorie))}</a> <span aria-hidden="true">›</span> <a href="boutique.html?cat=${p.categorie}&sous=${p.sousCategorie}${sfx}">${escapeHtml(sous)}</a> <span aria-hidden="true">›</span> <span aria-current="page">${escapeHtml(p.nom)}</span>`;

  const def = p.offres.find((o) => o.id === p.offreParDefaut) || p.offres[0];
  const offresHTML = p.offres.map((o) => {
    const d = dispoOffre(p, o);
    const conseil = o.id === 'couple' ? '<span class="advice">Conseillé</span>' : '';
    return `<label class="choice offer${d === false ? ' is-out' : ''}">
      <input type="radio" name="offre" value="${escapeHtml(o.id)}"${o.id === def.id && d !== false ? ' checked' : ''}${d === false ? ' disabled' : ''}>
      <span><strong>${escapeHtml(o.nom)}</strong> ${conseil}<br><span class="hint">${escapeHtml(o.detail || '')}</span></span>
      <span class="offer-side"><span class="price">${htmlPrix(infoPrix(p, o), B)}</span>${htmlBadgesPrix(infoPrix(p, o))}<span class="badge badge-${classeDispo(d)}">${libelleDispo(d)}</span></span>
    </label>`;
  }).join('');

  $('#fiche').innerHTML = `<article class="product-detail">
    <figure class="product-photo">
      ${htmlPhoto(p, { sizes: '(min-width: 900px) 50vw, 100vw', eager: true })}
      ${p.photo ? `<figcaption class="caption">${htmlCredit(p)}<br>Photo d’illustration de ${p.categorie === 'oiseaux' ? 'la race' : 'l’espèce'}, pas ${p.categorie === 'oiseaux' ? 'un oiseau' : 'un plant'} du domaine.</figcaption>` : ''}
    </figure>
    <div class="product-info">
      <p class="tag">${escapeHtml(sous)}</p>
      <h1>${escapeHtml(p.nom)}</h1>
      ${p.nomScientifique ? `<p class="latin">${escapeHtml(p.nomScientifique)}</p>` : ''}
      <p class="product-desc">${escapeHtml(p.description)}</p>
      <form id="achat" class="buy" novalidate>
        <fieldset class="offers"><legend>${p.categorie === 'plants' ? 'Vente' : 'Choisissez l’offre'}</legend>${offresHTML}</fieldset>
        ${p.prixExemple === true && p.offres.some(aUnPrix) ? `<p class="note-exemple">${escapeHtml(mentionExemple(B))}</p>` : ''}
        <div class="stepper qty"><label for="qte">Quantité${p.categorie === 'plants' ? ' (pieds)' : ''}</label>
          <div class="stepper-controls"><button type="button" data-q="-1" aria-label="Diminuer la quantité">−</button>
          <input id="qte" name="qte" type="number" inputmode="numeric" min="1" value="1" class="qty-input">
          <button type="button" data-q="1" aria-label="Augmenter la quantité">+</button></div></div>
        <p class="hint" id="qte-max"></p>
        <button type="submit" class="btn btn-palm btn-wide" id="ajouter">Ajouter au panier</button>
        <p class="pay-note"><strong>${escapeHtml(B.mentionPaiement)}</strong></p>
      </form>
    </div>
  </article>`;
  const idf = htmlIdentification(p);
  if (idf) {
    $('.product-band').insertAdjacentHTML('afterend', idf);
    $('.product-info .latin')?.insertAdjacentHTML('afterend', '<p><a class="pill pill-green idf-lien" href="#identification">Fiche d’identification de l’arbre ↓</a></p>');
    if (location.hash === '#identification') requestAnimationFrame(() => document.getElementById('identification')?.scrollIntoView());
  }

  const form = $('#achat'); const qte = $('#qte');
  const offre = () => p.offres.find((o) => o.id === (form.querySelector('input[name=offre]:checked') || {}).value);
  const majMax = () => {
    const o = offre(); const m = o ? quantiteMax(p, o) : 1;
    qte.max = String(m); if (Number(qte.value) > m) qte.value = String(m);
    $('#qte-max').textContent = o ? `Jusqu’à ${m} par commande.` : 'Cette offre est épuisée.';
    $('#ajouter').disabled = !o;
  };
  majMax();
  form.addEventListener('change', majMax);
  form.addEventListener('click', (e) => {
    const b = e.target.closest('[data-q]'); if (!b) return;
    const v = Math.max(1, Math.min(Number(qte.max || 99), (Number(qte.value) || 1) + Number(b.dataset.q)));
    qte.value = String(v);
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const o = offre(); if (!o) return;
    const n = Math.max(1, Math.min(Number(qte.max || 99), Math.floor(Number(qte.value) || 1)));
    ajouterAuPanier(p.id, o.id, n, quantiteMax(p, o));
    toast(`<strong>${escapeHtml(p.nom)}</strong> — ${escapeHtml(o.nom)} × ${n} ajouté au panier. <a href="panier.html">Voir le panier</a>`);
  });

  const sim = produitsVisibles(B).filter((x) => x.id !== p.id && x.sousCategorie === p.sousCategorie).slice(0, 4);
  if (sim.length < 4) sim.push(...produitsVisibles(B).filter((x) => x.id !== p.id && x.categorie === p.categorie && !sim.includes(x)).slice(0, 4 - sim.length));
  if (sim.length) {
    $('#similaires').innerHTML = sim.map((x) => carteProduit(x, B)).join('');
    $('#similaires-section').hidden = false;
    $('#similaires').addEventListener('click', (e) => {
      const b = e.target.closest('[data-ajout]'); if (!b) return;
      const x = sim.find((y) => y.id === b.dataset.ajout); const o = x.offres.find((y) => y.id === b.dataset.offre);
      ajouterAuPanier(x.id, o.id, 1, quantiteMax(x, o));
      toast(`<strong>${escapeHtml(x.nom)}</strong> (${escapeHtml(o.nom)}) ajouté au panier. <a href="panier.html">Voir le panier</a>`);
    });
  }
})();
