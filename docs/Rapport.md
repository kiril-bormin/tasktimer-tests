# TaskTimer

Kiril Bormin, CID3B

25.11.2026 - 23.12.2026

Dimitrios Lymberis

## Sommaire

[Introduction](#1-introduction-et-contexte), [Installation](#2-mise-en-place-de-lenvironnement), [Anomalies](#3-analyse-initiale-de-lapplication), [Concept](#4-concept-de-test), [Plan de test](#5-stratégie-et-plan-de-test)

[Implémentation et commandes](#6-implémentation-et-exécution-des-tests), [Résultats](#7-résultats-et-analyse), [Corrections](#8-corrections-et-vérification), [Bilan](#9-conclusion-et-bilan), [Annexes](#10-annexes)

## 1. Introduction et contexte

Dans cette première partie, je présente le contexte du projet, le travail demandé et le déroulement suivi.

DevFactory m’a demandé de tester TaskTimer, une application web de gestion de tâches (Vue 3 / Vite, Express / Mongoose / MongoDB).

J’ai suivi la démarche demandée : comprendre l’application, reproduire les anomalies avant correction, automatiser les tests, corriger les bugs, puis relancer toute la campagne.

### 1.1 Planification et traçabilité Git

Je résume ici les dates clés, les versions d’environnement et le lien entre les commits du dépôt.

| Date | Commit | Code applicatif | Travaux réalisés |
| --- | --- | --- | --- |
| 25.11.2026 | `b90eb6a` → `da87f4c` | Version initiale buggée (`TaskTimer_Bugged`), **inchangée** | Installation sous Windows (Node.js 24.18.0, npm 11.16.0), exploration manuelle (`P-00` à `P-05`), rapport §§1–3 et journal. |
| 09.12.2026 | `bd04726` | Toujours la **version initiale buggée** (seuls les tests et docs sont ajoutés) | Passage sous Fedora (Node.js 22.23.1, MongoDB 7.0.24), ajout des tests unitaires (`P-06`) et de `TESTING.md`. |
| 11.12.2026 | `a0917db` | **Version corrigée** (10 anomalies `B-01` à `B-10`) | Exécution complète sur `bd04726` avant correction (`P-07`, `P-08`, `P-09`), corrections backend/frontend, retests (`P-10`–`P-13`). |
| 16–18.12.2026 | `a41413a` → `df68e5e` | Titre HTML corrigé (`TaskTimer`), ajout `E2E-05` | Scénario navigateur visible `E2E-05`, section DB/fixtures, introductions du rapport et nettoyage des fichiers lock. |
| 23.12.2026 | Commit final (remise) | Inchangé (amélioration des tests et docs uniquement) | Garde-fou `tasktimer_test`, découpage E2E indépendant (`E2E-01a/01b`, `E2E-02a/02b`), isolation `B-09`, `TESTING.md`, rapport PDF et journal complet. |

Références : [Journal de travail](Journal-de-Travail_BorminKiril.xlsx), [TESTING.md](../TESTING.md), [P-00][p00], [P-06][p06], [P-10][p10], [P-11][p11].

## 2. Mise en place de l’environnement

Cette partie explique les outils utilisés, comment installer et démarrer le projet, ainsi que les problèmes rencontrés au lancement.

Deux postes ont été utilisés : **Windows** (Node.js 24.18.0, npm 11.16.0, MongoDB 8.2.6 en mémoire, Chrome 157) le 25.11 pour la découverte, puis **Fedora Linux** (`7.3.6-200.fc44.x86_64`, Node.js 22.23.1, npm 10.9.8, MongoDB 7.0.24 en mémoire, Chromium 160 / Playwright) du 09.12 au 23.12. Le frontend utilise Vue 3 et Vite ; le backend utilise Express, Mongoose et MongoDB.

Pour installer et lancer manuellement le projet :

```bash
cd backend && npm ci && cp .env.example .env && npm run dev
cd frontend && npm ci && npm run dev
```

Au premier lancement du 25.11, le frontend répondait sur le port 5173 (HTTP 200), mais le backend échouait car aucun service MongoDB local n’écoutait sur `127.0.0.1:27017` (`ECONNREFUSED`). J’ai contourné ce blocage avec une base temporaire `mongodb-memory-server`, puis démarré explicitement l’API sur le port 3000 et Vite sur le port 5174 (le 5173 étant déjà occupé) :

```bash
# 25.11 (démarrage initial sur base temporaire — P-00)
MONGODB_URI=mongodb://127.0.0.1:51568/tasktimer_test node src/index.js   # dossier backend (port 3000)
npx vite --host 127.0.0.1 --port 5174 --strictPort                      # dossier frontend

# 11.12 (contrôle après correction sous Fedora — P-12)
PORT=38411 MONGODB_URI=mongodb://127.0.0.1:39753/tasktimer_test node src/index.js
TASKTIMER_API_URL=http://127.0.0.1:38411 node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 43319 --strictPort
```

### 2.1 Connexion à MongoDB et garde-fou

Je détaille ici la connexion entre le backend et MongoDB, l’URI effective, le garde-fou avant nettoyage et la méthode de diagnostic.

- **Base de démonstration (`.env`) :** `MONGODB_URI=mongodb://127.0.0.1:27017/tasktimer`. Jamais utilisée pour les tests destructifs.
- **Base de test isolée :** les tests démarrent une instance `mongodb-memory-server` sans Docker ni mot de passe. L’URI effective est construite via `database.getUri('tasktimer_test')` sous la forme `mongodb://127.0.0.1:<port_libre>/tasktimer_test` (par exemple `mongodb://127.0.0.1:51568/tasktimer_test` dans [P-00][p00], `mongodb://127.0.0.1:39753/tasktimer_test` dans [P-12][p12]).
- **Garde-fou avant nettoyage :** dans [database.js](../backend/tests/support/database.js), la fonction `assertIsolatedTestDatabase()` est appelée à la connexion, avant `resetTasks()` (`Task.collection.deleteMany({})`) et avant `seedTask()`. Elle bloque immédiatement toute opération destructive si la connexion n’est pas active (`readyState !== 1`), si la base n’est pas exactement `tasktimer_test` ou si l’hôte n’est pas local (`127.0.0.1`, `localhost` ou `::1`). Côté E2E ([serve-e2e.js](../backend/tests/serve-e2e.js)), le serveur refuse de démarrer si `NODE_ENV === 'production'`, n’écoute que sur `127.0.0.1` et `POST /__test/reset` renvoie `403` à toute requête ne provenant pas d’une adresse loopback.

Le 25.11, l’API a affiché `[MongoDB] connected` et `GET /api/tasks` sur le port 3000 a renvoyé `200 []` ([P-00][p00]). Le 11.12 après correction, le ping MongoDB a donné `ok=1`, l’appel direct et l’appel depuis Chromium via le proxy Vite ont renvoyé `200 []`, et un parcours CRUD complet a été vérifié directement dans la collection `tasks` ([P-12][p12], [P-13][p13]).

Si `GET /api/tasks` renvoie `200` avec un objet `error`, je vérifie d’abord le ping MongoDB et la lecture de la collection `tasks`, puis l’URL directe de l’API (pour isoler un défaut de route/service/middleware) et enfin la requête dans l’onglet Réseau du navigateur et le proxy Vite.

## 3. Analyse initiale de l’application

Dans cette partie, je présente le fonctionnement de l’application de départ et les anomalies relevées avant correction.

### 3.1 Description des composants et exploration de l’UI et de l’API

Je décris ici comment l’interface, l’API et MongoDB communiquent, ainsi que ma méthode pour observer chaque action.

En local, le frontend Vue passe par le proxy Vite (`/api` → `http://localhost:3000`) pour appeler les routes Express `/api/tasks`, qui lisent et écrivent la collection `tasks` via Mongoose. Pour chaque action manuelle, j’ai comparé l’affichage écran, la requête/réponse HTTP dans l’onglet Réseau et l’état réel renvoyé par `GET /api/tasks` (puis par lecture directe MongoDB après correction). [P-00][p00], [P-12][p12]

### 3.2 Anomalies observées manuellement avant les tests automatisés

Essais du 25.11.2026 sur `da87f4c` (Windows, base isolée `mongodb://127.0.0.1:51568/tasktimer_test`).

**État initial commun (`B-01` à `B-06`) :** base vidée, puis création par l’API d’une tâche de référence via le contournement numérique accepté par l’ancien schéma : `POST /api/tasks` avec `{"title":"Tache de reference","priority":2,"description":"Donnees de test"}` → `201` (`_id: 6b06c190331cd00f04a943ec`, `createdAt` = `updatedAt` = `2026-11-25T11:08:00.841Z`). Pour `B-08`, la base est d’abord vidée par `DELETE` sur cette tâche. ([P-00][p00])

| ID / critère | État initial & requête / action exacte | Attendu | Observé (code, réponse & état) | Gravité / priorité | Preuve |
| --- | --- | --- | --- | --- | --- |
| B-01 (CR-1) | 1 tâche en base (`6b06...3ec`). Recharger `http://127.0.0.1:5174/`. | `GET /api/tasks` au chargement, tâche affichée. | Aucune requête `/api` émise ; « No tasks yet. » affiché tant qu’on ne clique pas « Create task ». | Élevée / haute | [P-00][p00], [P-01][p01] |
| B-02 (CR-2, CR-4) | Liste chargée (`1` tâche). Cliquer « Create » avec `{"title":"","priority":"medium","description":""}`. | Erreur visible, liste et saisie inchangées. | `POST /api/tasks` → `500 {"error":"create failed"}` ; ligne vide ajoutée à l’écran, aucun message, `GET /api/tasks` inchangé (`1` tâche). | Moyenne / haute | [P-00][p00], [P-02][p02] |
| B-03 (CR-1, CR-2, CR-4) | Liste chargée (`1` tâche). Ajouter `{"title":"Preparer le rapport","priority":"medium","description":""}`. | `201`, tâche persistée en base. | `POST /api/tasks` → `500 {"error":"create failed"}` ; tâche affichée à l’écran mais absente de `GET /api/tasks` (`1` tâche). | Élevée / haute | [P-00][p00], [P-03][p03] |
| B-04 (CR-1, CR-4) | Liste avec les 2 lignes fantômes + tâche de référence en index `2`. Saisir « Titre modifie », priorité `high`, cliquer « Save ». | `PUT /api/tasks/<ObjectId>` → `200`, persisté. | `PUT /api/tasks/2` avec `{"title":"Titre modifie","priority":"high","description":"Donnees de test"}` → `400 {"error":"invalid task id"}` ; écran modifié mais `GET /api/tasks` garde « Tache de reference ». | Élevée / haute | [P-00][p00], [P-04][p04] |
| B-05 (CR-1, CR-4) | Tâche `6b06...3ec` visible. Cliquer « Delete », puis relire `GET /api/tasks`. | `DELETE /api/tasks/<ObjectId>` → `204`, supprimée. | `GET /api/tasks/6b06c190331cd00f04a943ec` → `200` ; ligne retirée à l’écran mais tâche toujours renvoyée par `GET /api/tasks` et de retour au rechargement. | Élevée / haute | [P-00][p00], [P-05][p05] |
| B-06 (CR-5) | Tâche `6b06...3ec` (`createdAt` = `updatedAt` = `11:08:00.841Z`). `PUT /api/tasks/6b06...3ec` avec `{"title":"Titre modifie par API","priority":3}`. | `200`, `createdAt` inchangée, `updatedAt` avancée. | `200` : `createdAt` passe à `11:08:02.104Z` alors que `updatedAt` reste à `11:08:00.841Z`. | Moyenne / moyenne | [P-00][p00] |
| B-07 (CR-3, CR-6) | Page d’accueil sur `127.0.0.1:5174/`. | Bouton « + Ajouter une tâche » bleu `#007BFF`, Arial/Roboto `14px`, français. | Bouton « Create task » vert `rgb(46, 204, 113)`, police `"Times New Roman", serif` `12px`, libellés anglais (`Create`, `Edit`, `Save`, `Delete`). | Faible / basse | [P-00][p00], [P-01][p01] |
| B-08 (CR-2) | Base vide. `POST /api/tasks` avec `{"title":"","priority":2}`. | `400` avec `error`, base vide. | `201` avec `{"title":"","description":"","priority":2,"_id":"6b06c192331cd00f04a943fb",...}` ; tâche vide enregistrée en base. | Élevée / haute | [P-00][p00] |

**Justification gravité / priorité :** une gravité **élevée** signale une fonction essentielle inutilisable ou des données fausses/perdues (sans bloquer la poursuite des autres essais) ; la priorité est **haute** dès qu’une action donne l’illusion d’être enregistrée (`B-01` à `B-05`, `B-08`). `B-06` est **moyenne / moyenne** (historique faussé, tâche utilisable). `B-07` est **faible / basse** (gêne visuelle/langue).

### 3.3 Hypothèses issues du code et confirmées par les tests API

En lisant `backend/src/routes/tasks.js` et `backend/src/server.js`, j’ai formulé deux hypothèses confirmées sur `bd04726` le 11.12 (complétées le 23.12 pour isoler la cause de `B-09`). [P-07][p07]

| ID / critère | État initial & requête exacte (`bd04726`) | Attendu | Observé (code & corps) | Gravité / priorité | Preuve |
| --- | --- | --- | --- | --- | --- |
| B-09 (CR-1) — `PUT` (isolation) | `T1` en base ; ObjectId généré `6b2b76ab72c80cc6405d771b` vérifié absent (`findOne` → `null`). `PUT /api/tasks/6b2b...71b` avec corps **castable** `{"title":"Lire le CDC","priority":2}`. | `404` avec `error`. | **`200` avec corps `null`** (aucun contrôle `if (!updated)` dans la route). *Note : avec le corps contrat `{"title":"Lire le CDC","priority":"medium"}` (`API-06`), on observait `500 {"error":"update failed"}` à cause du `CastError` sur `priority` (`B-03`), qui masquait le retour `null`.* | Moyenne / haute | [P-07][p07] |
| B-09 (CR-1) — `DELETE` | Même état (`T1` en base, ObjectId absent vérifié). `DELETE /api/tasks/<absentId>` (sans corps). | `404` avec `error`. | **`204`** (corps vide), alors qu’aucune tâche n’a été supprimée. | Moyenne / haute | [P-07][p07] |
| B-10 (CR-4) — JSON cassé | `T1` en base. `POST /api/tasks` (`Content-Type: application/json`), corps brut `{"title":` (`API-07`). | `400` avec `error`, base inchangée. | **`200 {"error":"Something went wrong"}`** (middleware d’erreur global). | Élevée / haute | [P-07][p07] |
| B-10 (CR-4) — panne DB | `Task.find` mocké pour lever `Error('Panne simulée')`. `GET /api/tasks` (`API-08`). | `500` avec `error`. | **`200 {"error":"Something went wrong"}`**. | Élevée / haute | [P-07][p07] |

Avec un identifiant mal formé (`abc`), `PUT` et `DELETE` renvoyaient déjà `400 {"error":"invalid task id"}` sur `bd04726` ([P-07][p07]).

## 4. Concept de test

Dans cette partie, je définis les objectifs, le périmètre exact, les exclusions et les critères d’entrée et de sortie des campagnes de test.

- **Objectifs :** vérifier les 6 critères de réception (`CR-1` à `CR-6`) : CRUD persisté dans MongoDB, validation côté interface et API, gestion transparente des erreurs sans faux succès, intégrité des dates serveur (`createdAt`/`updatedAt`), respect de la charte UI/français et tenue en charge de `GET /api/tasks`.
- **Dans le périmètre :**
  - Validation unitaire pure de `validateTaskPayload`.
  - Intégration API sur `GET /api/tasks`, `POST /api/tasks`, `PUT /api/tasks/:id`, `DELETE /api/tasks/:id`, y compris gestion des erreurs (`400`, `404`, `500`), compatibilité des priorités historiques numériques en lecture (`API-09`) et contrôle de sécurité anti-écriture sur saisies invalides (`API-05`).
  - Parcours E2E et contrôle de la charte UI (`CR-3`, `CR-6`) dans Chromium via Playwright.
  - Mesure de performance locale de `GET /api/tasks` (`PERF-01`).
- **Hors périmètre et limites de plateforme :**
  - `GET /api/tasks/:id` (exclu par le cahier des charges).
  - Authentification / gestion de comptes, déploiement distant, tests cross-browser (Firefox, Safari/WebKit) et responsive mobile : tests navigateur exécutés uniquement sur **Chromium desktop**.
  - Mesure de performance effectuée sur **poste local unique** (API + MongoDB en mémoire sur la même machine), non représentative d’une charge réseau de production.
- **Critères d’entrée :** dépendances installées (`npm ci`), base `tasktimer_test` isolée et vérifiée par le garde-fou, `GET /api/tasks` renvoie un tableau JSON `[]` et la page frontend s’ouvre sur HTTP 200.
- **Critères de sortie — campagne initiale (avant correction) :**
  - Minimum obligatoire du cahier des charges exécuté (unitaires, ≥ 3 API, ≥ 2 E2E succès/erreur, 1 sécurité, 1 performance).
  - Les échecs fonctionnels sont **admis** lorsqu’ils confirment une anomalie documentée (`B-01` à `B-10`), mais chaque cas doit atteindre son action métier cible (pas de simple blocage non analysé).
- **Critères de sortie — campagne finale (après correction) :**
  - **100 % des tests automatisés passent** (unitaires, API, sécurité, E2E/UI, performance), zéro régression et compilation frontend (`npm run build`) sans erreur.
  - Les 6 essais de sécurité (`API-05`) renvoient `400` sans aucune modification de la collection `tasks`.
  - `PERF-01` obtient 100 réponses `200`, 0 erreur/timeout et un `p95 ≤ 250 ms`.
- **Gestion des cas non exécutés ou bloqués :** tout cas non exécuté ou bloqué par une précondition défaillante doit être explicitement signalé comme tel (avec sa cause et, si possible, un découpage indépendant pour lever le blocage) ; un échec en précondition n’est jamais compté comme preuve d’une anomalie en aval ni comme un succès.

## 5. Stratégie et plan de test

Cette partie explique l’ordre d’exécution selon les risques, l’isolation de la base et des fixtures, puis le détail reproductible de chaque cas de test.

### 5.1 Risques et ordre des tests

Je classe ici les principaux risques par priorité et l’ordre logique retenu pour les suites.

| Priorité | Risque utilisateur / données | Anomalies liées |
| --- | --- | --- |
| Haute | Tâche absente ou modification/suppression affichée à l’écran sans persistance MongoDB | B-01 à B-05 |
| Haute | Saisie invalide enregistrée en base ou erreur serveur/JSON masquée par un code 200 | B-08 à B-10 |
| Moyenne | Date de création (`createdAt`) écrasée lors d’une modification | B-06 |
| Basse | Interface en anglais et charte visuelle non respectée | B-07 |

J’exécute les tests du plus isolé au plus intégré : **1) unitaires** (logique pure, retour immédiat), **2) intégration API et sécurité** (contrats HTTP et persistance réelle), **3) E2E et UI dans Chromium** (actions réelles, rechargement, erreurs visuelles et charte), **4) performance** en dernier (inutile de mesurer la vitesse d’une route encore boguée).

