// Menu compact sur mobile : ouvre ou ferme la navigation principale.
document.addEventListener('DOMContentLoaded', () => {
  const top = document.querySelector('.top');
  const btn = document.querySelector('.menu-toggle');
  if (!top || !btn) return;
  btn.addEventListener('click', () => {
    const open = !top.classList.contains('is-open');
    top.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
  });
  top.querySelectorAll('nav a').forEach((a) => a.addEventListener('click', () => {
    top.classList.remove('is-open');
    btn.setAttribute('aria-expanded', 'false');
  }));
});
