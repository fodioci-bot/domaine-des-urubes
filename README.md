# Domaine du Ouroubey

Site du verger familial de M. Bakari Konaté, à Abbé-Begnini (Azaguié, Côte d’Ivoire). Version consultable en ligne :

**https://fodioci-bot.github.io/domaine-des-urubes/**

Le dépôt contient le site déjà construit (fichiers HTML, images, scripts). Le dépôt source du projet n’est pas ici.

## Modifier les contacts (téléphone, WhatsApp, e-mail)

Tous les contacts publics vivent **uniquement** dans le fichier `config/site.config.json`. Il n’y a rien à changer ailleurs dans le code.

Champs concernés :

- `contact.phoneDisplay` — numéro affiché, par exemple `+225 05 45 97 54 75`
- `contact.email` — adresse e-mail
- `contact.note` — mention affichée sous les contacts (aujourd’hui : `Contact provisoire : FODIO INVEST`). Laissez la valeur vide pour masquer la mention.
- `contact.address` — lieu du rendez-vous (le domaine, à Azaguié)
- `booking.whatsappNumber` — numéro WhatsApp **en chiffres uniquement**, format international, par exemple `2250545975475` (sans `+`, sans espaces). C’est ce numéro qui active le bouton « Confirmer sur WhatsApp » après une réservation.

### Comment modifier ces valeurs sur GitHub