### 5.2 Base de données, garde-fou et fixtures de test

Chaque niveau isole totalement la base afin de ne jamais toucher la base de démonstration `tasktimer` définie dans `backend/.env` :

- **Tests unitaires ([validation.test.js](../backend/tests/validation.test.js)) :** aucune base ni serveur HTTP ; `validateTaskPayload` tourne en mémoire.
- **Tests API ([api.test.js](../backend/tests/api.test.js)) :** `startTestDatabase()` démarre `mongodb-memory-server` sur `mongodb://127.0.0.1:<port>/tasktimer_test`, connecte Mongoose et vérifie `assertIsolatedTestDatabase()`. Avant chaque test (`beforeEach`), `resetTasks()` re-vérifie le garde-fou (`name === 'tasktimer_test'` et hôte loopback) puis vide `tasks` (`deleteMany({})`). Les assertions relisent directement MongoDB avec `storedTasks()` (`Task.collection.find().sort({ _id: 1 }).toArray()`).
- **Tests E2E ([tasks.spec.js](../frontend/e2e/tasks.spec.js) et [headed.spec.js](../frontend/e2e/headed.spec.js)) :** Playwright lance [serve-e2e.js](../backend/tests/serve-e2e.js) sur `127.0.0.1:43100` (qui refuse `NODE_ENV=production` et démarre sa propre instance `tasktimer_test`). Avant chaque scénario, `POST /__test/reset` vérifie l’origine loopback, exécute `resetTasks()` (avec garde-fou) et réinsère la fixture `T1`.
- **Performance ([performance.js](../backend/tests/performance.js)) :** démarre son instance `tasktimer_test`, insère 100 tâches, exécute 100 `GET /api/tasks`, puis ferme serveur et base dans `finally`.

