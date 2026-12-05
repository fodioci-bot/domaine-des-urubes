// Connexion de démonstration de l'admin : vérifiée dans le navigateur (elle ne protège pas réellement les données).
// auth.json ne contient qu'un sel et un hash PBKDF2-SHA256 : jamais le mot de passe.
// Rien de l'admin n'est affiché (ni chargé) avant la connexion : l'application est dans un <template>.
const CLE_SESSION = 'urubes.admin.session';
const CLE_ECHECS = 'urubes.admin.echecs';
const CLES_A_EFFACER = ['urubes.admin.brouillon.boutique', 'urubes.admin.brouillon.config', 'urubes.admin.brouillon.faq'];
const INACTIVITE_MS = 30 * 60 * 1000;
const MAX_ECHECS = 5;
const BLOCAGE_MS = 60 * 1000;

const $ = (s) => document.querySelector(s);
let auth = null; let timer = null; let demarre = false;

const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const lireSession = () => { try { return JSON.parse(sessionStorage.getItem(CLE_SESSION) || 'null'); } catch { return null; } };
const lireEchecs = () => { try { return JSON.parse(sessionStorage.getItem(CLE_ECHECS) || '{}'); } catch { return {}; } };

function configure() { return auth && auth.hash && auth.salt && auth.email && /^PBKDF2-SHA256$/.test(auth.algo || ''); }

async function hash(motDePasse) {
  const cle = await crypto.subtle.importKey('raw', new TextEncoder().encode(motDePasse), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: b64(auth.salt), iterations: auth.iterations || 200000 }, cle, (auth.keyLength || 32) * 8);
  return new Uint8Array(bits);
}
function egal(a, b) {
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}
function message(txt) { const e = $('#l-err'); e.textContent = txt; e.hidden = !txt; }

function blocage() {
  const e = lireEchecs();
  const reste = (e.bloqueJusqua || 0) - Date.now();
  return reste > 0 ? reste : 0;
}
function majBlocage() {
  const reste = blocage();
  const bouton = $('#l-ok');
  bouton.disabled = reste > 0;
  if (reste > 0) {
    message(`Trop de tentatives. Réessayez dans ${Math.ceil(reste / 1000)} s.`);
    setTimeout(majBlocage, 500);
  } else if ($('#l-err').textContent.startsWith('Trop de tentatives')) message('');
}

async function tenter(ev) {
  ev.preventDefault();
  if (!configure()) return;
  if (blocage()) { majBlocage(); return; }
  const email = $('#l-email').value.trim().toLowerCase();
  const mdp = $('#l-pass').value;
  if (!email || !mdp) { message('Saisissez votre e-mail et votre mot de passe.'); return; }
  const bouton = $('#l-ok'); bouton.disabled = true; message('');
  let ok = false;
  try {
    const calcule = await hash(mdp); // toujours calculé, même si l'e-mail est faux
    ok = email === auth.email && egal(calcule, b64(auth.hash));
  } catch { message('Votre navigateur ne permet pas la vérification (connexion sécurisée requise).'); bouton.disabled = false; return; }
  $('#l-pass').value = '';
  if (ok) {
    sessionStorage.removeItem(CLE_ECHECS);
    sessionStorage.setItem(CLE_SESSION, JSON.stringify({ email, derniere: Date.now() }));
    await demarrer();
    return;
  }
  const e = lireEchecs(); e.n = (e.n || 0) + 1;
  if (e.n >= MAX_ECHECS) { e.n = 0; e.bloqueJusqua = Date.now() + BLOCAGE_MS; }
  sessionStorage.setItem(CLE_ECHECS, JSON.stringify(e));
  bouton.disabled = false;
  if (e.bloqueJusqua > Date.now()) majBlocage(); else message(`E-mail ou mot de passe incorrect. (${e.n}/${MAX_ECHECS})`);
  $('#l-pass').focus();
}

function deconnecter(raison) {
  clearInterval(timer);
  sessionStorage.removeItem(CLE_SESSION);
  sessionStorage.removeItem('urubes.admin.jeton'); // jeton GitHub éventuel
  CLES_A_EFFACER.forEach((k) => localStorage.removeItem(k));
  if (raison) sessionStorage.setItem('urubes.admin.raison', raison);
  location.reload();
}

function surveillerInactivite() {
  const maj = () => {
    const s = lireSession(); if (!s) return;
    if (Date.now() - s.derniere > 1000) { s.derniere = Date.now(); sessionStorage.setItem(CLE_SESSION, JSON.stringify(s)); }
  };
  ['pointerdown', 'keydown', 'scroll', 'input'].forEach((n) => document.addEventListener(n, maj, { passive: true, capture: true }));
  const verifier = () => {
    const s = lireSession();
    if (!s || Date.now() - s.derniere > INACTIVITE_MS) deconnecter('Session fermée après 30 minutes d’inactivité.');
  };
  timer = setInterval(verifier, 10000);
  document.addEventListener('visibilitychange', verifier);
}

async function demarrer() {
  if (demarre) return; demarre = true;
  const tpl = $('#app-tpl');
  $('#app').append(tpl.content.cloneNode(true));
  $('#login').hidden = true;
  const interrupteur = $('#logout');
  interrupteur.addEventListener('click', () => deconnecter(''));
  surveillerInactivite();
  await import('./admin.js');
}

(async () => {
  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });
  const raison = sessionStorage.getItem('urubes.admin.raison');
  if (raison) { sessionStorage.removeItem('urubes.admin.raison'); message(raison); }
  try { auth = await fetch('auth.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)); } catch { auth = null; }
  if (!configure()) {
    $('#login-form').hidden = true;
    $('#login-intro').textContent = 'Accès démo non configuré';
    $('#login-intro').classList.add('error');
    return;
  }
  const s = lireSession();
  if (s && Date.now() - s.derniere <= INACTIVITE_MS) { await demarrer(); return; }
  if (s) sessionStorage.removeItem(CLE_SESSION);
  $('#login-form').addEventListener('submit', tenter);
  majBlocage();
  $('#l-email').focus();
})();
