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

## Boutique : modifier les prix et les stocks (sur github.com)

Les produits de la boutique (`boutique.html`) sont décrits dans `data/boutique.json`.

1. Sur github.com, ouvrez le dépôt `fodioci-bot/domaine-des-urubes`, puis le fichier `data/boutique.json`.
2. Cliquez sur l’icône crayon (« Edit this file »).
3. Pour chaque oiseau, dans `offres` (Couple, Trio, Sujet seul) :
   - `"prix"` : montant en FCFA, en chiffres sans espace (ex. `"prix": 45000`), ou `null` pour afficher « Prix sur demande » ;
   - `"disponible"` : `true` (disponible), `false` (épuisé, ne peut pas être ajouté au panier) ou `null` (« Disponibilité à confirmer ») ;
   - `"stock"` : nombre disponible, ou `null` si non suivi.
   Au niveau de l’oiseau, `"visible": false` masque la fiche, et `"disponible"` s’applique à toutes ses offres.
4. Pour les plants (`plants.items`), chaque ligne reprend l’`id` d’une plante du catalogue (`data/plants.json`), avec `prix` (FCFA par pied, ou `null`), `disponible`, `visible` et `stock`. `quantiteMaxParDefaut` limite la quantité par commande lorsque le stock n’est pas indiqué.
5. Cliquez sur « Commit changes ». Le site est republié en 1 à 2 minutes.

Le total du panier ne s’affiche que lorsque tous les articles du panier ont un prix. Les commandes partent par WhatsApp vers le numéro `booking.whatsappNumber` de `config/site.config.json`, avec une référence `CMD-…`.

Attention à la syntaxe JSON : guillemets droits, virgules entre les éléments, pas de virgule après le dernier élément. En cas d’erreur, GitHub permet de revenir à la version précédente (onglet « History »).

## Réservation : types de visite et options

Dans `config/site.config.json`, `booking.visits` liste les types de visite (famille, couple, groupe, enfants ou scolaire) et `booking.options` les options cochables (repas, dégustation, bassin : nourrir les poissons et pêche). Chaque option a un `id`, un `label` et un `hint` facultatif. Le modèle de message `booking.whatsappTemplate` peut reprendre `{options}`.
