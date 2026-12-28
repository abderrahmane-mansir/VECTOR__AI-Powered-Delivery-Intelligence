# VECTOR — Pilotage des livraisons à Casablanca

**Quelle livraison mérite un appel avant le passage du livreur ?** VECTOR permet à un responsable d’exploitation de suivre une flotte, de repérer les arrêts les plus risqués et de comparer deux scénarios au même instant.

Le tableau de bord simule une heure d’activité à Casablanca, avec **30 véhicules, 200 destinations et 3 centres de distribution fictifs**. Les rues et l’imagerie satellite sont réelles. Les conducteurs, les horaires, le trafic et les résultats de livraison sont simulés.

Projet de fin d’études indépendant inspiré d’un défi logistique de La Voie Express, groupe H&S Maroc. Aucune donnée interne ni connexion aux systèmes de l’entreprise.

> **État de l’IA** — VECTOR illustre un cas d’usage de l’apprentissage automatique, la prédiction d’échec au premier passage. La version actuelle utilise des formules déterministes et des règles métier. Elle ne contient aucun modèle entraîné. Les pourcentages affichés servent à la démonstration et ne mesurent aucune performance réelle.

## Démarrage rapide

Prérequis recommandés — Node.js 22.12 ou plus récent et npm. Depuis la racine du dépôt, exécuter les commandes suivantes.

```sh
npm ci
npm run dev
```

