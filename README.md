# MOTORY — Black Edition 🖤💙

Carnet d'entretien **voitures et motos**, privé et sans serveur permanent. Interface noire et bleu électrique, responsive PC / tablette / téléphone.

## Démarrage dans PhpStorm

1. Décompresser le ZIP puis ouvrir le dossier `motory` dans PhpStorm.
2. Démarrer un serveur HTTP local depuis le dossier (par exemple `python -m http.server 8000`), puis ouvrir `http://localhost:8000`. Le serveur n'est nécessaire **que pendant le développement**.
3. Ajouter tes véhicules dans l'application : aucun véhicule n'est préchargé.

## Publication GitHub Pages

Publier le **contenu** du dossier sur la branche GitHub Pages, avec `index.html` à la racine du dépôt (Settings → Pages → Deploy from a branch). Aucun serveur PHP ni Supabase requis. Ne jamais committer de sauvegardes personnelles, factures ou photos privées dans le dépôt.

## Fonctions V1

- Garage multivéhicule (voiture / moto), photos personnelles compressées
- Historique d'entretien et kilométrages
- Réparations à faire / terminées
- Dépenses et graphiques simples
- Documents PDF/images jusqu'à 5 Mo, stockés localement
- Export/import **JSON** (inclut les documents)
- Interface responsive et PWA installable

## Confidentialité et limites

Les données sont conservées dans **IndexedDB**, propre à chaque navigateur/appareil et à l'origine du site. Elles ne sont pas publiées sur GitHub. Aucune synchronisation entre appareils. Les sauvegardes JSON **ne sont pas chiffrées** : garde-les dans un endroit privé. Une suppression des données du site efface le garage local. Les quotas de stockage varient selon le navigateur et l'appareil. Exporter régulièrement. Les images des véhicules ne sont pas incluses dans le code de l'application : tu les ajoutes toi-même.

Les polices Inter et Barlow Condensed sont chargées depuis Google Fonts si Internet est disponible ; des polices de secours sont prévues hors connexion. Les données de démonstration ne sont pas incluses.
