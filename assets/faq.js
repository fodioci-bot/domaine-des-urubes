// FAQ de la page Contact : questions dans data/faq.json (modifiables depuis l'interface de gestion).
// Aucun HTML n'est injecté : les réponses sont du texte, avec quelques jetons remplacés par des liens.
(function () {
  const zone = document.getElementById('faq-liste');
  if (!zone) return;
  const racine = document.documentElement.dataset.root || '';
  const apercu = new URLSearchParams(location.search).get('apercu') === '1';
  const MESSAGE = 'Bonjour, je souhaite des informations sur le Domaine des Ouroubés';
  const lire = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };

  function lien(texte, href, externe) {
    const a = document.createElement('a'); a.href = href; a.textContent = texte;
    if (externe) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  }

  async function demarrer() {
    let faq = apercu ? lire('urubes.admin.brouillon.faq') : null;
    let conf = apercu ? lire('urubes.admin.brouillon.config') : null;
    try {
      if (!faq) faq = await fetch(racine + 'data/faq.json', { cache: 'no-store' }).then((r) => r.json());
      if (!conf) conf = await fetch(racine + 'config/site.config.json', { cache: 'no-store' }).then((r) => r.json());
    } catch (e) { zone.textContent = 'Les questions fréquentes ne sont pas disponibles pour le moment. Écrivez-nous sur WhatsApp.'; return; }
    const k = conf.contact || {}; const b = conf.booking || {};
    const numero = String(b.whatsappNumber || '').replace(/\D/g, '');
    const wa = /^225\d{10}$/.test(numero) ? 'https://wa.me/' + numero + '?text=' + encodeURIComponent(MESSAGE) : '';
    const visites = b.visits || [];
    const prixCommuns = visites.length && visites.every((v) => v.priceLabel && v.priceLabel === visites[0].priceLabel) ? visites[0].priceLabel : '';
    const adresse = k.address || 'à préciser';
    const itineraire = k.mapUrl
      ? { texte: k.mapLabel || 'Ouvrir l’itinéraire', href: k.mapUrl }
      : (k.address ? { texte: 'Ouvrir l’itinéraire', href: 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(k.address) } : null);

    const jetons = {
      whatsapp: () => (wa ? lien('WhatsApp', wa, true) : document.createTextNode('WhatsApp')),
      adresse: () => document.createTextNode(adresse),
      horaires: () => document.createTextNode(k.hours || 'Horaires : à préciser.'),
      itineraire: () => (itineraire ? lien(itineraire.texte, itineraire.href, true) : document.createTextNode('')),
      prix_visites: () => document.createTextNode(prixCommuns ? ' Pour l’instant, les visites sont proposées « ' + prixCommuns.toLowerCase() + ' ».' : ''),
      reserver: () => lien('Réserver une visite', racine + 'reserver.html'),
      boutique: () => lien('Voir la boutique', racine + 'boutique.html'),
    };
    function rendreTexte(texte) {
      const frag = document.createDocumentFragment();
      String(texte || '').split(/(\{[a-z_]+\})/).forEach((morceau) => {
        const m = /^\{([a-z_]+)\}$/.exec(morceau);
        if (m && jetons[m[1]]) frag.append(jetons[m[1]]()); else if (morceau) frag.append(document.createTextNode(morceau));
      });
      return frag;
    }

    const liste = (faq.questions || []).filter((q) => q.visible !== false && q.question);
    zone.replaceChildren(...liste.map((q) => {
      const d = document.createElement('details'); d.className = 'faq-item'; d.id = 'faq-' + String(q.id || '').replace(/[^a-z0-9-]/gi, '');
      const s = document.createElement('summary'); s.textContent = q.question;
      const p = document.createElement('p'); p.append(rendreTexte(q.reponse));
      d.append(s, p); return d;
    }));
    if (location.hash.startsWith('#faq-')) { const cible = document.querySelector(location.hash); if (cible) cible.open = true; }
  }
  demarrer();
})();