1. Ouvrez le fichier sur GitHub : [config/site.config.json](https://github.com/fodioci-bot/domaine-des-urubes/blob/main/config/site.config.json).
2. Cliquez sur le crayon (« Edit this file »).
3. Changez uniquement les champs ci-dessus, puis validez en bas de page (« Commit changes ») sur la branche `main`.

Cette modification **déclenche une republication automatique** de GitHub Pages. En général le site en ligne est à jour en une à deux minutes. Il n’est pas nécessaire de reconstruire le reste du site si vous changez seulement la configuration.

Les horaires, les types de visite, les prix et le message WhatsApp se règlent aussi dans ce même fichier (`booking.slots`, `booking.visits`, `booking.whatsappTemplate`, etc.).

## Publication

GitHub Pages est branché sur la branche `main`, à la racine du dépôt. Le fichier `.nojekyll` évite que GitHub ne traite le site comme un projet Jekyll (les dossiers commençant par `_` resteraient sinon inaccessibles).

## Structure du site

| Page | Rôle |
|---|---|
| `index.html` | Accueil : hero illustré, aperçu des activités, de la boutique et de la réservation |
| `domaine.html` | Le domaine & activités : loisirs, bassin, pique-nique, parcours, restaurant et dégustation |
| `boutique.html` | Boutique : recherche, filtres (catégorie, famille, offre, disponibilité, prix), tri |
| `produit.html?id=…` | Fiche produit : photo, description, offre (couple par défaut), quantité, produits similaires |
| `panier.html` | Panier et commande en étapes, envoi par WhatsApp ou copie |
| `reserver.html` | Réservation d’une visite (types de visite et options) |
| `contact.html` | Coordonnées, horaires et questions fréquentes (FAQ) |
| `credits.html` | Crédits des photos |
| `admin/index.html` | Interface de gestion (maquette, connexion de démonstration, non liée, `noindex`) |

`oiseaux.html` et `catalogue.html` redirigent vers la boutique. Les filtres de la boutique sont lisibles dans l’adresse, par exemple `boutique.html?cat=oiseaux&sous=poules&offre=couple`.

## Données

- `data/boutique.json` : le catalogue unique de la boutique (oiseaux et plants), avec les offres, les prix, la disponibilité et la visibilité.
- `config/site.config.json` : les coordonnées, les horaires, le numéro WhatsApp, les types de visite et les options de réservation.
- `data/faq.json` : les questions fréquentes de la page Contact (modifiables dans l’onglet « FAQ » de l’interface de gestion).
- `data/credits.json` : les crédits des photos.

Seuls les produits complets sont publiés : une photo libre réelle, un nom sûr, une description et un crédit photo complet. Les autres restent dans le JSON avec `"visible": false` et un `"motifMasquage"`. On peut les réactiver depuis l’interface de gestion une fois l’information complétée.

## Boutique : modifier les prix et les stocks

Le plus simple est de passer par l’interface de gestion (voir plus bas). À la main, sur github.com :

1. Ouvrez `data/boutique.json`, puis cliquez sur l’icône crayon (« Edit this file »).
2. Chaque produit de `produits` contient ses `offres` (Couple, Trio, Sujet seul, Poule seule, Au pied). Pour chaque offre :
   - `"prix"` : un montant en FCFA, en chiffres sans espace (ex. `"prix": 45000`), ou `null` pour afficher « Prix sur demande » ;
   - `"disponible"` : `true` (disponible), `false` (épuisé, ajout au panier impossible) ou `null` (« Disponibilité à confirmer ») ;
   - `"stock"` : la quantité maximale commandable, ou `null` si elle n’est pas suivie.
3. Au niveau du produit : `"visible"` (`true` ou `false`), `"motifMasquage"` (la raison du masquage), `"quantiteMax"` (la quantité maximale par commande) et `"offreParDefaut"` (`couple` pour les oiseaux).
4. Cliquez sur « Commit changes ». Le site est republié en 1 à 2 minutes.

### Prix d’exemple et promotions

- Les prix actuellement saisis sont des **prix d’exemple pour la maquette**, pas des tarifs réels. Un produit marqué `"prixExemple": true` affiche un badge « Prix d’exemple » sur sa carte, sa fiche et dans le panier, et le message WhatsApp porte la mention « (prix d’exemple) ». Quand les vrais tarifs sont saisis, décochez « prix d’exemple » (ou mettez `false`) : les badges et les notes disparaissent. Le texte de la note est dans `mentionExemple` (en tête de `boutique.json`).
- Si un prix est vide (`null`), la boutique affiche « Prix sur demande ».
- **Promotion** : un bloc `"promo"` peut se placer sur un produit (toutes ses offres) ou sur une seule offre (couple, trio, sujet seul) :
  `{"active": true, "type": "pourcentage", "pourcentage": 15, "label": "Promo", "dateDebut": "2026-12-01", "dateFin": "2027-01-15"}`
  ou `{"active": true, "type": "prix", "prixPromo": 2500, …}` pour un prix promo fixe. Les dates sont facultatives et **hors période la promotion disparaît toute seule**. Le prix d’origine est barré, le prix promo et un badge « −X % » s’affichent sur les cartes, la fiche, le panier et le message WhatsApp ; la boutique a un filtre « En promotion ».
- Tout cela se règle dans l’interface de gestion : fiche d’un produit › « Offres, prix et stock ».

Quand des prix sont saisis, le filtre et le tri par prix apparaissent dans la boutique. Le sous-total du panier s’affiche lorsque tous les articles ont un prix. Le paiement se fait à la livraison ou au retrait, après confirmation par le domaine : il n’y a pas de paiement en ligne.

Attention à la syntaxe JSON : guillemets droits, virgules entre les éléments, pas de virgule après le dernier. En cas d’erreur, l’onglet « History » de GitHub permet de revenir à la version précédente.

### Fiche « Identification des arbres » (plaques QR)

Chaque plant visible porte, dans `data/boutique.json`, un objet `identification` : `nomScientifique`, `synonymes` (facultatif), `famille` (nom APG actuel, ancien nom après « anciennement »), `nomCourant`, `autresNoms`, `aireOrigine` et `utilites` : toujours 4 parties, dans cet ordre : `fruit`, `feuille`, `ecorce`, `racine` (usages des fleurs avec la feuille, des graines avec le fruit). La fiche s’affiche sous l’achat, sur `produit.html?id=<identifiant>#identification` : c’est l’adresse à encoder dans le QR de la plaque. Elle n’apparaît que si tous les champs obligatoires sont remplis ; un plant sans fiche complète ne peut pas être rendu visible depuis l’interface de gestion. Si aucun usage n’est connu pour une partie, écrire « Pas d’usage courant connu ». Les usages médicinaux sont des usages traditionnels : la fiche affiche « Usages traditionnels, ne remplacent pas un avis médical ». Ne changez pas l’identifiant d’un plant : les QR déjà imprimés cesseraient de fonctionner.

## Réservation : types de visite et options

Dans `config/site.config.json`, `booking.visits` liste les types de visite (famille, couple, groupe, enfants ou scolaire) et `booking.options` les options à cocher (repas, dégustation, bassin : nourrir les poissons et pêche). Chaque option a un `id`, un `label` et un `hint` facultatif. Le modèle de message `booking.whatsappTemplate` peut reprendre `{options}`. Les horaires affichés sur la page Contact sont dans `contact.hours`.

## Animations, plan du parcours, bouton WhatsApp et FAQ

- **Animations légères** (`assets/motion.css`, `assets/motion.js`) : palmiers, soleil, paon et reflets du bassin dans l’illustration d’accueil ; apparition des cartes au défilement ; léger rebond du compteur du panier ; survol des boutons et des cartes. CSS et quelques lignes de JavaScript, aucune bibliothèque. Tout est coupé quand l’appareil demande moins d’animations (`prefers-reduced-motion`).
- **Plan illustré du parcours** (section « Parcours de visite » de `domaine.html`, aperçu sur l’accueil) : un dessin vectoriel « carte au trésor », **schématique** : il n’a ni échelle, ni mesure, ni position réelle, et la mention « Plan illustratif, non à l’échelle » y figure. Cliquer (ou Entrée / Espace) sur un numéro ouvre une bulle avec le nom et la description de l’étape. Les étapes sont aussi listées en texte sous le plan ; les descriptions de la bulle viennent de cette liste (`domaine.html`, liste `data-carte-liste`).
- **Bouton WhatsApp flottant** : sur toutes les pages publiques (pas dans l’interface de gestion), il utilise `booking.whatsappNumber` de `config/site.config.json` avec le message « Bonjour, je souhaite des informations sur le Domaine du Ouroubey ». Il est placé en bas à droite, et les notifications du panier (« ajouté ») sont remontées au-dessus de lui.
- **FAQ** (`contact.html#faq`, lien depuis l’accueil) : les questions et réponses sont dans `data/faq.json`. Jetons possibles dans une réponse : `{whatsapp}`, `{adresse}`, `{horaires}`, `{itineraire}`, `{prix_visites}`, `{reserver}`, `{boutique}`. Quand une information n’est pas connue (horaires détaillés, tarifs, animaux de compagnie, livraison…), la réponse dit « À préciser, contactez-nous sur WhatsApp » : n’inventez ni tarif, ni horaire, ni règle. Le lien d’itinéraire est construit à partir de l’adresse de la configuration (ou de `contact.mapUrl` s’il est renseigné).

## Interface de gestion (`admin/index.html`)

Adresse : `https://fodioci-bot.github.io/domaine-des-urubes/admin/`. Aucune page publique n’y renvoie ; elle porte la mention `noindex`, `robots.txt` contient `Disallow: /admin/`, et une politique de sécurité de contenu (CSP) limite les scripts à ceux du site et les connexions à `api.github.com`.

> **Connexion de démonstration : vérifiée dans le navigateur, elle ne protège pas réellement les données. Pour la production, utiliser un vrai service d’authentification (Firebase Auth, Cloudflare Access ou Netlify Identity).**

### Connexion de démonstration

- L’écran de connexion (e-mail, mot de passe, « Se connecter ») est la seule chose affichée tant qu’on n’est pas connecté : le code de l’interface n’est même pas chargé.
- E-mail autorisé : `admin@ouroubey.example`. Le mot de passe n’est **jamais** écrit dans le code ni dans le dépôt : `admin/auth.json` ne contient qu’un sel aléatoire et l’empreinte PBKDF2-SHA256 (200 000 itérations) calculée par le navigateur (Web Crypto). Si `auth.json` est absent ou vide, l’interface reste verrouillée avec « Accès démo non configuré ».
- La session est gardée dans le `sessionStorage` de l’onglet et se ferme après 30 minutes d’inactivité. « Se déconnecter » efface la session, les brouillons et le jeton GitHub éventuel. Après 5 échecs, les tentatives sont bloquées pendant 1 minute.
- Limite à connaître : `auth.json` est public (comme tout fichier d’un site statique). Quelqu’un qui le télécharge peut chercher le mot de passe par essais hors ligne : un mot de passe court se retrouve vite. C’est pour cela que cette connexion reste une démonstration.

**Changer le mot de passe** : sur un ordinateur avec Python 3, depuis le dossier du site :

```
python3 tools/hash-password.py                 # demande le mot de passe sans l’afficher
python3 tools/hash-password.py --email autre@exemple.com
```

(ou `DEMO_ADMIN_PASSWORD='…' python3 tools/hash-password.py`). Le script réécrit `admin/auth.json` (nouveau sel et nouvelle empreinte) ; il suffit ensuite de publier ce fichier. Ne mettez jamais le mot de passe lui-même dans un fichier du dépôt.

### Sécurité de l’admin

- **Option plus solide** : héberger le site sur **Cloudflare Pages** (gratuit) et protéger `/admin/` avec **Cloudflare Access** (connexion par e-mail à code), ou utiliser **Netlify Identity**. La vérification se fait alors côté serveur, ce qu’un site GitHub Pages ne permet pas.
- **Publier depuis l’interface (option avancée)** : cette fonction est indépendante de la connexion et utilise son propre jeton GitHub. Créez un jeton **à granularité fine** (« Fine-grained personal access token ») limité à **ce seul dépôt**, avec le seul droit **Contents : Read and write**, et une **expiration de 90 jours**. Collez-le dans l’onglet « Enregistrer & publier » : il reste uniquement dans le `sessionStorage` de l’onglet (jamais dans le code, l’adresse ou le `localStorage`) et disparaît à la déconnexion ou à la fermeture de l’onglet.
- **Révoquer un jeton** : sur GitHub, Settings › Developer settings › Personal access tokens › Fine-grained tokens, choisissez le jeton puis « Delete » (ou « Revoke »). En cas de doute (jeton collé sur un ordinateur partagé, par exemple), révoquez-le tout de suite.

### Ce que permet l’interface

- **Produits** : lister, rechercher, ajouter, modifier ou masquer un produit. On y règle le nom, la catégorie, la famille, la description, la photo et son crédit, les offres, les prix (avec l’indicateur « prix d’exemple »), les promotions (en pourcentage ou prix fixe, avec dates facultatives, pour tout le produit ou une offre), le stock, la disponibilité et la visibilité. Un produit ne peut être rendu visible que s’il a une photo, un crédit complet et une description. Pour masquer un produit, il faut indiquer un motif.
- **Coordonnées & horaires** : téléphone, WhatsApp (format `225` suivi des 10 chiffres), e-mail, adresse, lien du plan d’accès et horaires.
- **Visites & options** : les types de visite et les options du formulaire de réservation.
- **FAQ** : ajouter, modifier, réordonner, masquer ou retirer les questions de la page Contact.
- **Aperçu** : la boutique, une fiche, le panier ou la page Contact avec le brouillon (`?apercu=1`), visible seulement sur l’appareil utilisé.
- **Enregistrer & publier** : *Télécharger le JSON* (`boutique.json`, `site.config.json` ou `faq.json`, à remettre dans le dépôt au même endroit), ou *Publier sur GitHub* avec le jeton décrit plus haut (un commit de `data/boutique.json`, `config/site.config.json` ou `data/faq.json` via l’API GitHub).
- **Commandes & réservations (démo)** : les commandes et les demandes de visite faites sur le même appareil, lues dans le `localStorage`, visibles seulement une fois connecté. C’est une démonstration : les vraies commandes arrivent au domaine par WhatsApp. Pour les centraliser, il faudra un serveur.

Les modifications sont gardées automatiquement dans un brouillon local (`localStorage`) jusqu’à leur publication. Le bouton « Abandonner le brouillon » recharge la version publiée.

## Pied de page et crédits

Toutes les pages (interface de gestion comprise) affichent « © 2026 Domaine du Ouroubey. Tous droits réservés. » (l’année est calculée par la page), « Site réalisé par FODIO INVEST » et un lien vers les crédits photos. Les photos d’oiseaux et de plants sont des photos d’illustration sous licence libre : elles n’appartiennent pas au domaine, et leurs auteurs et licences sont indiqués dans `credits.html`.