| Fixture / mécanisme | Fichier | Données exactes et rôle |
| --- | --- | --- |
| `referenceTask` (`T1`) | [database.js](../backend/tests/support/database.js) | `{ title: "Lire le CDC", priority: "medium", description: "", createdAt: 2026-11-25T10:00:00Z, updatedAt: 2026-11-25T10:00:00Z }`. Dates connues pour vérifier `createdAt`/`updatedAt` (`API-02`, `API-03`, `API-09`). |
| `startTestDatabase()`, `assertIsolatedTestDatabase()`, `resetTasks()`, `seedTask(fields)` | [database.js](../backend/tests/support/database.js) | Démarre `tasktimer_test`, empêche toute écriture/suppression hors base de test locale, réinitialise `tasks` et insère `T1` avec surcharges (`{ description: "Ancienne description" }` dans `API-03`, `{ priority: 2 }` dans `API-09`). |
| Jeux de payloads & mocks | [validation.test.js](../backend/tests/validation.test.js), [api.test.js](../backend/tests/api.test.js) | `validPayload = { title: "Lire le CDC", priority: "medium" }` ; cas invalides unitaires/API ; panne simulée via `context.mock.method(Task, 'find', () => { throw new Error('Panne simulée'); })`. |
| `POST /__test/reset` + `page.route` | [serve-e2e.js](../backend/tests/serve-e2e.js), [tasks.spec.js](../frontend/e2e/tasks.spec.js) | Remet la base à `{ T1 }` avant chaque scénario ; `page.route('**/api/tasks', ...)` simule `500` ou coupure réseau (`route.abort()`) dans `E2E-04`. |
| 100 tâches (`Tâche 1` à `Tâche 100`) | [performance.js](../backend/tests/performance.js) | Clonées depuis `T1` pour mesurer `GET /api/tasks` sous charge reproductible (`PERF-01`). |

