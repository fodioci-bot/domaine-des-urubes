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
