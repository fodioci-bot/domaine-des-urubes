// Animations légères : apparition au défilement (IntersectionObserver). Rien ne bouge si l'utilisateur
// demande moins d'animations (prefers-reduced-motion) : aucune classe n'est alors ajoutée.
(function () {
  const reduit = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduit || !('IntersectionObserver' in window)) return;
  const racine = document.documentElement;
  racine.classList.add('motion');

  const CIBLES = '.fun-card, .route li, .product-card, .panel, .cta-band, .carte, .faq-item, .contact-grid > *, .band > .wrap > h2, .band > .wrap > .lead, .footer-grid > *';
  const vu = new IntersectionObserver((entrees) => {
    entrees.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); vu.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

  function observer(noeud) {
    if (noeud.nodeType !== 1) return;
    const liste = noeud.matches(CIBLES) ? [noeud] : [];
    liste.push(...noeud.querySelectorAll(CIBLES));
    liste.forEach((el) => {
      if (el.dataset.reveal || el.closest('.page-head, .hero, dialog, .admin-main')) return;
      el.dataset.reveal = '1';
      el.classList.add('reveal');
      const rang = [...(el.parentElement ? el.parentElement.children : [])].indexOf(el);
      el.style.setProperty('--d', Math.min(rang, 5) * 70 + 'ms');
      vu.observe(el);
    });
  }

  function demarrer() {
    observer(document.body);
    // Cartes ajoutées plus tard (boutique, FAQ…).
    new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach(observer))).observe(document.body, { childList: true, subtree: true });
    // Met en pause les animations du héros quand il n'est plus visible.
    const hero = document.querySelector('.hero-svg');
    if (hero) new IntersectionObserver((es) => es.forEach((e) => hero.classList.toggle('en-pause', !e.isIntersecting))).observe(hero);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