### 5.3 Cas de test

Les tableaux suivants précisent l’état initial, les données/étapes exactes, le résultat attendu et les résultats avant/après correction.

#### Tests unitaires (8 essais)

État initial : aucun (exécution en mémoire sans base ni réseau).

| ID | Données et étapes exactes | Attendu | Avant (`bd04726`) | Après | Preuves |
| --- | --- | --- | --- | --- | --- |
| U-01 (CR-2) | Appeler `validateTaskPayload({ title: "A", priority })` pour `low`, `medium`, `high` (3 essais). | `true` (3/3) | 3 sur 3 | 3 sur 3 | [P-06][p06], [P-10][p10] |
| U-02 (CR-2, B-08) | À partir de `T1`, tester 5 cas : titre absent, `title: ""`, `title: "   "`, priorité absente, `priority: 2` (5 essais). | `false` (5/5) | 0 sur 5 (tous acceptés) | 5 sur 5 | [P-06][p06], [P-10][p10] |

#### Tests API et sécurité (17 essais)

État initial : base `tasktimer_test` vidée par `resetTasks()` avant chaque essai, puis `seedTask()` si indiqué.

| ID | État initial, requête et données exactes | Attendu | Avant (`bd04726`) | Après | Preuves |
| --- | --- | --- | --- | --- | --- |
| API-01 (CR-1) | Base vide → `GET /api/tasks`, puis `seedTask()` (`T1`) → `GET /api/tasks`. | `200 []`, puis `200` contenant `T1`. | Réussi | Réussi | [P-07][p07], [P-10][p10] |
| API-02 (CR-1, CR-2, CR-5, B-03) | Base vide. `POST /api/tasks` avec `{"title":"Lire le CDC","priority":"medium","createdAt":"2026-11-25T10:00:00Z","updatedAt":"2026-11-25T10:00:00Z"}`. | `201`, `_id` ObjectId, `description: ""`, dates serveur `> T1.createdAt`, document identique en base. | Échec (`500`) | Réussi | [P-07][p07], [P-10][p10] |
| API-03 (CR-1, CR-5, B-06) | `T1` avec `description: "Ancienne description"`. `PUT /api/tasks/<T1._id>` avec `{"title":"CDC relu","priority":"high","createdAt":"2020-01-01T00:00:00Z","updatedAt":"2020-01-01T00:00:00Z"}`. | `200`, `description: ""`, `createdAt` inchangée, `updatedAt` avancée, persisté. | Échec (`500` ; `createdAt` écrasée avec `priority: 3` en `P-00`) | Réussi | [P-00][p00], [P-07][p07], [P-10][p10] |
| API-04 (CR-1) | `T1` en base. `DELETE /api/tasks/<T1._id>`, puis `storedTasks()` et `GET /api/tasks`. | `204` corps vide, base et liste vides. | Réussi | Réussi | [P-07][p07], [P-10][p10] |
| API-05 (Sécurité, CR-2, B-08) | `T1` en base. Relever `storedTasks()`. Envoyer `POST /api/tasks` et `PUT /api/tasks/<T1._id>` avec 3 payloads invalides : `title: ""`, `priority: 2`, `description: 42` (6 essais, détaillés au §7). | `400` avec `error`, `storedTasks()` strictement identique avant/après (6/6). | 0 sur 6 (`201`/`200` avec écriture en base sur `priority: 2`, `500` sur les 4 autres) | 6 sur 6 | [P-07][p07], [P-10][p10] |
| API-06 (CR-1, B-09) | `T1` en base. `PUT` (corps `validPayload`) et `DELETE` avec `id = "abc"`, puis avec un `ObjectId` généré vérifié absent (`findOne` → `null`) (4 essais). | `400` pour `abc` (2/2), `404` pour ID absent (2/2), `error` non vide, base inchangée. | 2 sur 4 (`abc` OK ; ID absent : `500` en `PUT` ou `200 null` en castable, `204` en `DELETE`) | 4 sur 4 | [P-07][p07], [P-10][p10] |
| API-07 (CR-4, B-10) | `T1` en base. `POST /api/tasks` (`application/json`), corps tronqué `{"title":`. | `400` avec `error`, base inchangée. | Échec (`200`) | Réussi | [P-07][p07], [P-10][p10] |
| API-08 (CR-4, B-10) | Remplacer `Task.find` par `context.mock.method(Task, 'find', () => { throw new Error('Panne simulée'); })`. Appeler `GET /api/tasks`. | `500` avec `error`. | Échec (`200`) | Réussi | [P-07][p07], [P-10][p10] |
| API-09 (CR-1, CR-2) | `seedTask({ priority: 2 })`. `GET /api/tasks`, puis `PUT /api/tasks/<id>` avec `validPayload`. | `medium` renvoyé au `GET`, sauvegardé en texte au `PUT`, `createdAt` conservée. | Échec (`2` renvoyé) | Réussi | [P-07][p07], [P-10][p10] |

