# TaskTimer

Kiril Bormin, CID3B

25.11.2026 - 23.12.2026

Dimitrios Lymberis

## Sommaire

[Introduction](#1-introduction-et-contexte), [Installation](#2-mise-en-place-de-lenvironnement), [Anomalies](#3-analyse-initiale-de-lapplication), [Concept](#4-concept-de-test), [Plan de test](#5-stratégie-et-plan-de-test)

[Commandes](#61-commandes), [Résultats](#7-résultats-et-analyse), [Corrections](#8-corrections-et-vérification), [Bilan](#9-conclusion-et-bilan), [Annexes](#10-annexes)

## 1. Introduction et contexte

Dans cette première partie, je présente le contexte du projet, le travail demandé et le déroulement suivi.

DevFactory m’a demandé de tester TaskTimer, une application web de gestion de tâches.

J’ai commencé par découvrir l’application et vérifier son démarrage. J’ai ensuite noté les problèmes, écrit les tests et corrigé les bugs.

### 1.1 Planification

Je résume ici les dates clés et les grandes étapes réalisées au fil du projet.

Le 25.11, j’ai installé le projet et relevé les premiers bugs. Le 09.12, j’ai préparé le plan et lancé les tests unitaires. Le 11.12, j’ai testé l’API et l’interface sur la version de départ, puis j’ai relancé les tests après les corrections. Le 16.12, j’ai ajouté le test E2E avec navigateur visible (`E2E-05`) et détaillé l’utilisation de la base de données et des fixtures dans le rapport. Le 17.12, j’ai ajouté les textes d’introduction sous chaque titre du rapport. [Journal de travail](Journal-de-Travail_BorminKiril.xlsx), [P-00][p00], [P-06][p06], [P-10][p10], [P-11][p11]

## 2. Mise en place de l’environnement

Cette partie explique les outils utilisés, comment installer et démarrer le projet, ainsi que les premiers problèmes rencontrés au lancement.

Pour les premiers essais, j’ai utilisé Windows, Node.js 24.18.0 et npm 11.16.0. Le frontend utilise Vue et Vite. Le backend utilise Express, Mongoose et MongoDB.

Pour lancer le projet, j’installe d’abord les dépendances avec `npm ci` dans les dossiers backend et frontend. Je copie `backend/.env.example` en `backend/.env`, je démarre MongoDB et je lance `npm run dev` dans les deux dossiers.

Au début, le frontend répondait sur le port 5173 avec un code 200. Le backend ne démarrait pas parce que MongoDB refusait la connexion sur le port 27017 (ECONNREFUSED). Avec une base temporaire, j’ai pu lancer l’API sur le port 3000 et l’interface sur le port 5174. [P-00][p00]

### 2.1 Connexion à MongoDB

Je détaille ici la connexion entre le backend et MongoDB, les vérifications faites et ma méthode pour diagnostiquer un problème d’accès à la base.

Pour le lancement normal, le fichier `.env` du backend contient MONGODB_URI. L’exemple pointe vers la base tasktimer sur 127.0.0.1:27017. Pour vérifier le démarrage, je lance MongoDB sur mon poste avec mongodb-memory-server, sans Docker ni mot de passe. Je donne à l’API l’adresse de la base temporaire tasktimer_test avec MONGODB_URI. J’arrête cette base à la fin de l’essai.

Le 25.11, l’API a affiché « [MongoDB] connected ». J’ai appelé `GET /api/tasks` directement sur le port 3000 avec une base vide. J’ai reçu 200 avec le tableau vide `[]`. [P-00][p00]

Le 11.12, j’ai refait la vérification après correction sous Fedora, avec Node.js 22.23.1 et MongoDB 7.0.24. MongoDB a répondu au ping avec ok=1. L’appel direct et l’appel depuis Chromium via Vite ont tous les deux donné 200 avec `[]`. La page affichait « Aucune tâche ». J’ai aussi vérifié un ajout, une modification et une suppression dans MongoDB. [P-12][p12], [P-13][p13]

Si je reçois 200 avec un message d’erreur, je vérifie d’abord que MongoDB répond et que je peux lire la collection tasks. Je teste ensuite l’URL directe de l’API, puis l’appel depuis le navigateur. Si l’appel direct échoue aussi, je regarde le message du backend. S’il réussit, je vérifie l’adresse utilisée par Vite.

## 3. Analyse initiale de l’application

Dans cette partie, je présente le fonctionnement de l’application de départ et les bugs repérés avant d’écrire les tests automatisés.

### 3.1 Description des composants et exploration de l’UI et de l’API

Je décris ici comment l’interface, l’API et MongoDB communiquent, ainsi que ma méthode pour observer chaque action.

L’interface utilise `/api/tasks` pour gérer les tâches dans MongoDB. L’API peut afficher la liste, ajouter une tâche, la modifier ou la supprimer.

J’ai comparé trois choses pendant les essais dans le navigateur. Je regarde l’action à l’écran, la requête dans le réseau et la liste renvoyée par l’API. Après correction, j’ai aussi lu directement la collection tasks après chaque action. [P-00][p00], [P-12][p12]

### 3.2 Anomalies observées avant les tests automatisés

Je liste ici les bugs trouvés lors de mes premiers essais manuels dans le navigateur et sur l’API, avec leur gravité et la façon de les reproduire.

Essais du 25.11.2026 sur da87f4c, avec une base de test.

| ID / critère | Essai | Attendu | Observé | Gravité / priorité | Preuve |
| --- | --- | --- | --- | --- | --- |
| B-01 (CR-1) | Recharger avec une tâche en base | Tâche affichée | Liste vide | Élevée / haute | [P-01][p01] |
| B-02 (CR-2, CR-4) | Cliquer sur « Create » sans titre, priorité moyenne | Erreur visible, liste inchangée | POST 500, ligne vide, aucun ajout en base | Moyenne / haute | [P-02][p02] |
| B-03 (CR-1, CR-2, CR-4) | Ajouter « Preparer le rapport », priorité moyenne | Tâche enregistrée | POST 500, tâche visible mais absente en base | Élevée / haute | [P-03][p03] |
| B-04 (CR-1, CR-4) | Après B-02 et B-03, saisir « Titre modifie » et cliquer sur « Save » | Nouveau titre enregistré | PUT /api/tasks/2, code 400. Seul l’écran change. | Élevée / haute | [P-04][p04] |
| B-05 (CR-1, CR-4) | Cliquer sur « Delete » sur la tâche de référence, puis recharger la liste | Tâche supprimée | GET sur l’ID, code 200. La tâche revient. | Élevée / haute | [P-05][p05] |
| B-06 (CR-5) | Modifier par l’API, priorité 3 | Seule updatedAt change | createdAt change | Moyenne / moyenne | [P-00][p00] |
| B-07 (CR-3, CR-6) | Vérifier le bouton d’ajout | Bleu, en français | Vert, en anglais | Faible / basse | [P-01][p01] |
| B-08 (CR-2) | Envoyer un titre vide à l’API, priorité 2 | 400, base vide | 201, tâche créée | Élevée / haute | [P-00][p00] |

Pour refaire ces essais, je pars d’une base vide puis je crée « Tache de reference » par l’API avec la priorité 2, acceptée par l’ancienne version. Pour B-01, je recharge avec cette tâche en base. Pour B-02 et B-03, je lance les deux ajouts séparément. Les deux POST renvoient « create failed » et la liste côté API contient toujours seulement la tâche de référence. [P-00][p00] (lignes 13 à 38)

Pour B-04, le bouton « Save » envoie le numéro de la ligne à la place de l’ID MongoDB. L’API répond « invalid task id ». L’écran affiche « Titre modifie » mais la tâche enregistrée s’appelle toujours « Tache de reference » d’après la liste renvoyée par l’API. Pour B-05, le clic sur « Delete » enlève la ligne à l’écran. Un nouvel appel à la liste renvoie encore la tâche. [P-00][p00] (lignes 39 à 51)

Pour B-06, j’ai essayé de modifier la tâche avec l’API. Avec la priorité 3, le PUT a répondu 200. La date de création a changé et la date de modification est restée pareille. [P-00][p00] (lignes 52 à 53)

J’ai mis une gravité élevée quand une action importante ne marche pas ou que la base reçoit des données fausses. J’ai mis ces bugs en priorité haute, car l’utilisateur peut perdre un changement ou croire qu’il est enregistré. Le problème de date est de gravité moyenne et de priorité moyenne, car la tâche reste utilisable. Le style du bouton est de gravité faible et de priorité basse. Après le démarrage avec la base temporaire, j’ai pu continuer les tests malgré ces bugs.

### 3.3 Hypothèses vérifiées avec les tests API

Cette sous-partie présente deux autres anomalies repérées dans le code backend et vérifiées ensuite avec les tests API.

En lisant le code, j’ai noté deux problèmes possibles. Les tests du 11.12.2026 les ont confirmés sur bd04726. [P-07][p07]

| ID / critère | Essai | Attendu | Observé | Gravité / priorité |
| --- | --- | --- | --- | --- |
| B-09 (CR-1) | PUT avec un ID valide absent de la base (API-06) | 404 | 500 | Moyenne / haute |
| B-09 (CR-1) | DELETE avec un ID valide absent de la base (API-06) | 404 | 204 | Moyenne / haute |
| B-10 (CR-4) | POST avec un JSON incomplet (API-07) | 400 | 200 avec une réponse d’erreur | Élevée / haute |
| B-10 (CR-4) | GET avec une panne de lecture simulée (API-08) | 500 | 200 avec une réponse d’erreur | Élevée / haute |

Avec un ID mal formé comme abc, PUT et DELETE donnaient déjà 400. Le bug B-09 concerne seulement les ID valides qui ne sont pas dans la base. [P-07][p07], [P-10][p10]

## 4. Concept de test

Dans cette partie, je définis ce qui est testé, ce qui est laissé de côté et les critères pour considérer que les corrections sont bonnes.

Je vérifie que la liste s’affiche et que les ajouts, les modifications et les suppressions sont bien enregistrés. Je regarde aussi les dates, les messages d’erreur et les textes en français. La route `GET /api/tasks/:id` est hors du plan.

Pour réussir, la liste doit montrer ce qui est enregistré dans MongoDB. Si une action échoue, un message doit s’afficher. La saisie doit rester dans le formulaire et la liste doit rester comme avant.

Je lance les tests quand la base de test répond, que la liste renvoie un tableau et que la page s’ouvre. Je considère les corrections vérifiées quand les tests passent, que les données invalides ne changent rien en base et que le p95 ne dépasse pas 250 ms.

## 5. Stratégie et plan de test

Cette partie explique comment j’ai organisé mes tests : l’ordre choisi selon les risques, la gestion de la base de données et des fixtures, puis le détail des cas de test.

### 5.1 Risques et ordre des tests

Je classe ici les principaux risques par priorité et j’explique dans quel ordre j’ai lancé les différentes séries de tests.

| Priorité | Risque | Bugs |
| --- | --- | --- |
| Haute | Tâche manquante ou changement affiché sans être enregistré | B-01 à B-05 |
| Haute | Saisie invalide enregistrée ou erreur cachée par l’API | B-08 à B-10 |
| Moyenne | Date de création fausse | B-06 |
| Basse | Textes en anglais et interface moins claire | B-07 |

Je commence par les tests unitaires, puis je teste l’API et l’interface. Je termine par le test de performance. Le test de sécurité est dans les tests API. Je vérifie que les saisies invalides sont refusées et que la base ne change pas.

### 5.2 Base de données et fixtures de test

Ici, je décris comment la base de données est isolée pendant les tests et quelles données de départ (fixtures) permettent de garder des essais reproductibles.

#### Utilisation de la base de données lors des tests

Chaque niveau de test utilise la base de données différemment afin d’isoler les essais et de ne jamais modifier la base de démonstration définie dans `backend/.env` (`tasktimer`) :

- **Tests unitaires ([validation.test.js](../backend/tests/validation.test.js)) :** aucune base de données ni serveur HTTP. La fonction `validateTaskPayload` est exécutée directement en mémoire.
- **Tests d’intégration API ([api.test.js](../backend/tests/api.test.js)) :** au démarrage de la suite (`before`), `startTestDatabase()` démarre une instance dédiée de `mongodb-memory-server` sur un port libre avec la base `tasktimer_test`, puis y connecte Mongoose. Avant chaque test (`beforeEach`), `resetTasks()` vide la collection `tasks` (`Task.collection.deleteMany({})`) pour garantir l’indépendance entre les cas. En plus du code HTTP et du JSON renvoyé, les tests relisent directement MongoDB avec `storedTasks()` (`Task.collection.find()`) pour vérifier la persistance réelle (ou l’absence d’écriture lors d’une requête rejetée dans `API-05`, `API-06` et `API-07`). En fin de suite (`after`), Mongoose est déconnecté et MongoDB en mémoire est arrêté.
- **Tests E2E navigateur ([tasks.spec.js](../frontend/e2e/tasks.spec.js) et [headed.spec.js](../frontend/e2e/headed.spec.js)) :** Playwright démarre automatiquement le serveur de test [serve-e2e.js](../backend/tests/serve-e2e.js) (sur `127.0.0.1:43100`), qui lance sa propre instance `mongodb-memory-server` (`tasktimer_test`). Avant chaque scénario (`test.beforeEach`), Playwright appelle `POST /__test/reset` : cette route, exposée uniquement par `serve-e2e.js` en local et absente de `src/server.js`, vide la collection puis réinsère la tâche de référence `T1`. Les tests rechargent ensuite la page (`page.reload()`) pour vérifier que l’état affiché provient bien de MongoDB. À la fin de la suite, Playwright arrête `serve-e2e.js` (`SIGTERM`), qui ferme la base temporaire.
- **Test de performance ([performance.js](../backend/tests/performance.js)) :** démarre sa propre instance `mongodb-memory-server` (`tasktimer_test`), insère 100 tâches, exécute les 100 requêtes `GET /api/tasks`, puis arrête le serveur et la base dans le bloc `finally`.

#### Fixtures de test

Les **fixtures** regroupent les données de départ prédéfinies et les fonctions d’initialisation qui placent l’application dans un état connu et reproductible avant chaque test :

| Fixture / mécanisme | Fichier | Rôle dans les tests |
| --- | --- | --- |
| `referenceTask` (`T1`) | [database.js](../backend/tests/support/database.js) | Tâche de référence : titre « Lire le CDC », priorité `medium`, description vide, `createdAt` et `updatedAt` fixées à `2026-11-25T10:00:00Z`. Les dates connues permettent de vérifier que `createdAt` reste inchangée lors d’un `PUT` (`API-03`, `API-09`) et que le serveur ignore les dates client (`API-02`). |
| `startTestDatabase()`, `resetTasks()`, `seedTask(fields)` | [database.js](../backend/tests/support/database.js) | Préparent la base isolée, vident `tasks` et insèrent `T1` avec des surcharges ciblées selon le cas (par exemple `{ description: 'Ancienne description' }` dans `API-03`, ou `{ priority: 2 }` pour simuler une ancienne donnée en base dans `API-09`). |
| Jeux de payloads (`validPayload`, `invalidCases`, table `API-05`) | [validation.test.js](../backend/tests/validation.test.js), [api.test.js](../backend/tests/api.test.js) | Fournissent les entrées valides et invalides (titre absent/vide/espaces, priorité absente ou numérique, description non textuelle) pour les tests unitaires et de sécurité API. |
| Fixtures Playwright (`page`, `request`) + `POST /__test/reset` | [tasks.spec.js](../frontend/e2e/tasks.spec.js), [headed.spec.js](../frontend/e2e/headed.spec.js), [serve-e2e.js](../backend/tests/serve-e2e.js) | Playwright crée une page isolée (`page`) et un client HTTP (`request`) par test ; `beforeEach` réinitialise la base exactement sur `{ T1 }` avant chaque scénario. |
| Jeu de 100 tâches (`Tâche 1` à `Tâche 100`) | [performance.js](../backend/tests/performance.js) | Généré à partir de `referenceTask` pour mesurer `GET /api/tasks` sur un volume réaliste et reproductible (`PERF-01`). |

### 5.3 Cas de test

Les tableaux suivants regroupent tous les cas de test prévus par niveau, avec le résultat attendu et ce qui a été observé avant puis après les corrections.

#### Tests unitaires

Ces cas testent uniquement la validation des tâches en mémoire, sans base de données ni serveur HTTP.

| ID | Essai | Attendu | Avant | Après | Preuves |
| --- | --- | --- | --- | --- | --- |
| U-01 (CR-2) | Titre A, priorités low, medium et high | Trois priorités acceptées | 3 sur 3 | 3 sur 3 | [P-06][p06], [P-10][p10] |
| U-02 (CR-2, B-08) | Titre absent, vide ou avec seulement des espaces, priorité absente ou en chiffre | Cinq saisies refusées | 0 sur 5 | 5 sur 5 | [P-06][p06], [P-10][p10] |

#### Tests API

Ces cas vérifient les routes de l’API, les codes HTTP, le refus des saisies invalides et l’état réel dans MongoDB.

| ID | Essai | Attendu | Avant | Après | Preuves |
| --- | --- | --- | --- | --- | --- |
| API-01 (CR-1) | `GET /api/tasks`, base vide puis avec T1 | 200 avec `[]`, puis 200 avec T1 | Réussi | Réussi | [P-07][p07], [P-10][p10] |
| API-02 (CR-1, CR-2, CR-5, B-03) | POST de T1 sans description, avec dates client | 201, ID MongoDB, description vide et dates serveur en base | 500 | Réussi | [P-07][p07], [P-10][p10] |
| API-03 (CR-1, CR-5, B-06) | PUT sur T1, nouveau titre, priorité high, dates client, sans description | 200, titre et priorité changés, description vide. Seule updatedAt change. | 500. Avec une priorité en chiffre, createdAt changeait. | Réussi | [P-00][p00], [P-07][p07], [P-10][p10] |
| API-04 (CR-1) | DELETE de T1, puis relire la liste | 204 sans contenu, T1 supprimée en base | Réussi | Réussi | [P-07][p07], [P-10][p10] |
| API-05 (CR-2, B-08) | POST et PUT avec un titre vide, une priorité en chiffre ou une description non textuelle | 400 avec error, base inchangée | 0 sur 6. Priorité en chiffre enregistrée. | 6 sur 6 | [P-07][p07], [P-10][p10] |
| API-06 (CR-1, B-09) | PUT avec données valides et DELETE, avec abc puis un ID inconnu | 400 pour abc, 404 pour l’ID inconnu, base inchangée | 2 sur 4. Code 500 ou 204 pour l’ID inconnu. | 4 sur 4 | [P-07][p07], [P-10][p10] |
| API-07 (CR-4, B-10) | POST avec un JSON incomplet et T1 en base | 400 avec error, base inchangée | 200 | Réussi | [P-07][p07], [P-10][p10] |
| API-08 (CR-4, B-10) | Panne MongoDB simulée pendant `GET /api/tasks` | 500 avec error | 200 | Réussi | [P-07][p07], [P-10][p10] |
| API-09 (CR-1, CR-2) | Lire une ancienne tâche avec la priorité 2, puis passer à medium | medium affiché et enregistré, createdAt gardée | 2 dans la liste | Réussi | [P-07][p07], [P-10][p10] |

#### Tests navigateur et performance

Ces cas vérifient le parcours complet dans Chromium, l’affichage de l’interface et le temps de réponse de l’API sous charge.

| ID | Essai | Attendu | Avant | Après | Preuves |
| --- | --- | --- | --- | --- | --- |
| E2E-01 (CR-1, B-01, B-03) | Ouvrir avec T1, ajouter « Faire les tests » en priorité moyenne et recharger | T1 visible au départ, ajout gardé après rechargement | T1 absente au départ | Réussi | [P-08][p08], [P-11][p11] |
| E2E-02 (CR-1, B-04, B-05) | Modifier puis supprimer T1. Recharger après chaque action. | Nouveau titre gardé, tâche supprimée après rechargement | Liste vide au départ | Réussi | [P-00][p00], [P-08][p08], [P-11][p11] |
| E2E-03 (CR-2, CR-4, B-02) | Ajouter sans titre, priorité « Élevée » et description remplie | Erreur visible, description, priorité et liste gardées | Aucun message | Réussi | [P-08][p08], [P-11][p11] |
| E2E-04 (CR-4, B-03) | Ajout avec 500 puis coupure réseau, tous deux simulés | Erreur visible, champs et liste gardés | 0 sur 2 | 2 sur 2 | [P-08][p08], [P-11][p11] |
| E2E-05 (CR-1, CR-3) | Parcours complet dans un navigateur Chromium visible (`headless: false`, `slowMo: 250 ms`) : ajout, rechargement, modification, rechargement, suppression et rechargement | Ajout, modification et suppression visibles en direct et conservés après chaque rechargement ; seule T1 reste à la fin | — (ajouté après correction) | Réussi | [P-11][p11] |
| UI-01 (CR-3, CR-6, B-07) | Vérifier la page et une erreur de saisie dans Chromium | Français, Arial/Roboto 14 px, noir sur fond clair. Bouton « + Ajouter une tâche » #007BFF, survol #0056b3. Erreur sous le bouton #c1121f sur #ffeef0. | Bouton vert, texte en anglais | Réussi | [P-01][p01], [P-08][p08], [P-11][p11] |
| PERF-01 (CR-1) | 100 tâches medium, 100 `GET /api/tasks` sur 5 connexions | 100 réponses 200, zéro erreur, p95 ≤ 250 ms | Réussi, 30,60 ms | Réussi, 34,36 ms | [P-09][p09] |

## 6. Implémentation et exécution des tests

Dans cette partie, je présente les outils utilisés pour écrire les tests, où ils sont rangés dans le projet et comment les lancer.

J’ai écrit les tests unitaires avec node:test pour vérifier la validation sans base ni réseau. Avec Supertest, je vérifie les réponses de l’API et ce qui est enregistré dans MongoDB. Avec Playwright, je vérifie le style et ce qui se passe à l’écran après un rechargement ou une erreur, dont un scénario dédié avec navigateur Chromium visible ([headed.spec.js](../frontend/e2e/headed.spec.js), configuré avec `headless: false` et `slowMo: 250`). Pour la performance, j’utilise autocannon pour envoyer plusieurs requêtes en même temps. Pour trouver le p95, le script classe les 100 temps de réponse du plus court au plus long et prend le 95e.

Les tests unitaires, API et performance sont dans backend/tests. Les tests Playwright sont dans frontend/e2e. J’ai lancé les tests sur la version de départ bd04726 et gardé les résultats, même quand un test échouait. Après les corrections, j’ai relancé toutes les séries pour voir si un changement avait cassé un test qui marchait déjà.

### 6.1 Commandes

Je regroupe ici les prérequis et les commandes à lancer pour exécuter chaque série de tests et compiler le frontend.

Pour lancer les tests, j’utilise Node.js 22 ou 24. Après `npm ci` dans les deux dossiers, j’installe Chromium une fois avec `npx playwright install chromium` dans le dossier frontend. MongoDB peut se télécharger au premier test qui en a besoin.

| Dossier | Commande | Ce que je vérifie |
| --- | --- | --- |
| backend | `npm run test:unit` | Validation sans base |
| backend | `npm run test:api` | Réponses de l’API et données en base |
| backend | `npm run test:coverage` | Couverture des tests unitaires et API |
| frontend | `npm run test:e2e` | Tous les tests navigateur Playwright (dont `E2E-05` avec navigateur visible) |
| frontend | `npm run test:e2e:visible` | Scénario `E2E-05` seul dans un navigateur Chromium visible |
| frontend | `npm run test:e2e:headed` | Tous les tests Playwright avec navigateur visible |
| backend | `npm run test:perf` | Temps de réponse et erreurs sous charge |
| frontend | `npm run build` | Compilation du frontend |

Pour les tests navigateur, l’API utilise le port 43100 et Vite le port 45173. Si un port est déjà pris, je peux le changer avec `TASKTIMER_TEST_PORT` pour l’API ou `TASKTIMER_E2E_PORT` pour Vite. Le test de performance choisit un port libre tout seul.

## 7. Résultats et analyse

Cette partie résume les résultats obtenus avant et après les corrections, puis analyse la sécurité, les performances et la couverture de code.

| Tests | Réussis avant | Réussis après | Preuves |
| --- | --- | --- | --- |
| Tests unitaires | 3 sur 8 | 8 sur 8 | [P-06][p06], [P-10][p10] |
| Tests API | 4 sur 17 | 17 sur 17 | [P-07][p07], [P-10][p10] |
| Tests navigateur | 0 sur 6 | 7 sur 7 *(dont `E2E-05` visible)* | [P-08][p08], [P-11][p11] |
| Performance | 1 sur 1 | 1 sur 1 | [P-09][p09] |
| **Total** | **8 sur 32 (25 %)** | **33 sur 33 (100 %)** | |

Ma priorité, c’était la sauvegarde des tâches. Certaines tâches apparaissaient à l’écran même quand l’API renvoyait une erreur. L’API acceptait aussi des saisies invalides, comme une priorité en chiffre. Pour le test de sécurité API-05, je relève le contenu de la base avant et après chaque requête. Après correction, les six essais renvoient un code 400 et le contenu reste identique. [P-07][p07], [P-10][p10]

J’avais fixé la limite de 250 ms avant le test pour que la liste de 100 tâches s’affiche vite. J’ai lancé le test sur Fedora avec l’API et MongoDB sur le même poste. Le p95 était de 30,60 ms avant et de 34,36 ms après correction. La moyenne est passée de 11,49 ms à 17,15 ms. Les deux fois, j’ai reçu 100 réponses 200 sans erreur. J’ai fait un seul essai par version en local. Ça permet de vérifier le seuil, mais il faudrait refaire plusieurs essais pour comparer les deux temps. [P-09][p09]

Après correction, les tests unitaires et API couvrent 96,06 % des lignes, 95 % des branches et 88,89 % des fonctions dans les fichiers backend qu’ils chargent. Ces chiffres portent sur les fichiers chargés pendant les tests. J’ai testé l’interface dans Chromium et j’ai compilé le frontend sans erreur. [P-10][p10], [P-11][p11]

## 8. Corrections et vérification

Je présente ici, pour chacun des dix bugs trouvés, sa cause, la correction appliquée, les tests qui la valident et les fichiers modifiés.

| ID | Cause | Correction | Résultat | Preuves (avant / après) | Statut |
| --- | --- | --- | --- | --- | --- |
| B-01 | Liste chargée seulement après un clic | Charger à l’ouverture | Tâche visible au départ (E2E-01) | [P-01][p01], [P-08][p08] / [P-11][p11] | Corrigé et vérifié |
| B-02 | Ligne ajoutée malgré l’erreur | Vérifier le titre et afficher l’erreur | Saisie et liste gardées (E2E-03) | [P-02][p02], [P-08][p08] / [P-11][p11] | Corrigé et vérifié |
| B-03 | Priorité attendue en chiffre, ajout affiché trop tôt | Enregistrer la priorité en texte et attendre l’API | Ajout gardé après rechargement (API-02, E2E-01 et E2E-04) | [P-03][p03], [P-07][p07], [P-08][p08] / [P-10][p10], [P-11][p11] | Corrigé et vérifié |
| B-04 | Numéro de ligne envoyé à l’API | Envoyer l’ID MongoDB et attendre l’API | Nouveau titre gardé (API-03 et E2E-02) | [P-04][p04], [P-07][p07], [P-08][p08] / [P-10][p10], [P-11][p11] | Corrigé et vérifié |
| B-05 | Le bouton envoyait GET | Envoyer DELETE et attendre l’API | Tâche supprimée après rechargement (API-04 et E2E-02) | [P-05][p05], [P-08][p08] / [P-10][p10], [P-11][p11] | Corrigé et vérifié |
| B-06 | Date de création changée lors de la modification | Laisser Mongoose gérer les dates | Seule updatedAt change (API-03) | [P-00][p00], [P-07][p07] / [P-10][p10] | Corrigé et vérifié |
| B-07 | Bouton vert, en anglais | Appliquer la charte et traduire les textes | Bouton, priorités et style corrects (UI-01) | [P-01][p01], [P-08][p08] / [P-11][p11], [P-13][p13] | Corrigé et vérifié |
| B-08 | Toutes les saisies acceptées | Vérifier titre, priorité et description | Saisies invalides refusées, base inchangée (U-02 et API-05) | [P-00][p00], [P-06][p06], [P-07][p07] / [P-10][p10] | Corrigé et vérifié |
| B-09 | Existence de la tâche mal vérifiée | Renvoyer 404 pour un ID valide mais inconnu | 400 si ID mal formé, 404 si inconnu (API-06) | [P-07][p07] / [P-10][p10] | Corrigé et vérifié |
| B-10 | 200 renvoyé en cas d’erreur | Renvoyer 400 pour un JSON incomplet et 500 pour une panne | Bons codes et message d’erreur (API-07 et API-08) | [P-07][p07] / [P-10][p10] | Corrigé et vérifié |

Les dix bugs ont été corrigés et vérifiés dans le commit `a0917db`, puis complétés par le scénario navigateur visible `E2E-05` et la documentation de la base de données et des fixtures dans le commit `a41413a` (et les textes d’introduction du rapport dans le commit `24de93b`). [Tests API][p10], [Tests navigateur][p11]

Pour retrouver les changements, la validation est dans [validation.js](../backend/src/utils/validation.js). Les routes, les dates et les réponses d’erreur sont dans [tasks.js](../backend/src/routes/tasks.js), [task.js](../backend/src/models/task.js), [taskService.js](../backend/src/services/taskService.js) et [server.js](../backend/src/server.js). Les changements de l’écran sont dans [App.vue](../frontend/src/App.vue) et [index.html](../frontend/index.html).

## 9. Conclusion et bilan

Je fais ici un court bilan de ce que ce travail m’a appris et de l’utilité des tests avant et après correction.

J’ai compris comment l’interface et l’API travaillent ensemble. Quand j’ajoute, je modifie ou je supprime une tâche, je peux recharger la page pour vérifier que le changement a bien été enregistré. Les résultats avant et après m’ont aidé à vérifier chaque correction.

## 10. Annexes

Cette dernière partie rassemble le journal de travail et les liens vers toutes les preuves enregistrées pendant les tests.

- [Journal de travail](Journal-de-Travail_BorminKiril.xlsx)
- Premiers essais et captures de l’ancienne version. [P-00][p00], [P-01][p01], [P-02][p02], [P-03][p03], [P-04][p04], [P-05][p05]
- Résultats des tests avant et après correction. [P-06][p06], [P-07][p07], [P-08][p08], [P-09][p09], [P-10][p10], [P-11][p11]
- Connexion MongoDB, appels API depuis Chromium et tâche visible après rechargement. [P-12][p12], [P-13][p13]

[p00]: preuves/P-00-exploration.txt
[p01]: preuves/P-01-liste-au-demarrage.png
[p02]: preuves/P-02-tache-vide.png
[p03]: preuves/P-03-ajout-affiche.png
[p04]: preuves/P-04-modification-affichee.png
[p05]: preuves/P-05-suppression-affichee.png
[p06]: preuves/P-06-tests-unitaires.txt
[p07]: preuves/P-07-api-avant.txt
[p08]: preuves/P-08-navigateur-avant.txt
[p09]: preuves/P-09-performance.txt
[p10]: preuves/P-10-backend-apres.txt
[p11]: preuves/P-11-navigateur-apres.txt
[p12]: preuves/P-12-parcours-et-mongodb.txt
[p13]: preuves/P-13-interface-apres.png
