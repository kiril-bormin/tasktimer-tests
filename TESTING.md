# TESTING — Stratégie et plan de test TaskTimer

Ce document synthétise le concept, la stratégie, l’environnement isolé et le plan de test de TaskTimer. Le détail complet des résultats et des preuves figure dans [docs/Rapport.md](docs/Rapport.md).

## 1. Objectifs, périmètre et exclusions

- **Objectifs :** vérifier les critères `CR-1` à `CR-6` du cahier des charges (CRUD persisté dans MongoDB, validation interface et API, gestion des erreurs sans faux succès, dates serveur `createdAt`/`updatedAt`, charte UI en français, performance de `GET /api/tasks`).
- **Dans le périmètre :** tests unitaires de validation, intégration API et sécurité anti-écriture sur `/api/tasks`, parcours E2E et charte UI dans Chromium, test de charge local sur `GET /api/tasks`.
- **Hors périmètre et limites :** `GET /api/tasks/:id` (exclu par le cahier des charges), authentification, tests multi-navigateurs (Chromium desktop uniquement), charge réseau multi-machines (mesure locale uniquement).

## 2. Risques, priorités et ordre d’exécution

| Priorité | Risque | Anomalies liées |
| --- | --- | --- |
| Haute | Perte de données ou faux succès à l’écran (liste vide, ajout/modif/suppression non persistés) | B-01 à B-05 |
| Haute | Données invalides enregistrées ou erreurs JSON/serveur masquées en HTTP 200 | B-08 à B-10 |
| Moyenne | Écrasement de `createdAt` lors d’une mise à jour | B-06 |
| Basse | Libellés anglais et non-respect de la charte visuelle | B-07 |

**Ordre retenu :** 1) **Unitaires** (`node:test`) → 2) **Intégration API & sécurité** (`Supertest`) → 3) **E2E & UI** (`Playwright`) → 4) **Performance** (`autocannon`).

**Choix des outils :**
- `node:test` : natif dans Node 22/24, compatible ESM sans dépendance, couverture (`--experimental-test-coverage`) et mocks intégrés (`API-08`).
- `Supertest` : teste l’application Express en mémoire sans port fixe.
- `Playwright` : vrai Chromium, démarrage automatique API + Vite, assertions CSS calculés/`:hover` (`UI-01`) et interception réseau (`E2E-04`).
- `autocannon` : charge HTTP concurrente scriptable en Node.js avec collecte exacte des 100 latences pour le `p95`.

## 3. Environnement, base de test et garde-fou

- **Base de démonstration (`.env`) :** `mongodb://127.0.0.1:27017/tasktimer` (jamais utilisée pour les tests destructifs).
- **Base de test isolée :** `mongodb-memory-server` démarre une instance dédiée sur `mongodb://127.0.0.1:<port_libre>/tasktimer_test`.
- **Garde-fou :** `assertIsolatedTestDatabase()` dans [backend/tests/support/database.js](backend/tests/support/database.js) vérifie que la connexion est active, que la base s’appelle exactement `tasktimer_test` et que l’hôte est local (`127.0.0.1`/`localhost`/`::1`) avant tout `deleteMany({})` ou `seedTask()`. Dans [backend/tests/serve-e2e.js](backend/tests/serve-e2e.js), le serveur refuse `NODE_ENV=production`, écoute uniquement sur `127.0.0.1` et restreint `POST /__test/reset` aux adresses loopback (`403` sinon).
- **Fixture principale (`T1`) :** `{ title: "Lire le CDC", priority: "medium", description: "", createdAt: 2026-11-25T10:00:00Z, updatedAt: 2026-11-25T10:00:00Z }`.

## 4. Critères d’entrée et de sortie

- **Entrée :** `npm ci` effectué, base `tasktimer_test` active et validée par le garde-fou, `GET /api/tasks` retourne `200 []`, page Vite accessible.
- **Sortie (campagne initiale avant correction) :** tous les cas exécutés et tracés ; échecs fonctionnels admis lorsqu’ils démontrent une anomalie cible (cas bloqués en précondition isolés par découpage indépendant).
- **Sortie (après correction) :** 100 % des tests automatisés au vert (`35/35`), 6/6 sécurité sans écriture en base, `p95 ≤ 250 ms` sans erreur, `npm run build` réussi. Tout cas non exécuté est documenté et ne vaut ni succès ni preuve en aval.

## 5. Synthèse des cas de test

| Niveau | Cas | Nb d’essais | Fichier | Avant | Après | Preuves |
| --- | --- | --- | --- | --- | --- | --- |
| Unitaires | `U-01` (valides), `U-02` (invalides) | 8 | [backend/tests/validation.test.js](backend/tests/validation.test.js) | 3/8 | 8/8 | [P-06](docs/preuves/P-06-tests-unitaires.txt), [P-10](docs/preuves/P-10-backend-apres.txt) |
| API & sécurité | `API-01` à `API-09` (dont `API-05` 6 essais sécurité, `API-06` 4 essais ID) | 17 | [backend/tests/api.test.js](backend/tests/api.test.js) | 4/17 | 17/17 | [P-07](docs/preuves/P-07-api-avant.txt), [P-10](docs/preuves/P-10-backend-apres.txt) |
| E2E & UI | `E2E-01a/01b`, `E2E-02a/02b`, `E2E-03`, `E2E-04` (×2), `UI-01`, `E2E-05` | 8 avant / 9 après | [frontend/e2e/tasks.spec.js](frontend/e2e/tasks.spec.js), [frontend/e2e/headed.spec.js](frontend/e2e/headed.spec.js) | 0/8 | 9/9 | [P-08](docs/preuves/P-08-navigateur-avant.txt), [P-11](docs/preuves/P-11-navigateur-apres.txt) |
| Performance | `PERF-01` (100 tâches, 100 GET, 5 connexions, `p95 ≤ 250 ms`) | 1 | [backend/tests/performance.js](backend/tests/performance.js) | 1/1 (`30,60 ms`) | 1/1 (`34,36 ms` / `20,69 ms`) | [P-09](docs/preuves/P-09-performance.txt) |

## 6. Commandes d’exécution

```bash
# Backend
cd backend && npm ci
npm run test:unit       # 8 tests unitaires
npm run test:api        # 17 tests API et sécurité
npm run test:coverage   # 25 tests + couverture (96,06 % lignes sur fichiers chargés)
npm run test:perf       # PERF-01 (p95 ≤ 250 ms)

# Frontend
cd frontend && npm ci && npx playwright install chromium
npm run test:e2e                       # 9 tests Playwright (dont E2E-05 visible)
npx playwright test e2e/tasks.spec.js  # 8 tests E2E/UI headless
npm run test:e2e:visible               # E2E-05 seul en Chromium visible
npm run build                          # compilation Vite
```