#### Tests navigateur et performance (8 essais avant → 9 après + 1 performance)

État initial E2E : `POST /__test/reset` place exactement `{ T1 }` en base avant chaque test. Pour isoler `B-03`, `B-04` et `B-05` de `B-01` sur la version buggée, `E2E-02a` et `E2E-02b` cliquent explicitement sur le bouton buggé `Create task` uniquement s’il existe ; sur la version corrigée, ce bouton n’existe plus et la liste est vérifiée directement.

| ID | Étapes et assertions mesurables | Attendu | Avant (`bd04726`) | Après | Preuves |
| --- | --- | --- | --- | --- | --- |
| E2E-01a (CR-1, B-01) | Ouvrir `/` sans cliquer. Vérifier que `Lire le CDC` est visible. | `T1` visible dès l’ouverture. | Échec direct sur B-01 (liste vide) | Réussi | [P-08][p08], [P-11][p11] |
| E2E-01b (CR-1, B-03) | Ouvrir `/`, ouvrir le formulaire si masqué, saisir « Faire les tests » + « Moyenne », soumettre, capter `POST /api/tasks`, recharger et contrôler `GET /api/tasks`. | `POST` `201`, tâche visible après rechargement et présente en base. | Échec direct sur B-03 (`POST` `500`) | Réussi | [P-08][p08], [P-11][p11] |
| E2E-02a (CR-1, B-04) | Ouvrir `/` (charger `T1` si bouton `Create task` présent), cliquer `Modifier`/`Edit`, saisir « CDC relu », cliquer `Enregistrer`/`Save`, vérifier URL/statut `PUT`, recharger et lire l’API. | `PUT /api/tasks/<T1._id>` → `200`, « CDC relu » conservé après rechargement et en base. | Échec direct sur B-04 (`PUT /api/tasks/0`) | Réussi | [P-00][p00], [P-08][p08], [P-11][p11] |
| E2E-02b (CR-1, B-05) | Ouvrir `/` (charger `T1` si bouton `Create task` présent), cliquer `Supprimer`/`Delete`, capter la requête, recharger et lire l’API. | `DELETE /api/tasks/<T1._id>` → `204`, « Aucune tâche » et `GET /api/tasks` = `[]`. | Échec direct sur B-05 (méthode `GET` au lieu de `DELETE`) | Réussi | [P-00][p00], [P-08][p08], [P-11][p11] |
| E2E-03 (CR-2, CR-4, B-02) | Ouvrir `/`, laisser le titre vide, choisir « Élevée », saisir « Description à conserver », soumettre. | Alerte « Erreur : Le titre est obligatoire. », saisie conservée, `1` tâche en liste. | Échec direct sur B-02 (aucune alerte) | Réussi | [P-08][p08], [P-11][p11] |
| E2E-04 (CR-4, B-03) | Intercepter `POST /api/tasks` avec `page.route` → `500` puis `route.abort()` (2 essais). Remplir titre/description et soumettre. | Alerte visible, champs et liste inchangés (`1` tâche) dans les 2 cas. | 0 sur 2 (aucune alerte) | 2 sur 2 | [P-08][p08], [P-11][p11] |
| E2E-05 (CR-1, CR-3) | Parcours complet dans Chromium visible (`headless: false`, `slowMo: 250`) : ajout, reload, modification, reload, suppression, reload ([headed.spec.js](../frontend/e2e/headed.spec.js)). | Toutes les actions visibles en direct et conservées après chaque rechargement ; seule `T1` reste. | — (ajouté après correction) | Réussi | [P-11][p11] |
| UI-01 (CR-3, CR-6, B-07) | Vérifier CSS calculés et textes dans Chromium : bouton « + Ajouter une tâche » `#007BFF` / survol `#0056b3`, Arial/Roboto `14px`, liste noire sur blanc, priorités françaises, erreur `#c1121f` sur `#ffeef0`. | Charte et libellés français conformes. | Échec direct sur B-07 (bouton vert `Create task`) | Réussi | [P-01][p01], [P-08][p08], [P-11][p11] |
| PERF-01 (CR-1) | 100 tâches `medium`, 100 `GET /api/tasks` sur 5 connexions (`autocannon`). | 100 × `200`, 0 erreur/timeout, `p95 ≤ 250 ms`. | Réussi (`30,60 ms`) | Réussi (`34,36 ms` puis `20,69 ms`) | [P-09][p09] |

