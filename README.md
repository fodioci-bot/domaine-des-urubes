# Domaine des Urubés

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
| `contact.html` | Coordonnées et horaires |
| `credits.html` | Crédits des photos |
| `admin/index.html` | Interface de gestion (maquette, non liée, `noindex`) |

`oiseaux.html` et `catalogue.html` redirigent vers la boutique. Les filtres de la boutique sont lisibles dans l’adresse, par exemple `boutique.html?cat=oiseaux&sous=poules&offre=couple`.

## Données

- `data/boutique.json` : le catalogue unique de la boutique (oiseaux et plants), avec les offres, les prix, la disponibilité et la visibilité.
- `config/site.config.json` : les coordonnées, les horaires, le numéro WhatsApp, les types de visite et les options de réservation.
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

Quand des prix sont saisis, le filtre et le tri par prix apparaissent dans la boutique. Le sous-total du panier s’affiche lorsque tous les articles ont un prix. Le paiement se fait à la livraison ou au retrait, après confirmation par le domaine : il n’y a pas de paiement en ligne.

Attention à la syntaxe JSON : guillemets droits, virgules entre les éléments, pas de virgule après le dernier. En cas d’erreur, l’onglet « History » de GitHub permet de revenir à la version précédente.

## Réservation : types de visite et options

Dans `config/site.config.json`, `booking.visits` liste les types de visite (famille, couple, groupe, enfants ou scolaire) et `booking.options` les options à cocher (repas, dégustation, bassin : nourrir les poissons et pêche). Chaque option a un `id`, un `label` et un `hint` facultatif. Le modèle de message `booking.whatsappTemplate` peut reprendre `{options}`. Les horaires affichés sur la page Contact sont dans `contact.hours`.

## Interface de gestion (`admin/index.html`)

Adresse : `https://fodioci-bot.github.io/domaine-des-urubes/admin/`. La page n’est liée nulle part et porte la mention `noindex`.

**Ce n’est pas une protection** : il n’y a pas de mot de passe, et aucun ne doit être écrit dans le code d’un site statique. Sans jeton GitHub, la page ne peut rien modifier sur le site publié. La vraie protection viendra avec un hébergement doté d’une authentification (connexion des gestionnaires et API côté serveur).

Ce que permet la page :

- **Produits** : lister, rechercher, ajouter, modifier ou masquer un produit. On y règle le nom, la catégorie, la famille, la description, la photo et son crédit, les offres, les prix, le stock, la disponibilité et la visibilité. Un produit ne peut être rendu visible que s’il a une photo, un crédit complet et une description. Pour masquer un produit, il faut indiquer un motif.
- **Coordonnées & horaires** : téléphone, WhatsApp (format `225` suivi des 10 chiffres), e-mail, adresse, lien du plan d’accès et horaires.
- **Visites & options** : les types de visite et les options du formulaire de réservation.
- **Aperçu** : la boutique, une fiche ou le panier avec le brouillon (`?apercu=1`), visible seulement sur l’appareil utilisé.
- **Enregistrer & publier** :
  1. *Télécharger le JSON* : on récupère `boutique.json` ou `site.config.json`, à remettre dans le dépôt au même endroit (« Add file › Upload files »).
  2. *Publier sur GitHub* : collez un jeton personnel GitHub à granularité fine, limité à ce dépôt, avec le droit « Contents : Read and write ». La page fait alors un commit de `data/boutique.json` ou de `config/site.config.json` via l’API GitHub. Le jeton est gardé uniquement dans le `sessionStorage` de l’onglet : il n’est jamais écrit dans le code ni dans le dépôt, et il disparaît à la fermeture de l’onglet (bouton « Oublier le jeton »). Il est conseillé de lui donner une date d’expiration courte.
- **Commandes & réservations (démo)** : les commandes et les demandes de visite faites sur le même appareil, lues dans le `localStorage`. C’est une démonstration : les vraies commandes arrivent au domaine par WhatsApp. Pour les centraliser, il faudra un serveur.

Les modifications sont gardées automatiquement dans un brouillon local (`localStorage`) jusqu’à leur publication. Le bouton « Abandonner le brouillon » recharge la version publiée.
