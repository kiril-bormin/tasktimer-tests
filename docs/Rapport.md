# TaskTimer

Kiril Bormin · CID3B

25.11.2026 - 23.12.2026 

Dimitrios Lymberis

## 1. Introduction et contexte

DevFactory m’a demandé de tester TaskTimer, une application web de gestion de tâches.

Pour cette première séquence, je découvre l’application, je vérifie son démarrage et je note les premiers problèmes à tester.

## 2. Mise en place de l’environnement

J’utilise Windows, Node.js 24.18.0 et npm 11.16.0. Le frontend utilise Vue et Vite. Le backend utilise Express, Mongoose et MongoDB.

Pour lancer le projet, il faut faire npm install dans backend et frontend, copier backend/.env.example vers backend/.env, démarrer MongoDB, puis lancer npm run dev dans les deux dossiers. La base prévue pour les tests s’appelle tasktimer_test.

Le frontend a répondu avec un code 200 sur le port 5173. Le backend, prévu sur le port 3000, n’a pas démarré. La connexion à MongoDB sur le port 27017 a été refusée (ECONNREFUSED). Avec une base temporaire, l’API (3000) et l’interface (5174) ont démarré. [P-00][p00]

## 3. Analyse initiale de l’application

### 3.1 Description des composants et exploration de l’UI et de l’API

L’interface utilise `/api/tasks` pour gérer les tâches dans MongoDB.

### 3.2 Anomalies observées avant les tests automatisés

Essais du 25.11.2026 sur `da87f4c`, avec une base de test. Les anomalies sont ouvertes.

| ID / critère | Essai | Attendu | Observé | Gravité / priorité | Preuve |
| --- | --- | --- | --- | --- | --- |
| B-01 · CR-1 | Recharger avec une tâche en base | Tâche affichée | Liste vide | Élevée / haute | [P-01][p01] |
| B-02 · CR-2, CR-4 | Ajouter un titre vide, priorité moyenne | Erreur visible | Ligne vide, API `500` | Moyenne / haute | [P-02][p02] |
| B-03 · CR-1, CR-2, CR-4 | Ajouter un titre valide, priorité moyenne | Tâche enregistrée | Tâche affichée, API `500` | Élevée / haute | [P-03][p03] |
| B-04 · CR-1, CR-4 | Modifier une tâche après B-02 et B-03 | Titre enregistré | Titre affiché, API `400` | Élevée / haute | [P-04][p04] |
| B-05 · CR-1, CR-4 | Supprimer puis recharger la liste | Tâche supprimée | La tâche revient | Élevée / haute | [P-05][p05] |
| B-06 · CR-5 | Modifier par l’API, priorité `3` | `updatedAt` change | `createdAt` change | Moyenne / moyenne | [P-00][p00] |
| B-07 · CR-3, CR-6 | Regarder le bouton d’ajout | Bleu, texte en français | Vert, texte en anglais | Faible / basse | [P-01][p01] |
| B-08 · CR-2 | Envoyer un titre vide à l’API, priorité `2` | `400`, base vide | `201`, tâche créée | Élevée / haute | [P-00][p00] |

### 3.3 Hypothèses issues de la lecture de code, distinguées des anomalies reproduites

Je dois vérifier les réponses pour un ID inconnu (A-08) et les erreurs qui pourraient donner un `200` (A-09).

## 4. Concept de test

Je veux vérifier la validation et ce qui est vraiment enregistré.

## 5. Stratégie et plan de test

J’ai noté l’ordre des tests et préparé les cas. [Stratégie](../TESTING.md) · [Plan de test](../TESTING.md#plan-de-test)

## 6. Implémentation et exécution des tests

J’ai lancé les tests unitaires. 3 cas passent et 5 échouent. Le validateur accepte encore les données invalides. [P-06][p06]

Il reste 3 tests API, 2 parcours E2E et les tests de performance et de sécurité.

## 7. Résultats et analyse

Le plus urgent est de régler les problèmes de sauvegarde.

## 8. Corrections et vérification

Je vais noter les résultats avant correction, puis refaire les tests après.

## 9. Conclusion et bilan

J’ai compris comment l’interface et l’API travaillent ensemble.

## 10. Annexes et fichiers remis

[Journal de travail](Journal-de-Travail_BorminKiril.xlsx) · [Trace des essais][p00]

[p00]: preuves/P-00-exploration.txt
[p01]: preuves/P-01-liste-au-demarrage.png
[p02]: preuves/P-02-tache-vide.png
[p03]: preuves/P-03-ajout-affiche.png
[p04]: preuves/P-04-modification-affichee.png
[p05]: preuves/P-05-suppression-affichee.png
[p06]: preuves/P-06-tests-unitaires.txt