## 6. Implémentation et exécution des tests

Dans cette partie, je justifie les outils choisis pour ce projet et je regroupe les commandes reproductibles.

- **`node:test` + `node:assert/strict` (unitaires et runner API) :** intégré nativement à Node.js 22/24, zéro dépendance supplémentaire ni configuration Babel/ESM (le projet utilise `"type": "module"`), et fournit directement `--experimental-test-coverage` et `context.mock.method` pour simuler la panne `API-08`. Plus léger que Jest ou Mocha pour un petit backend Express.
- **`Supertest` (intégration API et sécurité) :** exécute les requêtes HTTP directement sur l’instance Express (`app`) en mémoire sans démarrer de serveur externe ni gérer de conflits de port, tout en vérifiant facilement statuts et corps JSON.
- **`Playwright` (E2E et charte UI) :** pilote un vrai navigateur Chromium avec démarrage automatique de `serve-e2e.js` et Vite (`webServer`), attend les éléments sans délais arbitraires, vérifie les styles CSS calculés et le survol (`:hover`) exigés par `CR-6`, et intercepte le réseau (`page.route`) pour simuler `500` et coupure réseau (`E2E-04`). Plus direct que Selenium et plus complet que des tests DOM simulés (jsdom).
- **`autocannon` (performance) :** bibliothèque Node.js scriptable dans `backend/tests/performance.js` qui gère exactement un nombre fixé de requêtes et de connexions parallèles (`amount: 100`, `connections: 5`) et expose l’événement `response` pour collecter les 100 latences exactes sans installer d’outil externe (comme `k6` ou `ab`).

Les tests unitaires, API et performance sont dans `backend/tests/` ; les tests Playwright sont dans `frontend/e2e/`.

### 6.1 Commandes

Prérequis : Node.js 22 ou 24, `npm ci` dans `backend/` et `frontend/`, et une fois `npx playwright install chromium` dans `frontend/`.

| Dossier | Commande | Ce que je vérifie |
| --- | --- | --- |
| backend | `npm run test:unit` | 8 tests unitaires de validation, sans base ni réseau |
| backend | `npm run test:api` | 17 tests API et sécurité avec base `tasktimer_test` isolée |
| backend | `npm run test:coverage` | 25 tests unitaires + API et rapport de couverture backend |
| frontend | `npm run test:e2e` | Tous les tests Playwright (8 dans `tasks.spec.js` + `E2E-05` visible) |
| frontend | `npx playwright test e2e/tasks.spec.js` | Les 8 tests E2E/UI indépendants en mode headless |
| frontend | `npm run test:e2e:visible` | Scénario `E2E-05` seul dans Chromium visible (`slowMo: 250`) |
| frontend | `npm run test:e2e:headed` | Tous les tests Playwright dans Chromium visible |
| backend | `npm run test:perf` | 100 `GET /api/tasks` (5 connexions) et calcul du `p95` |
| frontend | `npm run build` | Compilation de production Vite |

En E2E, l’API utilise le port `43100` (`TASKTIMER_TEST_PORT`) et Vite le port `45173` (`TASKTIMER_E2E_PORT`). `PERF-01` choisit automatiquement un port libre (`0`).

## 7. Résultats et analyse

Cette partie présente le bilan avant/après, le détail des variantes, les preuves de sécurité, la performance et la couverture.