Ouvrir l’adresse affichée par Vite, généralement [localhost:5173](http://localhost:5173). Les données cartographiques et les itinéraires sont inclus. La démonstration fonctionne dans le navigateur sans clé, serveur applicatif, compte, base de données ou installation Python.

## Démonstration en deux minutes

1. **Mettre la simulation en pause** au début, vers 09 h 23. L’écran présente les véhicules actifs, les arrêts déjà effectués et les prochaines destinations.
2. **Ouvrir Alertes**, puis sélectionner **L-1048**. La fiche de la tournée V-007 affiche un risque de 94 %, une adresse incomplète et un retard estimé de 27 minutes.
3. **Cliquer sur Simuler la recommandation**. La fiche indique désormais 31 % et 10 minutes. L’arrêt disparaît des alertes puisque son score est passé sous 50 %.
4. **Basculer de Assistée par IA à Standard** sans déplacer le curseur. Le risque initial réapparaît. Revenir au mode assisté pour retrouver l’intervention.
5. **Suivre le véhicule** depuis la fiche, puis reprendre la lecture. Déplacer la carte interrompt le suivi. Réinitialiser la démonstration efface les interventions et revient à 09 h 23 min 40 s.

Le mode assisté démarre sans intervention. Les deux scénarios sont donc identiques jusqu’à la première action. Aucun message n’est envoyé au client et aucun créneau réel n’est modifié. Même dans la simulation, l’intervention conserve le tracé et l’heure d’arrivée initiale.

## Où intervient l’IA dans VECTOR ?

| Fonction | Fonctionnement actuel | Domaine |
| --- | --- | --- |
| Risque d’échec | Une formule associe un score reproductible à chaque identifiant de livraison. | Simulation d’une classification binaire |
| Priorité des alertes | Les arrêts à venir sont filtrés par seuil puis classés par score décroissant. | Règles métier |
| Facteurs de risque | Confirmation, qualité de l’adresse, retard et trafic sont déduits du scénario. | Génération de données synthétiques |
| Recommandation | Un texte prédéfini propose de confirmer la disponibilité et de reprogrammer, ou de conserver le créneau. | Aide à la décision par règles |
| Comparaison des scénarios | Une intervention applique un coefficient fixe au score de l’arrêt sélectionné. | Simulation d’hypothèse |
| Zones à risque et graphiques | Les scores sont regroupés dans l’espace ou dans le temps. | Analyse descriptive et visualisation |
| Calcul des itinéraires | A* cherche un chemin sur un graphe routier pondéré entre deux arrêts successifs. | Recherche heuristique classique, sans apprentissage |
| Position et arrivée | Le navigateur interpole la position sur un chemin précalculé selon une durée synthétique. | Simulation géographique |

### Comment lire un score

Dans [prediction.ts](src/prediction.ts), `predict(id)` reçoit uniquement l’indice interne de la livraison. [data.ts](src/data.ts) calcule le score de base au chargement. Le même indice produit toujours le même score.

Dans [geo.ts](src/geo.ts), `facts()` et `delay()` utilisent ensuite le score et l’état du scénario pour remplir la fiche. **Le sens du calcul est important**. Le système produit d’abord le score, puis les facteurs affichés. Une adresse incomplète ne constitue donc pas une explication apprise du risque.

Dans [simulation.ts](src/simulation.ts), `score()` applique la règle suivante uniquement aux livraisons ayant reçu une intervention en mode assisté.

```ts
Math.round(d.risk * 0.33)
```

Pour L-1048, le calcul donne `Math.round(94 × 0,33) = 31`. La baisse de **63 points** est une hypothèse imposée par le programme. Elle ne prouve pas qu’un appel réduirait effectivement le risque de cette quantité. Répéter le changement de mode ne cumule pas les réductions.

## Lecture des indicateurs

| Indicateur | Calcul dans la démonstration |
| --- | --- |
| Actifs et inactifs | Un véhicule est actif jusqu’à la fin de sa tournée. Les filtres de la flotte modifient ces compteurs. |
| À risque et critiques | Parmi les arrêts à venir, les scores ≥ 50 % déclenchent une alerte. Les scores ≥ 75 % sont critiques. |
| Volume de livraisons | Nombre d’arrêts dont l’heure prévue est passée, succès et échecs simulés confondus. La courbe compte les arrêts sur des fenêtres de cinq minutes. |
| Réussite au premier passage | Part des arrêts passés dont le score est strictement inférieur à 82 %. Ce seuil sert à fabriquer un résultat fictif. |
| Prévision glissante | Pour chaque instant du graphique, 100 moins le score moyen des arrêts prévus dans les 210 secondes suivantes. Si la fenêtre est vide, le graphique reprend le taux de réussite courant. |
| Retard moyen | Moyenne des retards non nuls estimés pour le prochain arrêt de chaque tournée. Les barres représentent les tournées individuelles. |

Les alertes et les indicateurs globaux couvrent toute la flotte. Une intervention peut donc retirer immédiatement une alerte sans modifier le volume. Le taux de réussite ne prend cet arrêt en compte qu’à son heure de passage.

La simulation couvre 09 h à 10 h. À vitesse 1×, une seconde réelle représente huit secondes simulées. Déplacer le curseur met la lecture en pause. Les interventions restent en mémoire quand on remonte le temps. Un onglet masqué suspend l’animation et la préférence système de réduction des animations entraîne un démarrage en pause.

## Comment intégrer un modèle de machine learning ?

La première évolution proposée est une **régression logistique entraînée hors ligne**. Elle permettrait d’estimer le risque d’échec avant le premier passage et de conserver une application sans serveur. Les étapes ci-dessous décrivent un travail futur.

### 1. Définir le résultat à prédire

Choisir un instant de décision commun, par exemple le départ du centre. Chaque ligne de l’historique représente une livraison. La cible vaut `1` si le premier passage a échoué et `0` si le colis a été remis. Documenter le traitement des annulations et des résultats inconnus.

| Donnée candidate | Condition d’utilisation |
| --- | --- |
| Confirmation du client | Utiliser le dernier état enregistré avant le départ. |
| Complétude de l’adresse | Vérifier les champs disponibles à cet instant. |
| Distance prévue et rang dans la tournée | Utiliser le plan de départ, avant toute réorganisation ultérieure. |
| Marge avant la fin du créneau | Calculer la marge avec l’estimation disponible au départ. |

Utiliser un historique autorisé et anonymisé. **Ne pas entraîner le modèle sur les résultats générés par VECTOR.** Le seuil de 82 % et les facteurs dérivés du score créeraient une évaluation circulaire. Exclure aussi les identifiants, l’heure réelle de remise et les motifs d’échec renseignés après le passage.

### 2. Entraîner et valider hors ligne

- Séparer les tournées par date. Réserver les périodes les plus récentes au test et conserver une période intermédiaire pour la validation.
- Ajuster sur les seules données d’entraînement le remplacement des valeurs manquantes, la standardisation et la régression logistique.
- Comparer le modèle à une référence simple, par exemple le taux d’échec historique. Pour une équipe pouvant effectuer 20 appels, mesurer combien des 20 livraisons prioritaires ont réellement échoué et quelle part des échecs elles représentent.
- Vérifier la calibration sur des cas indépendants. Parmi les livraisons évaluées autour de 30 %, la proportion d’échecs observée devrait être proche de 30 %. Compléter cette analyse par le score de Brier.
- Choisir le seuil d’alerte sur la validation selon la capacité de traitement. Mesurer ensuite les résultats sur le test conservé à part.

### 3. Intégrer le modèle dans le navigateur

1. Exporter en JSON la version du modèle, l’ordre et les unités des variables, les médianes, les moyennes, les échelles, les coefficients et la constante de la classe « échec ».
2. Dans [data.ts](src/data.ts), fournir les variables disponibles à l’instant de décision. Dans [prediction.ts](src/prediction.ts), remplacer `predict(id)` par une fonction typée qui reçoit ces variables.
3. Reproduire le prétraitement à l’identique. Après imputation, calculer `z[i] = (x[i] - moyenne[i]) / échelle[i]` avec une échelle de 1 pour une variable constante. Calculer ensuite `logit = constante + Σ(coefficient[i] × z[i])` et `p = 1 / (1 + exp(-logit))`.
4. Comparer les probabilités avant arrondi entre Python et TypeScript sur des cas de référence, y compris avec des données manquantes. Convertir en pourcentage pour l’interface.
5. Dans [main.tsx](src/main.tsx), calculer la réussite à partir du résultat observé. Dans [geo.ts](src/geo.ts), afficher les données réellement disponibles au moment de la prédiction.

**Prédire un échec et mesurer l’effet d’une intervention sont deux questions différentes.** Pour remplacer le coefficient de 0,33, il faudrait enregistrer les actions et les résultats, puis comparer des groupes comparables avec et sans intervention, idéalement dans une expérimentation contrôlée.

## Architecture du projet

| Fichiers | Responsabilité |
| --- | --- |
| [scripts/prepare.py](scripts/prepare.py), [scripts/tiles.mjs](scripts/tiles.mjs), [scripts/basemap.py](scripts/basemap.py) | Préparer les itinéraires et les fonds de carte avant le déploiement. |
| [public/routes.json](public/routes.json), [src/data.ts](src/data.ts) | Charger les chemins et calculer les distances, les horaires et les positions. |
| [src/prediction.ts](src/prediction.ts), [src/simulation.ts](src/simulation.ts) | Générer le score initial, gérer les interventions, les filtres et l’horloge avec Zustand. |
| [src/Map.tsx](src/Map.tsx), [src/gpu.ts](src/gpu.ts), [src/layers.ts](src/layers.ts), [src/flat.ts](src/flat.ts) | Afficher la carte avec MapLibre et deck.gl ou basculer vers Leaflet et Canvas 2D si WebGL 2 est absent ou perdu. |
| [src/main.tsx](src/main.tsx), [src/Chart.tsx](src/Chart.tsx), [src/Vehicle.tsx](src/Vehicle.tsx) | Présenter les indicateurs, les graphiques ECharts et les véhicules en React et TypeScript. |

Les positions sont animées indépendamment des mises à jour de React. Les deux moteurs cartographiques partagent les données et le scénario. Les bâtiments en relief sont réservés à la vue WebGL.

## Compilation, tests et déploiement

```sh
npm run build
npm run preview
```

Garder le serveur de prévisualisation ouvert sur le port 4173. Dans un second terminal, exécuter les commandes suivantes.

```sh
npx playwright install chromium
npm test
npm test -- --gpu
```

Pour réutiliser Microsoft Edge installé localement, définir `$env:BROWSER_CHANNEL='msedge'` dans PowerShell avant les tests et omettre l’installation de Chromium.

Le [test Playwright](scripts/test.mjs) contrôle les données et les interactions sans WebGL à 390 × 844, 1366 × 768, 1440 × 900 et 1920 × 1080 pixels. L’option `--gpu` vérifie le rendu WebGL puis provoque une perte de contexte pour tester la reprise en 2D. Ces tests vérifient le logiciel, sans évaluer de modèle statistique.

Sur Vercel, importer la racine du dépôt avec le préréglage **Vite**, la commande `npm run build` et le répertoire de sortie `dist`. Servir le site à la racine du domaine.

## Cartographie et licences

### Imagerie satellite

Sans configuration, le site affiche le fichier local `public/casablanca.jpg`. Contains modified Copernicus Sentinel data 2025. Source [Sentinel-2 L2A du 8 août 2025](https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/29/S/PT/2025/8/S2C_29SPT_20250808_0_L2A/TCI.tif), scène S2C_29SPT_20250808_0_L2A, résolution native de 10 m. [Licence Sentinel](https://ewds.climate.copernicus.eu/licences/ec-sentinel). Pour recréer les deux rasters locaux depuis cette scène et les fichiers GeoJSON, installer rasterio et numpy puis exécuter `python scripts/basemap.py TCI.tif`.

Pour utiliser [MapTiler Satellite](https://docs.maptiler.com/cloud/api/tiles/), copier `.env.example` vers `.env.local` et renseigner `VITE_MAPTILER_KEY`. Sur Vercel, définir cette variable dans les environnements voulus et reconstruire le site. Les variables Vite sont visibles dans le navigateur. Utiliser une clé publique dédiée, restreinte aux origines de production et de développement autorisées. Vérifier les quotas et les obligations d’attribution du forfait. En cas d’erreur de tuile, le fond Sentinel reste disponible. Le sélecteur permet aussi de consulter la voirie locale.

### Voirie, bâtiments et itinéraires

Géométrie © [contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright), via [Geofabrik](https://download.geofabrik.de/africa/morocco.html), extrait Maroc du 27 décembre 2026. Les bases dérivées [voirie](public/city.geojson), [bâtiments](public/buildings.geojson) et [tournées](public/routes.json) sont distribuées sous [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Conserver la mention sur la carte et cette attribution. Les fichiers sont servis tels quels par le site. Les noms de quartiers sont des repères approximatifs.

La génération est facultative. Placer l’extrait au format PBF sous `casa.osm.pbf` à la racine. Dans un environnement Python 3.11, installer `pip install osmium==4.4.0 networkx==3.6.1` puis exécuter `python scripts/prepare.py` puis `npm run tiles` pour régénérer les tuiles vectorielles locales. Le graphe orienté utilise les sens uniques et une pénalité de distance sur les voies locales. A* relie les arrêts avec une graine fixe. Les restrictions complexes de virage et les temps de service sont ignorés. Ces parcours sont réservés à la simulation.

Les hauteurs de bâtiments sont fictives. Les icônes sélectionnées proviennent de Hugeicons Free 4.5.2, sous [licence MIT](public/hugeicons-license.txt).
