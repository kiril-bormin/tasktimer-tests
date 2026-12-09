# Tests de TaskTimer

## Objectif

Je veux vérifier que les tâches sont bien enregistrées et que l’API refuse les données invalides. Je teste la liste, l’ajout, la modification, la suppression, les dates et l’interface. Le détail d’une tâche (`GET /api/tasks/:id`) est hors périmètre.

## Priorités

- **Haute.** La liste peut rester vide ou l’écran peut montrer un changement qui manque en base (B-01, B-03 à B-05). Une mauvaise saisie peut passer sans message (B-02, B-08).
- **Moyenne.** Une mauvaise date fausse l’historique (B-06).
- **Basse.** Les boutons en anglais et le style gênent la lecture (B-07).

[Anomalies du rapport](docs/Rapport.md#32-anomalies-observées-avant-les-tests-automatisés)

## Base de test

Je vais utiliser `mongodb-memory-server` pour lancer une base MongoDB temporaire appelée `tasktimer_test`. Elle est séparée de la base de démo. Je passe son adresse à l’API avec `MONGODB_URI`. Avant chaque cas API ou E2E, je vide la base. Si besoin, j’ajoute **T1** avec le titre « Lire le CDC », la priorité `medium` et une description vide.

## Ordre des tests

1. **Tests unitaires avec `node:test`.** Je teste un titre vide ou rempli d’espaces, les priorités `low`, `medium` et `high`, et une priorité invalide. Ces tests tournent sans base ni réseau.
2. **Tests API avec Supertest.** Je teste au moins trois cas (valide, invalide et ID inconnu). Je vérifie le code HTTP, la réponse et les données en base.
3. **Tests E2E avec Playwright.** Je vérifie qu’un ajout reste visible après rechargement et qu’un titre vide donne un message d’erreur. Je regarde aussi les libellés en français et le style.
4. **Performance avec `autocannon`.** Je fixe la charge et le seuil avant le test de `GET /api/tasks`. Je mesure les temps de réponse et les erreurs.
5. **Sécurité.** Je vérifie que l’API refuse une donnée invalide et que la base garde les mêmes données.

## Réussite

La liste affiche les données enregistrées. En cas d’erreur, un message s’affiche et ma saisie reste dans le formulaire. Après une modification, `createdAt` garde sa valeur et `updatedAt` change. Je garde les résultats avant correction, même les échecs, puis je refais les tests après.

## Plan de test

### Cas de test

Je note le résultat et la preuve après chaque essai. Les [traces du 25 novembre](docs/preuves/P-00-exploration.txt) servent de point de départ.

| ID et critère | Préparation et essai | Attendu | Observé | Statut | Preuve |
| --- | --- | --- | --- | --- | --- |
| U-01 · CR-2 | Tester `validateTaskPayload` sans base ni réseau, avec le titre `A` et `low`, `medium` et `high`. | Les trois priorités sont acceptées. | Les trois priorités sont acceptées. | Réussi | [P-06](docs/preuves/P-06-tests-unitaires.txt) |
| U-02 · CR-2, B-08 | Sans base ni réseau, partir de T1. Tester séparément un titre absent, vide ou rempli d’espaces, puis une priorité absente ou invalide. | Chaque cas est refusé. | Les cinq cas invalides sont acceptés. | Échec | [P-06](docs/preuves/P-06-tests-unitaires.txt) |
| API-01 · CR-1 | Faire `GET /api/tasks` sur la base vide, puis avec T1. | `200` et `[]` au début. Puis `200` et un tableau qui contient T1. | — | À faire | — |
| API-02 · CR-1, CR-2, CR-5, B-03 | Avec une base vide, faire `POST /api/tasks` avec le titre et la priorité de T1. Laisser la description absente. | `201`, le titre, la priorité, un ID MongoDB, une description vide et les dates du serveur. La tâche est en base. | — | À faire | — |
| API-03 · CR-1, CR-5, B-06 | Ajouter T1 avec des dates connues. Faire `PUT /api/tasks/:id` avec le titre « CDC relu » et `high`. | `200` avec la tâche modifiée. La base contient les nouvelles valeurs. `createdAt` reste identique et `updatedAt` avance. | — | À faire | — |
| API-04 · CR-1 | Ajouter T1. Faire `DELETE /api/tasks/:id` avec son ID, puis relire la liste. | `204` sans corps. T1 a disparu de la base et de la liste. | — | À faire | — |
| API-05 · Sécurité, CR-2, B-08 | Ajouter T1. Reprendre ses valeurs dans `POST` et `PUT` sur T1 avec un titre vide ou une priorité `2`. Changer un champ à la fois. | `400` avec `error` à chaque essai. Les données en base restent identiques. | — | À faire | — |
| API-06 · CR-1, A-08 | Ajouter T1. Essayer `PUT` et `DELETE` avec l’ID `abc`, puis avec un ObjectId valide absent de la base. Pour `PUT`, utiliser des données valides. | `400` pour `abc`. `404` pour l’ID inconnu. Chaque réponse contient `error` et la base garde les mêmes données. | — | À faire | — |
| API-07 · CR-4, A-09 | Avec T1 en base, envoyer un `POST` avec un JSON mal formé. | `400` avec `error`. La base garde les mêmes données. | — | À faire | — |
| API-08 · CR-4, A-09 | Simuler une erreur du service de test pendant `GET /api/tasks`. | `500` avec `error`. | — | À faire | — |
| E2E-01 · CR-1, B-01, B-03 | Avec T1 en base, ouvrir la page. Ajouter « Faire les tests » avec « Moyenne », puis recharger. | T1 s’affiche à l’ouverture. La nouvelle tâche apparaît après le succès de l’API et reste après rechargement. | — | À faire | — |
| E2E-02 · CR-1, B-04, B-05 | Avec T1 en base, modifier son titre et recharger. Dans un autre essai, supprimer T1 et recharger. | Le nouveau titre reste après rechargement. Une tâche supprimée reste absente. | — | À faire | — |
| E2E-03 · CR-2, CR-4, B-02 | Avec T1 en base, laisser le titre vide. Choisir « Moyenne », écrire une description et cliquer sur « Ajouter ». | Un message s’affiche. La description et la priorité restent saisies. La liste garde les mêmes tâches. | — | À faire | — |
| E2E-04 · CR-4, B-03 | Remplir le formulaire d’ajout avec un titre valide. Avec Playwright, simuler une réponse `500`, puis une coupure réseau dans un autre essai. | Un message s’affiche pour chaque erreur. La saisie et la liste restent comme avant l’envoi. | — | À faire | — |
| UI-01 · CR-3, CR-6, B-07 | Ouvrir la page dans Chromium et afficher une erreur dans le formulaire. | Bouton « + Ajouter une tâche » bleu `#007BFF`, survol `#0056b3`. Actions en bleu, priorités « Faible », « Moyenne », « Élevée » et libellés en français. Arial ou Roboto en 14 px, liste claire avec texte noir et contraste lisible. Message « Erreur : [message] » sous l’action, texte `#c1121f`, fond `#ffeef0`. | — | À faire | — |
| PERF-01 · CR-1 | Ajouter 100 tâches numérotées, priorité `medium`, description vide. En local, faire 100 appels `GET /api/tasks` avec 5 connexions en parallèle. | Toutes les réponses sont en `200`. Aucune erreur et `p95` à 250 ms ou moins. | — | À faire | — |

Le seuil de 250 ms est une cible pour une liste de 100 tâches sur un serveur local. Je le fixe avant le test et je note la machine, les versions et la sortie de `autocannon`.

### Lancement prévu

- Dans `backend`, je lance `npm run test:unit` avec `node:test`. Le fichier est `backend/tests/validation.test.js`.
- Pour l’API, je prévois `npm run test:api` avec Supertest.
- Dans `frontend`, je prévois `npm run test:e2e` avec Playwright et les scénarios dans `frontend/e2e/`. Je lance l’API avec `MONGODB_URI` de test, puis Vite.
- Pour la performance, je lance l’API de test sur le port 3000 et je prévois `npm run test:perf` pour lancer `autocannon -a 100 -c 5 http://127.0.0.1:3000/api/tasks`.