| Suite | Détail des cas / variantes | Réussis avant (`bd04726`) | Réussis après | Preuves |
| --- | --- | --- | --- | --- |
| Unitaires (`node:test`) | `U-01` (3) + `U-02` (5) | 3 sur 8 | 8 sur 8 | [P-06][p06], [P-10][p10] |
| API & sécurité (`Supertest`) | `API-01..04` (4) + `API-05` (6) + `API-06` (4) + `API-07..09` (3) | 4 sur 17 | 17 sur 17 | [P-07][p07], [P-10][p10] |
| Navigateur (`Playwright`) | `E2E-01a/01b`, `E2E-02a/02b`, `E2E-03`, `E2E-04` (2), `UI-01` (+ `E2E-05` après) | 0 sur 8 | 9 sur 9 *(8 headless + `E2E-05`)* | [P-08][p08], [P-11][p11] |
| Performance (`autocannon`) | `PERF-01` (100 tâches, 100 requêtes, 5 connexions) | 1 sur 1 | 1 sur 1 | [P-09][p09] |
| **Total** | | **8 sur 34 (23,5 %)** | **35 sur 35 (100 %)** | |

**Distinction échecs bloqués vs échecs ciblés et preuves manuelles vs automatisées :** lors du premier passage E2E du 11.12 (6 tests), `E2E-01` et `E2E-02` échouaient dès la précondition de liste vide (`B-01`), si bien que `B-04` et `B-05` n’étaient alors prouvés que **manuellement** ([P-00][p00], [P-04][p04], [P-05][p05]). Après découpage indépendant (`E2E-01a/01b` et `E2E-02a/02b`), les 8 échecs initiaux de [P-08][p08] révèlent chacun directement leur anomalie cible (0 échec bloqué en précondition), confirmant de manière automatisée ce qui avait été constaté à la main. Côté API, les 4 réussites initiales étaient `API-01`, `API-04` (la route `DELETE` fonctionnait même si le bouton UI envoyait `GET`) et les 2 cas `id = "abc"` d’`API-06` ; les 13 échecs correspondaient tous aux anomalies `B-03`, `B-06`, `B-08`, `B-09`, `B-10` et à la rétrocompatibilité `API-09`.

### 7.1 Sécurité (`API-05`) : payloads exacts et comparaison avant/après

Pour chacun des 6 essais, la base contient `T1` (`title: "Lire le CDC", priority: "medium", description: "", createdAt/updatedAt: 2026-11-25T10:00:00Z`). Le test lit l’intégralité de la collection (`previous = await storedTasks()`) avant la requête, puis vérifie `assert.deepEqual(await storedTasks(), previous)` après la requête (un simple comptage ne détecterait pas une altération de champs).

| Essai | Requête exacte | Corps JSON envoyé | Avant (`bd04726` — [P-07][p07]) | Après ([P-10][p10]) |
| --- | --- | --- | --- | --- |
| 1 | `POST /api/tasks` | `{"title":"","priority":"medium"}` | `500` (`CastError` sur `priority`), base inchangée | `400` avec `error`, `storedTasks()` identique à `previous` |
| 2 | `PUT /api/tasks/<T1._id>` | `{"title":"","priority":"medium"}` | `500` (`CastError` sur `priority`), base inchangée | `400` avec `error`, `storedTasks()` identique à `previous` |
| 3 | `POST /api/tasks` | `{"title":"Lire le CDC","priority":2}` | **`201` — 2e document inséré** en base (`priority: 2`) | `400` avec `error`, `storedTasks()` identique à `previous` |
| 4 | `PUT /api/tasks/<T1._id>` | `{"title":"Lire le CDC","priority":2}` | **`200` — `T1` écrasé** (`priority: "medium" → 2`, `createdAt` changée) | `400` avec `error`, `storedTasks()` identique à `previous` |
| 5 | `POST /api/tasks` | `{"title":"Lire le CDC","priority":"medium","description":42}` | `500`, base inchangée | `400` avec `error`, `storedTasks()` identique à `previous` |
| 6 | `PUT /api/tasks/<T1._id>` | `{"title":"Lire le CDC","priority":"medium","description":42}` | `500`, base inchangée | `400` avec `error`, `storedTasks()` identique à `previous` |

### 7.2 Performance (`PERF-01`) et couverture de code

**Performance :** le seuil `p95 ≤ 250 ms` a été fixé avant exécution pour garantir une liste réactive sur 100 tâches. Le script [performance.js](../backend/tests/performance.js) collecte les 100 durées via `run.on('response', ...)` puis trie et calcule `p95 = latencies[Math.ceil(latencies.length * 0.95) - 1]` (95e temps sur 100). Toutes les mesures ont été faites sous Fedora (`AMD Ryzen 7 PRO 8840U`, Node.js `v22.23.1`, MongoDB `7.0.24`, `autocannon 8.0.0`, 100 tâches, 100 requêtes, 5 connexions) :

| Version / date | Réponses 200 | Erreurs / timeouts | Moyenne | p95 (seuil ≤ 250 ms) | Statut |
| --- | --- | --- | --- | --- | --- |
| Avant (`bd04726`, 11.12) | 100 / 100 | 0 / 0 | 11,49 ms | **30,60 ms** | Réussi ([P-09][p09]) |
| Après (1er essai, 11.12) | 100 / 100 | 0 / 0 | 17,15 ms | **34,36 ms** | Réussi ([P-09][p09]) |
| Après (2e contrôle, 23.12) | 100 / 100 | 0 / 0 | 10,47 ms | **20,69 ms** | Réussi ([P-09][p09]) |

Les trois mesures respectent largement le seuil (≤ 35 ms). L’écart entre les deux essais après correction (34,36 ms vs 20,69 ms) illustre la variabilité normale d’un poste local : ces mesures valident le seuil local mais ne remplacent pas un banc réseau dédié.

**Couverture backend ([P-10][p10]) :** `npm run test:coverage` mesure les **5 fichiers chargés** pendant les 25 tests unitaires et API :

| Fichier (`backend/src/`) | Chargé par `test:coverage` | Lignes | Branches | Fonctions | Lignes non couvertes / motif |
| --- | --- | --- | --- | --- | --- |
| `models/task.js` | Oui | 100,00 % | 100,00 % | 100,00 % | — |
| `utils/validation.js` | Oui | 100,00 % | 100,00 % | 100,00 % | — |
| `routes/tasks.js` | Oui | 98,08 % | 100,00 % | 88,89 % | Ligne 33 (`GET /:id`, hors périmètre) |
| `services/taskService.js` | Oui | 93,94 % | 100,00 % | 85,71 % | Lignes 20–21 (`getTaskById`, hors périmètre) |
| `server.js` | Oui | 91,30 % | 66,67 % | 100,00 % | Lignes 18–19 (`413 entity.too.large`) |
| **Total fichiers chargés** | **5 / 7** | **96,06 %** | **95,00 %** | **88,89 %** | |
| `db/mongo.js`, `index.js` | **Non** | — | — | — | Vérifiés par démarrage réel `node src/index.js` ([P-10][p10], [P-12][p12]) |

Une couverture élevée ne garantit pas l’absence de bugs (seuls les scénarios écrits sont vérifiés, et le frontend est validé par Playwright + `npm run build`, sans couverture instrumentée).

## 8. Corrections et vérification

Je présente ici, pour chacun des dix bugs trouvés, sa cause, la correction appliquée, le test de vérification et les preuves manuelles/automatisées avant et après.

| ID | Cause | Correction | Vérification | Preuves avant (manuel / auto) → après | Statut |
| --- | --- | --- | --- | --- | --- |
| B-01 | Liste chargée seulement au clic sur « Create task » | Appel `onMounted(loadTasks)` à l’ouverture | `E2E-01a` | [P-01][p01] / [P-08][p08] → [P-11][p11] | Corrigé et vérifié |
| B-02 | Ligne ajoutée de façon optimiste sans valider le titre | Valider le titre avant `POST`, afficher l’erreur, garder saisie et liste | `E2E-03` | [P-02][p02] / [P-08][p08] → [P-11][p11] | Corrigé et vérifié |
| B-03 | `priority` attendue en `Number` côté Mongoose ; UI affichait avant réponse | Passer `priority` en `String` (`low`/`medium`/`high`) et attendre la réponse `201` | `API-02`, `E2E-01b`, `E2E-04` | [P-03][p03] / [P-07][p07], [P-08][p08] → [P-10][p10], [P-11][p11] | Corrigé et vérifié |
| B-04 | `saveEditBuggy(idx)` envoyait l’index de tableau au lieu de `_id` | Envoyer `task._id` dans `PUT /api/tasks/:id` et attendre `200` | `API-03`, `E2E-02a` | [P-00][p00], [P-04][p04] / [P-08][p08] → [P-10][p10], [P-11][p11] | Corrigé et vérifié |
| B-05 | `deleteTaskBuggy` envoyait `GET` au lieu de `DELETE` | Envoyer `DELETE /api/tasks/:id` et attendre `204` avant retrait | `API-04`, `E2E-02b` | [P-00][p00], [P-05][p05] / [P-08][p08] → [P-10][p10], [P-11][p11] | Corrigé et vérifié |
| B-06 | `updateTask` écrasait `data.createdAt = new Date()` | Utiliser `timestamps: true` Mongoose et `$set` limité aux champs éditables | `API-03`, `API-09` | [P-00][p00] / [P-07][p07] → [P-10][p10] | Corrigé et vérifié |
| B-07 | Bouton vert, police Times 12 px, libellés anglais | Appliquer la charte Annexe A et traduire toute l’interface | `UI-01` | [P-01][p01] / [P-08][p08] → [P-11][p11], [P-13][p13] | Corrigé et vérifié |
| B-08 | `validateTaskPayload` renvoyait toujours `true` | Valider titre non vide, priorité enum, description textuelle facultative | `U-02`, `API-05` | [P-00][p00] / [P-06][p06], [P-07][p07] → [P-10][p10] | Corrigé et vérifié |
| B-09 | `PUT`/`DELETE` ne testaient pas le retour `null` de Mongoose | Renvoyer `404 {"error":"Tâche introuvable."}` si document absent | `API-06` | — / [P-07][p07] → [P-10][p10] | Corrigé et vérifié |
| B-10 | Middleware global renvoyait `200` en cas d’erreur | Renvoyer `400` si `entity.parse.failed` et `500` pour toute erreur interne | `API-07`, `API-08` | — / [P-07][p07] → [P-10][p10] | Corrigé et vérifié |

**Fichiers modifiés lors des corrections (`a0917db`, puis titre HTML dans `df68e5e`) :** [validation.js](../backend/src/utils/validation.js), [task.js](../backend/src/models/task.js), [taskService.js](../backend/src/services/taskService.js), [tasks.js](../backend/src/routes/tasks.js), [server.js](../backend/src/server.js), [App.vue](../frontend/src/App.vue) et [index.html](../frontend/index.html). Après chaque correction, l’ensemble des suites (non-régression complète : 35/35) a été relancé ([P-10][p10], [P-11][p11]).

## 9. Conclusion et bilan

Je fais ici un court bilan de ce que ce projet m’a apporté sur la démarche QA.

Vérifier l’application sur les trois couches (écran, réseau HTTP et collection MongoDB) m’a permis de débusquer des faux succès invisibles à l’œil nu. Le retour sur l’évaluation à 80 % m’a aussi montré l’importance de rendre chaque test indépendant d’une anomalie en amont (`B-01`), d’isoler une cause avec des données adaptées (`B-09`) et de sécuriser explicitement le nettoyage de la base de test.

## 10. Annexes

Cette dernière partie rassemble les livrables complémentaires et toutes les preuves archivées dans le dépôt.

- [Concept et stratégie de test (`TESTING.md`)](../TESTING.md)
- [Journal de travail (Excel)](Journal-de-Travail_BorminKiril.xlsx) et [Journal de travail (PDF)](Journal-de-Travail_BorminKiril.pdf)
- Premiers essais manuels et captures de la version initiale : [P-00][p00], [P-01][p01], [P-02][p02], [P-03][p03], [P-04][p04], [P-05][p05]
- Résultats automatisés avant et après correction : [P-06][p06], [P-07][p07], [P-08][p08], [P-09][p09], [P-10][p10], [P-11][p11]
- Contrôle MongoDB, requêtes Chromium et interface finale : [P-12][p12], [P-13][p13]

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
